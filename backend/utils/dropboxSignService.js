const fs = require('fs');
const path = require('path');
const DropboxDoc = require('../models/DropboxDoc');
const Step = require('../models/Step');
const Stage = require('../models/Stage');
const Talent = require('../models/Talent');
const TalentRecord = require('../models/TalentRecord');
const { spawnStageWorkflowActions } = require('./talentRecordService');

const TALENT_STORAGE_BASE = path.join(__dirname, '../storage/app/public/talents');

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const DROPBOX_SIGN_BASE = 'https://api.hellosign.com/v3';

function getDropboxSignConfig() {
  const apiKey = (
    process.env.DROPBOX_SIGN_API_KEY ||
    'd6a54b955f727d3f109b3928ac9e79f7cb277944263c8d543c0de3b038c0a051'
  ).trim();
  const clientId = (
    process.env.DROPBOX_SIGN_CLIENT_ID ||
    '427ca96f50aefe6baff4045d3035b0d7'
  ).trim();
  return { apiKey, clientId };
}

async function dropboxSignRequest(endpoint, { method = 'GET', body = null, timeoutMs = 15000, expectBinary = false } = {}) {
  const { apiKey } = getDropboxSignConfig();
  const auth = Buffer.from(`${apiKey}:`).toString('base64');
  const headers = {
    Authorization: `Basic ${auth}`,
  };
  const options = {
    method,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${DROPBOX_SIGN_BASE}${endpoint}`, options);
  if (expectBinary) {
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const err = new Error(`Dropbox Sign download failed (${res.status}): ${errText || res.statusText}`);
      err.status = res.status;
      throw err;
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) {
    const errMsg =
      data?.error?.error_msg ||
      data?.error_description ||
      data?.message ||
      `Dropbox Sign API error (${res.status})`;
    throw new Error(errMsg);
  }
  return data;
}

function parseJsonObject(val) {
  if (!val) return {};
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }
  return typeof val === 'object' ? val : {};
}

async function resolveTalentRecordForStep({ talentId, recordId, stepId, transaction }) {
  const whereClause = recordId
    ? { id: Number(recordId), talent_id: Number(talentId) }
    : { step_id: Number(stepId), talent_id: Number(talentId) };

  let record = await TalentRecord.findOne({ where: whereClause, transaction });
  if (!record && stepId) {
    const stepRow = await Step.findByPk(Number(stepId), { transaction });
    if (stepRow) {
      const stageRow = stepRow.option_id
        ? await Stage.findByPk(stepRow.option_id, { attributes: ['id', 'parent_id'], transaction })
        : null;
      const parentStageId = stageRow?.parent_id || stepRow.stage_id;
      const talentRow = await Talent.findByPk(Number(talentId), { transaction });
      if (talentRow && parentStageId) {
        await spawnStageWorkflowActions(talentRow, parentStageId, { transaction });
        record = await TalentRecord.findOne({
          where: { step_id: Number(stepId), talent_id: Number(talentId) },
          transaction,
        });
      }
    }
  }
  return record;
}

async function resolveDropboxTemplateForStep({ record, step }) {
  const stepSettings = parseJsonObject(step?.settings);
  const recordSettings = parseJsonObject(record?.metadata?.settings);
  const s = { ...recordSettings, ...stepSettings };

  const dbDocId = (s.selectedDbDocId || s.dropboxDoc?.id || s.template?.id || record?.metadata?.dropbox_doc_id)
    ? String(s.selectedDbDocId || s.dropboxDoc?.id || s.template?.id || record?.metadata?.dropbox_doc_id)
    : null;
  let rawTmplId = (
    s.dropboxTemplateId
    || s.templateId
    || s.template_id
    || s.dropboxDoc?.template_id
    || s.template?.template_id
    || record?.metadata?.dropbox_template_id
  )
    ? String(
      s.dropboxTemplateId
      || s.templateId
      || s.template_id
      || s.dropboxDoc?.template_id
      || s.template?.template_id
      || record?.metadata?.dropbox_template_id
    ).trim()
    : null;
  if (!rawTmplId && typeof step?.content === 'string') {
    const urlMatch = step.content.match(/\/templates\/([a-zA-Z0-9_-]+)/);
    if (urlMatch) rawTmplId = urlMatch[1];
  }
  const templateName = s.templateName || step?.content || record?.title || null;

  let dropboxDoc = null;
  if (dbDocId) {
    dropboxDoc = await DropboxDoc.findByPk(dbDocId);
  }
  if (!dropboxDoc && rawTmplId) {
    dropboxDoc = await DropboxDoc.findOne({ where: { template_id: rawTmplId } });
  }
  if (!dropboxDoc) {
    const candidates = [s.templateName, step?.content, step?.title, record?.title]
      .filter((v) => typeof v === 'string' && v.trim())
      .map((v) => v.trim().toLowerCase());
    if (candidates.length > 0) {
      const allDocs = await DropboxDoc.findAll({
        attributes: ['id', 'name', 'file_slug', 'document', 'template_id', 'edit_url', 'status'],
      });
      dropboxDoc = allDocs.find((d) => {
        const keys = [d.name, d.file_slug, d.document]
          .filter(Boolean)
          .map((k) => String(k).trim().toLowerCase());
        return candidates.some((c) => keys.includes(c));
      }) || null;
    }
  }

  const dropboxTemplateId = rawTmplId || dropboxDoc?.template_id || null;
  if (!dropboxTemplateId) {
    console.warn('resolveDropboxTemplateForStep: no template found', {
      recordId: record?.id,
      stepId: step?.id,
      dbDocId,
      rawTmplId,
      templateName,
    });
  }
  return {
    dropboxTemplateId,
    templateName: templateName || dropboxDoc?.name || record?.title || 'Document Agreement',
    dropboxDoc,
  };
}

async function buildTemplateSigners(templateId, talent) {
  const talentName = [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim()
    || talent.email
    || 'Talent';
  const talentEmail = talent.email;
  const guardianName = [talent.guardian_first_name, talent.guardian_last_name]
    .filter(Boolean)
    .join(' ')
    .trim();
  const defaultSigners = [{ role: 'Talent', name: talentName, email_address: talentEmail }];

  try {
    const res = await dropboxSignRequest(`/template/${encodeURIComponent(templateId)}`, { timeoutMs: 8000 });
    const roles = res?.template?.signer_roles || [];
    if (!Array.isArray(roles) || roles.length === 0) return defaultSigners;

    const signers = [];
    const seenPairs = new Set();
    for (const r of roles) {
      const roleName = String(r.name || '').trim();
      if (!roleName) continue;
      let signerEmail = talentEmail;
      let signerName = talentName;

      if (roleName.toLowerCase() === 'guardian') {
        // Guardian email is stored in cc_email in the aligned schema.
        if (talent.cc_email) {
          signerEmail = talent.cc_email;
          signerName = guardianName || 'Guardian';
        } else {
          // If template requires Guardian role and talent has no guardian email, route to talent email with unique name
          signerName = guardianName || `${talentName} (${roleName})`;
        }
      }

      // Dropbox Sign requires signers with the same email_address to have unique names
      const pairKey = `${String(signerEmail).trim().toLowerCase()}|${String(signerName).trim().toLowerCase()}`;
      if (seenPairs.has(pairKey)) {
        signerName = `${signerName} (${roleName})`;
      }
      seenPairs.add(`${String(signerEmail).trim().toLowerCase()}|${String(signerName).trim().toLowerCase()}`);

      signers.push({
        role: roleName,
        name: signerName,
        email_address: signerEmail,
      });
    }
    return signers.length > 0 ? signers : defaultSigners;
  } catch {
    return defaultSigners;
  }
}

/**
 * Create an embedded Dropbox Sign signature request from a template and return a sign_url for the talent.
 */
async function createTalentEmbeddedSignUrl({ talentId, recordId, stepId }) {
  const talent = await Talent.findByPk(Number(talentId));
  if (!talent) throw new Error('Talent not found.');
  if (!talent.email) throw new Error('Talent email is required for Dropbox Sign.');

  const record = await resolveTalentRecordForStep({ talentId: talent.id, recordId, stepId });
  if (!record) throw new Error('Workflow action record not found.');

  const resolvedStepId = stepId || record.step_id;
  const step = resolvedStepId ? await Step.findByPk(Number(resolvedStepId)) : null;

  const { dropboxTemplateId, templateName, dropboxDoc } = await resolveDropboxTemplateForStep({ record, step });
  console.log('[dropboxSignService] template resolved:', { talentId: talent.id, recordId: record.id, dropboxTemplateId });
  if (!dropboxTemplateId) {
    throw new Error('No Dropbox Sign template is attached to this step.');
  }

  const { clientId } = getDropboxSignConfig();

  const isResubmission =
    ['rejected', 'changes_requested'].includes(record.submission_status) ||
    ['rejected', 'changes_requested'].includes(record.approval_status);

  // Reuse existing signature_id for this talent + template if available (never reuse after rejection/changes_requested)
  const existingSigId = record.metadata?.signature_id || record.submission_data?.signature_id || null;
  const existingSigReqId = record.metadata?.signature_request_id || record.submission_data?.signature_request_id || null;
  const existingTemplateId = record.metadata?.dropbox_template_id || record.submission_data?.dropbox_template_id || null;
  if (!isResubmission && existingSigId && existingSigReqId && existingTemplateId === dropboxTemplateId) {
    try {
      const reusedUrlRes = await dropboxSignRequest(
        `/embedded/sign_url/${encodeURIComponent(existingSigId)}`,
        { timeoutMs: 12000 }
      );
      const reusedUrl = reusedUrlRes?.embedded?.sign_url;
      if (reusedUrl) {
        return {
          success: true,
          reused: true,
          sign_url: reusedUrl,
          expires_at: reusedUrlRes?.embedded?.expires_at || null,
          signature_request_id: existingSigReqId,
          signature_id: existingSigId,
          dropbox_template_id: dropboxTemplateId,
          template_name: templateName,
          client_id: clientId,
          record_id: record.id,
          step_id: resolvedStepId || null,
        };
      }
    } catch {
      // Existing signature_id may have expired or been cancelled; create a fresh request below
    }
  }

  const signers = await buildTemplateSigners(dropboxTemplateId, talent);

  const reqPayload = {
    test_mode: 1,
    client_id: clientId,
    template_ids: [dropboxTemplateId],
    title: templateName,
    subject: `Please sign: ${templateName}`,
    message: 'Please review and sign this document in the Wilhelmina app.',
    signers,
    metadata: {
      talent_id: String(talent.id),
      record_id: String(record.id),
      step_id: String(resolvedStepId || ''),
    },
  };

  console.log('[dropboxSignService] creating embedded signature request...', { dropboxTemplateId, signers });
  const createRes = await dropboxSignRequest('/signature_request/create_embedded_with_template', {
    method: 'POST',
    body: reqPayload,
    timeoutMs: 15000,
  });
  const sigReq = createRes?.signature_request;
  const signatures = sigReq?.signatures || [];
  const talentSig =
    signatures.find((s) => String(s.signer_email_address || '').toLowerCase() === String(talent.email).toLowerCase()) ||
    signatures.find((s) => String(s.signer_role || '').toLowerCase() === 'talent') ||
    signatures[0];

  if (!sigReq?.signature_request_id || !talentSig?.signature_id) {
    throw new Error('Dropbox Sign did not return a signature_id for this talent.');
  }

  console.log('[dropboxSignService] fetching sign_url for signature_id:', talentSig.signature_id);
  const signUrlRes = await dropboxSignRequest(
    `/embedded/sign_url/${encodeURIComponent(talentSig.signature_id)}`,
    { timeoutMs: 12000 }
  );
  const signUrl = signUrlRes?.embedded?.sign_url;
  const expiresAt = signUrlRes?.embedded?.expires_at || null;
  if (!signUrl) {
    throw new Error('Dropbox Sign did not return an embedded sign_url.');
  }

  const nextMeta = {
    ...(record.metadata || {}),
    dropbox_template_id: dropboxTemplateId,
    dropbox_doc_id: dropboxDoc?.id || record.metadata?.dropbox_doc_id || null,
    signature_request_id: sigReq.signature_request_id,
    signature_id: talentSig.signature_id,
  };
  const nextSubData = {
    ...(record.submission_data || {}),
    dropbox_template_id: dropboxTemplateId,
    signature_request_id: sigReq.signature_request_id,
    signature_id: talentSig.signature_id,
  };

  await record.update({
    metadata: nextMeta,
    submission_data: nextSubData,
    ...(isResubmission ? { file_path: null, file_name: null, file_type: null } : {}),
  });

  return {
    success: true,
    sign_url: signUrl,
    expires_at: expiresAt,
    signature_request_id: sigReq.signature_request_id,
    signature_id: talentSig.signature_id,
    dropbox_template_id: dropboxTemplateId,
    template_name: templateName,
    client_id: clientId,
    record_id: record.id,
    step_id: resolvedStepId || null,
  };
}

function readStreamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

/**
 * Download the signed PDF from Dropbox Sign and store it under the talent's record folder.
 */
async function downloadSignedPdfToTalentRecord({ talentId, record, signatureRequestId }) {
  const sigReqId =
    signatureRequestId ||
    record?.submission_data?.signature_request_id ||
    record?.metadata?.signature_request_id;
  if (!sigReqId || !talentId || !record) return null;

  try {
    const retryDelaysMs = [1500, 2000, 2500, 3000];
    let pdfBuffer = null;
    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
      try {
        pdfBuffer = await dropboxSignRequest(
          `/signature_request/files/${encodeURIComponent(sigReqId)}?file_type=pdf`,
          { expectBinary: true, timeoutMs: 20000 }
        );
        break;
      } catch (err) {
        const isProcessing409 = err?.status === 409 || /\(409\)/.test(err?.message || '');
        if (!isProcessing409 || attempt === retryDelaysMs.length) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
      }
    }

    if (!pdfBuffer || pdfBuffer.length === 0) return null;

    const dir = path.join(TALENT_STORAGE_BASE, String(talentId));
    fs.mkdirSync(dir, { recursive: true });

    const safeTitle = String(record.title || 'signed-document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'signed-document';
    const fileName = `${safeTitle}-signed-${record.id}.pdf`;
    const diskName = `${Date.now()}-${fileName}`;
    fs.writeFileSync(path.join(dir, diskName), pdfBuffer);

    return {
      file_path: diskName,
      file_name: fileName,
      file_type: 'application/pdf',
      file_size: pdfBuffer.length,
    };
  } catch (err) {
    console.warn('Dropbox Sign PDF download warning:', err?.message || err);
    return null;
  }
}

module.exports = {
  getDropboxSignConfig,
  dropboxSignRequest,
  resolveTalentRecordForStep,
  resolveDropboxTemplateForStep,
  createTalentEmbeddedSignUrl,
  downloadSignedPdfToTalentRecord,
};
