const path = require('path');
const router = require('express').Router();
const { validateAppKey, createGuestToken } = require('../utils/guestToken');

/**
 * GET /api/socket/docs
 * Serves the interactive Socket & Guest Token documentation page.
 */
router.get('/docs', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/socket-docs.html'));
});

/**
 * POST /api/socket/guest-token
 * Headers: X-App-Key
 * Body: { device_id, platform, device_name }
 */
router.post('/guest-token', (req, res) => {
  const appKey = req.get('X-App-Key') || req.body?.['X-App-Key'] || req.body?.['x-app-key'];
  if (!validateAppKey(appKey)) {
    return res.status(401).json({ message: 'Invalid or missing X-App-Key.' });
  }

  const { device_id, platform, device_name } = req.body || {};
  const missing = [];
  if (!device_id || !String(device_id).trim()) missing.push('device_id');
  if (!platform || !String(platform).trim()) missing.push('platform');
  if (!device_name || !String(device_name).trim()) missing.push('device_name');

  if (missing.length > 0) {
    return res.status(400).json({
      message: `Missing required parameter(s): ${missing.join(', ')}`,
    });
  }

  const cleanDeviceId = String(device_id).trim();
  const cleanPlatform = String(platform).trim();
  const cleanDeviceName = String(device_name).trim();

  const { token, expires_in } = createGuestToken({
    device_id: cleanDeviceId,
    platform: cleanPlatform,
    device_name: cleanDeviceName,
  });

  return res.status(201).json({
    token,
    token_type: 'Bearer',
    expires_in,
    guest: {
      device_id: cleanDeviceId,
      platform: cleanPlatform,
      device_name: cleanDeviceName,
    },
  });
});

module.exports = router;
