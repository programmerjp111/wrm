const router = require('express').Router();
const nodemailer = require('nodemailer');
const EmailTemplate = require('../models/EmailTemplate');
const { wrapEmailHtml } = require('../utils/wrapEmailHtml');

// GET /api/email-templates
router.get('/', async (req, res) => {
  try {
    const rows = await EmailTemplate.findAll({ order: [['id', 'DESC']] });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function sanitizeBodyHtml(b = '') {
  if (!b) return '';
  return b.replace(/(<p>\s*<br\s*\/?>\s*<\/p>)+/gi, '');
}

// POST /api/email-templates
router.post('/', async (req, res) => {
  try {
    const { title, subject, body, status } = req.body;
    const cleanBody = sanitizeBodyHtml(body);
    const row = await EmailTemplate.create({ title, subject, body: cleanBody, status });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/email-templates/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await EmailTemplate.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { title, subject, body, status } = req.body;
    const cleanBody = sanitizeBodyHtml(body);
    await row.update({ title, subject, body: cleanBody, status });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/email-templates/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await EmailTemplate.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/email-templates/:id/send-test
router.post('/:id/send-test', async (req, res) => {
  try {
    const { to, subject: customSubject, body: customBody } = req.body;
    if (!to) return res.status(400).json({ message: 'Recipient email is required.' });

    let emailSubject = customSubject;
    let emailBody = customBody;

    if (req.params.id && req.params.id !== '0' && req.params.id !== 'undefined') {
      const row = await EmailTemplate.findByPk(req.params.id);
      if (row) {
        if (!emailSubject) emailSubject = row.subject;
        if (emailBody === undefined || emailBody === null) emailBody = row.body;
      }
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const { html, attachments } = await wrapEmailHtml(emailBody || `<p>${emailSubject || ''}</p>`);

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: emailSubject || 'Test Email',
      html,
      attachments,
    });

    res.json({ message: 'Test email sent.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
