const nodemailer = require('nodemailer');
const EmailTemplate = require('../models/EmailTemplate');
const { wrapEmailHtml } = require('./wrapEmailHtml');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function generateRandomPassword(len = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function replacePlaceholders(str = '', variables = {}) {
  let out = String(str || '');
  for (const [key, val] of Object.entries(variables)) {
    const safeVal = val !== undefined && val !== null ? String(val) : '';
    const re = new RegExp(`\\[${key}\\]`, 'gi');
    out = out.replace(re, safeVal);
  }
  return out;
}

/**
 * Look up an EmailTemplate by title and replace [placeholder] variables,
 * falling back to provided subject/body if no template is found.
 */
async function renderEmailTemplate(templateTitle, variables = {}, fallback = { subject: '', body: '' }) {
  let subject = fallback.subject || '';
  let body = fallback.body || '';

  if (templateTitle) {
    try {
      const tmpl = await EmailTemplate.findOne({ where: { title: templateTitle } });
      if (tmpl) {
        if (tmpl.subject) subject = tmpl.subject;
        if (tmpl.body) body = tmpl.body;
      }
    } catch {
      // Fall back to default subject/body
    }
  }

  return {
    subject: replacePlaceholders(subject, variables),
    body: replacePlaceholders(body, variables),
  };
}

/**
 * Common reusable email sender.
 * Automatically wraps bodyHtml in the Wilhelmina branded email layout unless wrap=false.
 */
async function sendEmail({
  to,
  subject,
  bodyHtml = '',
  text = undefined,
  from = undefined,
  wrap = true,
  attachments = [],
}) {
  if (!to) {
    return { sent: false, error: 'Recipient email (to) is required.' };
  }

  try {
    let finalHtml = bodyHtml;
    let finalAttachments = Array.isArray(attachments) ? [...attachments] : [];

    if (wrap && bodyHtml) {
      const wrapped = await wrapEmailHtml(bodyHtml);
      finalHtml = wrapped.html;
      if (Array.isArray(wrapped.attachments)) {
        finalAttachments = [...wrapped.attachments, ...finalAttachments];
      }
    }

    const fromAddress =
      from || `${process.env.SMTP_FROM || process.env.SMTP_USER} <${process.env.SMTP_USER}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      html: finalHtml,
      ...(text ? { text } : {}),
      ...(finalAttachments.length ? { attachments: finalAttachments } : {}),
    });

    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error('sendEmail error:', err.message);
    return { sent: false, error: err.message };
  }
}

/**
 * Render an EmailTemplate (or fallback) and send it via sendEmail.
 */
async function sendTemplatedEmail({ to, templateTitle, variables = {}, fallback = {}, wrap = true, attachments = [] }) {
  const { subject, body } = await renderEmailTemplate(templateTitle, variables, fallback);
  return sendEmail({ to, subject, bodyHtml: body, wrap, attachments });
}

module.exports = {
  transporter,
  generateRandomPassword,
  replacePlaceholders,
  renderEmailTemplate,
  sendEmail,
  sendTemplatedEmail,
};
