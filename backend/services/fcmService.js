const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getMessaging: getMessagingInstance } = require('firebase-admin/messaging');
const Device = require('../models/Device');
const Talent = require('../models/Talent');
const TalentLogin = require('../models/TalentLogin');

let messagingInstance = null;
let initAttempted = false;
let initError = null;

function resolveServiceAccountPath() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    return path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
  }
  return path.resolve(__dirname, '../secrets/firebase-service-account.json');
}

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  const serviceAccountPath = resolveServiceAccountPath();
  if (!fs.existsSync(serviceAccountPath)) {
    initError = `Firebase service account file not found at ${serviceAccountPath}`;
    console.warn('[fcm] disabled:', initError);
    return null;
  }

  return JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
}

function getMessaging() {
  if (initAttempted) return messagingInstance;
  initAttempted = true;

  try {
    const serviceAccount = loadServiceAccount();
    if (!serviceAccount) {
      return null;
    }

    if (getApps().length === 0) {
      initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id,
      });
    }

    messagingInstance = getMessagingInstance();
    return messagingInstance;
  } catch (err) {
    initError = err.message;
    console.error('[fcm] initialization error:', err.message);
    return null;
  }
}

function normalizeTokens(tokens) {
  const seen = new Set();
  const result = [];
  for (const token of Array.isArray(tokens) ? tokens : [tokens]) {
    if (typeof token !== 'string') continue;
    const trimmed = token.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function toDataMap(data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) continue;
    if (['string', 'number', 'boolean'].includes(typeof value)) {
      out[key] = String(value);
    }
  }
  return out;
}

async function getTalentFcmTokens(talentId) {
  const id = Number(talentId);
  if (!id) return [];

  const [devices, talent] = await Promise.all([
    Device.findAll({
      where: { user_id: id, user_type: 'talent', is_active: true },
      attributes: ['fcm_token'],
    }),
    Talent.findByPk(id, { attributes: ['id', 'login_id'] }),
  ]);

  const tokens = devices.map((device) => device.fcm_token);

  if (talent?.login_id) {
    const login = await TalentLogin.findByPk(talent.login_id, { attributes: ['fcm_token'] });
    if (login?.fcm_token) tokens.push(login.fcm_token);
  }

  return normalizeTokens(tokens);
}

async function getUserFcmTokens(userId, userType = 'agent') {
  const id = Number(userId);
  if (!id) return [];

  const devices = await Device.findAll({
    where: { user_id: id, user_type: userType, is_active: true },
    attributes: ['fcm_token'],
  });

  return normalizeTokens(devices.map((device) => device.fcm_token));
}

async function clearInvalidTokens(tokens) {
  const clean = normalizeTokens(tokens);
  if (clean.length === 0) return;
  try {
    await Promise.all([
      Device.update(
        { fcm_token: null },
        { where: { fcm_token: { [Op.in]: clean } } },
      ),
      TalentLogin.update(
        { fcm_token: null },
        { where: { fcm_token: { [Op.in]: clean } } },
      ),
    ]);
  } catch (err) {
    console.warn('[fcm] failed to clear invalid tokens:', err.message);
  }
}

const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

async function sendPushToTokens({ tokens, title, body, data = {}, link = null }) {
  const cleanTokens = normalizeTokens(tokens);
  const messaging = getMessaging();

  if (!messaging) {
    return { ok: false, configured: false, sent: 0, failed: 0, invalid: 0, error: initError || 'FCM not configured' };
  }
  if (cleanTokens.length === 0) {
    return { ok: false, configured: true, sent: 0, failed: 0, invalid: 0, error: 'No FCM tokens available' };
  }

  const notificationTitle = String(title || 'Workflow update').slice(0, 200);
  const notificationBody = String(body || '').slice(0, 1000);
  const dataMap = toDataMap(data);

  let sent = 0;
  let failed = 0;
  const invalidTokens = [];
  let lastError = null;

  for (let i = 0; i < cleanTokens.length; i += 500) {
    const batch = cleanTokens.slice(i, i + 500);
    const message = {
      tokens: batch,
      notification: { title: notificationTitle, body: notificationBody },
      data: dataMap,
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default' } } },
    };
    if (link) {
      message.webpush = { fcmOptions: { link } };
    }

    try {
      const response = await messaging.sendEachForMulticast(message);
      sent += response.successCount;
      failed += response.failureCount;

      response.responses.forEach((result, index) => {
        if (result.success) return;
        const code = result.error?.code || '';
        lastError = result.error?.message || code || lastError;
        if (INVALID_TOKEN_CODES.has(code)) {
          invalidTokens.push(batch[index]);
        } else {
          console.warn('[fcm] send failed:', code || result.error?.message || 'unknown error');
        }
      });
    } catch (err) {
      failed += batch.length;
      lastError = err.message;
      console.error('[fcm] multicast send error:', err.message);
    }
  }

  if (invalidTokens.length > 0) {
    await clearInvalidTokens(invalidTokens);
  }

  return {
    ok: sent > 0,
    configured: true,
    sent,
    failed,
    invalid: invalidTokens.length,
    ...(sent === 0 && lastError ? { error: lastError } : {}),
  };
}

async function sendFcmToTalent({ talentId, title, body, data = {}, link = null }) {
  try {
    const tokens = await getTalentFcmTokens(talentId);
    if (tokens.length === 0) {
      return { ok: false, configured: true, sent: 0, failed: 0, invalid: 0, error: 'No FCM tokens for talent' };
    }
    return await sendPushToTokens({
      tokens,
      title,
      body,
      data: { ...data, talent_id: talentId },
      link,
    });
  } catch (err) {
    console.error('[fcm] sendFcmToTalent error:', err.message);
    return { ok: false, configured: true, sent: 0, failed: 0, invalid: 0, error: err.message };
  }
}

async function sendFcmToUser({ userId, userType = 'agent', title, body, data = {}, link = null }) {
  try {
    const tokens = await getUserFcmTokens(userId, userType);
    if (tokens.length === 0) {
      return { ok: false, configured: true, sent: 0, failed: 0, invalid: 0, error: 'No FCM tokens for user' };
    }
    return await sendPushToTokens({
      tokens,
      title,
      body,
      data: { ...data, user_id: userId, user_type: userType },
      link,
    });
  } catch (err) {
    console.error('[fcm] sendFcmToUser error:', err.message);
    return { ok: false, configured: true, sent: 0, failed: 0, invalid: 0, error: err.message };
  }
}

function getFcmStatus() {
  const messaging = getMessaging();
  return {
    configured: Boolean(messaging),
    error: initError,
  };
}

module.exports = {
  getMessaging,
  getFcmStatus,
  getTalentFcmTokens,
  getUserFcmTokens,
  sendPushToTokens,
  sendFcmToTalent,
  sendFcmToUser,
  clearInvalidTokens,
};
