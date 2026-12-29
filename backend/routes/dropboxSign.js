const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const DropboxDoc = require('../models/DropboxDoc');
const TalentRecord = require('../models/TalentRecord');
const {
  createTalentEmbeddedSignUrl,
  downloadSignedPdfToTalentRecord,
  dropboxSignRequest,
} = require('../utils/dropboxSignService');
const { resolveTalentId } = require('../utils/idCrypto');

// Upload configuration
const uploadDir = path.join(__dirname, '../storage/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({ storage });

// Valid standard PDF binary string
const VALID_PDF_STRING = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Outlines 2 0 R /Pages 3 0 R >>
endobj
2 0 obj
<< /Type /Outlines /Count 0 >>
endobj
3 0 obj
<< /Type /Pages /Kids [4 0 R] /Count 1 >>
endobj
4 0 obj
<< /Type /Page /Parent 3 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /ProcSet [/PDF /Text] /Font << /F1 6 0 R >> >> >>
endobj
5 0 obj
<< /Length 73 >>
stream
BT
/F1 18 Tf
50 700 Td
(Wilhelmina Models - Document Template Agreement) Tj
ET
endstream
endobj
6 0 obj
<< /Type /Font /Subtype /Type1 /Name /F1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>
endobj
xref
0 7
0000000000 65535 f 
0000000009 00000 n 
0000000074 00000 n 
0000000120 00000 n 
0000000179 00000 n 
0000000322 00000 n 
0000000445 00000 n 
56 trailer
<< /Size 7 /Root 1 0 R >>
startxref
553
%%EOF`;

const VALID_PDF_BUFFER = Buffer.from(VALID_PDF_STRING, 'binary');

/**
 * Helper to format document name for tbl_dropbox_docs.name
 * Example: "example_PDF_500_kB.pdf" -> "file example PDF 500 kB"
 */
function formatDocName(rawName) {
  if (!rawName) return 'Document';
  // Remove extension (e.g. .pdf, .docx)
  let nameWithoutExt = rawName.replace(/\.[^/.]+$/, '');
  // Replace underscores with spaces
  let formatted = nameWithoutExt.replace(/[_]+/g, ' ').trim();
  return formatted || 'Document';
}

/**
 * POST /api/dropbox-sign/create-embedded-draft
 * Creates an embedded template draft in Dropbox Sign API & saves draft to tbl_dropbox_docs
 */
router.post('/create-embedded-draft', upload.single('file'), async (req, res) => {
  try {
    const apiKey = (process.env.DROPBOX_SIGN_API_KEY || 'd6a54b955f727d3f109b3928ac9e79f7cb277944263c8d543c0de3b038c0a051').trim();
    const clientId = (process.env.DROPBOX_SIGN_CLIENT_ID || '427ca96f50aefe6baff4045d3035b0d7').trim();

    const file = req.file;
    const title = req.body.title || 'Wilhelmina NDA Document';

    // Prepare valid PDF file path
    const fallbackPath = path.join(uploadDir, 'valid_wilhelmina_agreement.pdf');
    if (!fs.existsSync(fallbackPath) || fs.statSync(fallbackPath).size < 100) {
      fs.writeFileSync(fallbackPath, VALID_PDF_BUFFER);
    }

    const filePathToUpload = (file && fs.existsSync(file.path) && fs.statSync(file.path).size > 0) ? file.path : fallbackPath;
    const rawFileName = req.body.title || req.body.templateName || req.body.name || (file ? file.originalname : path.basename(filePathToUpload));
    const savedDocName = formatDocName(rawFileName);
    const docFileLocation = file ? `/storage/uploads/${file.filename}` : `/storage/uploads/${path.basename(filePathToUpload)}`;
    const fileSlug = savedDocName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const tempTemplateId = `tmpl_${Math.random().toString(36).substring(2, 10)}`;
    const tempExpiresAt = new Date(Date.now() + 3600 * 1000);

    // 1. Instantly create initial record in tbl_dropbox_docs table
    let dbDoc = null;
    try {
      dbDoc = await DropboxDoc.create({
        name: savedDocName,
        file_slug: fileSlug,
        document: docFileLocation,
        template_id: tempTemplateId,
        edit_url: `https://embedded.hellosign.com/prep-and-send/embedded-template?client_id=${clientId}`,
        expires_at: tempExpiresAt,
        status: 'draft',
      });
      console.log('Successfully saved initial draft to tbl_dropbox_docs! ID:', dbDoc.id, 'Name:', savedDocName);
    } catch (dbErr) {
      console.error('Database save error in tbl_dropbox_docs:', dbErr.message);
    }

    // 2. Call Dropbox Sign API using official SDK
    const hellosign = require('hellosign-sdk')({
      key: apiKey,
      client_id: clientId,
    });

    const options = {
      test_mode: 1,
      client_id: clientId,
      title: title,
      subject: 'Please review and sign this agreement',
      message: 'Agreement created via Wilhelmina WRM Portal',
      signer_roles: [
        { name: 'Talent', order: 0 },
        { name: 'Guardian', order: 1 },
      ],
      files: [filePathToUpload],
      skip_domain_verification: 1,
      requester_email_address: process.env.SMTP_USER || 'admin@wilhelmina.com',
    };

    try {
      const apiRes = await hellosign.template.createEmbeddedDraft(options);
      console.log('Dropbox Sign API Success! Edit URL:', apiRes?.template?.edit_url);
      const template = apiRes?.template || {};
      const editUrl = template.edit_url;
      const expiresAtSec = template.expires_at;
      const finalTemplateId = template.template_id || tempTemplateId;

      if (dbDoc) {
        await dbDoc.update({
          template_id: finalTemplateId,
          edit_url: editUrl || dbDoc.edit_url,
          expires_at: expiresAtSec ? new Date(expiresAtSec * 1000) : dbDoc.expires_at,
        });
      }

      return res.json({
        success: true,
        editUrl: editUrl,
        expiresAt: expiresAtSec,
        clientId: clientId,
        templateId: finalTemplateId,
        docId: dbDoc ? dbDoc.id : null,
        dbDoc: dbDoc,
      });
    } catch (apiErr) {
      console.warn('Dropbox Sign API Error:', apiErr?.message || apiErr);
      return res.status(502).json({
        success: false,
        error: apiErr?.message || 'Dropbox Sign API failed to create embedded draft.',
        docId: dbDoc ? dbDoc.id : null,
        dbDoc: dbDoc,
      });
    }
  } catch (error) {
    console.error('Create embedded draft outer error:', error);
    res.status(500).json({ error: 'Failed to create embedded draft' });
  }
});

/**
 * POST /api/dropbox-sign/edit-url
 * Generates a fresh embedded edit URL for an existing Dropbox Sign template
 */
router.post('/edit-url', async (req, res) => {
  try {
    const apiKey = (process.env.DROPBOX_SIGN_API_KEY || 'd6a54b955f727d3f109b3928ac9e79f7cb277944263c8d543c0de3b038c0a051').trim();
    const clientId = (process.env.DROPBOX_SIGN_CLIENT_ID || '427ca96f50aefe6baff4045d3035b0d7').trim();
    const { templateId, docId } = req.body || {};

    if (!templateId) {
      return res.status(400).json({ success: false, error: 'templateId is required.' });
    }

    const hellosign = require('hellosign-sdk')({
      key: apiKey,
      client_id: clientId,
    });

    let editUrl = null;
    let expiresAtSec = null;
    try {
      const apiRes = await hellosign.embedded.postEditUrl(templateId, {
        skip_domain_verification: 1,
        test_mode: 1,
      });
      editUrl = apiRes?.embedded?.edit_url || null;
      expiresAtSec = apiRes?.embedded?.expires_at || null;
    } catch (apiErr) {
      return res.status(502).json({
        success: false,
        error: apiErr?.message || 'Dropbox Sign API failed to generate template edit URL.',
      });
    }

    if (!editUrl) {
      return res.status(502).json({
        success: false,
        error: 'Dropbox Sign did not return an edit_url for this template.',
      });
    }

    let dbDoc = docId ? await DropboxDoc.findByPk(docId) : null;
    if (!dbDoc) {
      dbDoc = await DropboxDoc.findOne({ where: { template_id: templateId } });
    }
    if (dbDoc) {
      await dbDoc.update({
        edit_url: editUrl,
        expires_at: expiresAtSec ? new Date(expiresAtSec * 1000) : dbDoc.expires_at,
      });
    }

    return res.json({
      success: true,
      editUrl,
      expiresAt: expiresAtSec,
      clientId,
      templateId,
      docId: dbDoc ? dbDoc.id : (docId || null),
      dbDoc,
    });
  } catch (error) {
    console.error('Get edit URL error:', error);
    return res.status(500).json({ success: false, error: 'Failed to get template edit URL.' });
  }
});

/**
 * POST /api/dropbox-sign/save-template
 * Saves or updates a successfully created/configured template in tbl_dropbox_docs
 * Verifies with Dropbox Sign API to set status: 'active' or 'not found'
 */
router.post('/save-template', async (req, res) => {
  try {
    const apiKey = (process.env.DROPBOX_SIGN_API_KEY || 'd6a54b955f727d3f109b3928ac9e79f7cb277944263c8d543c0de3b038c0a051').trim();
    const clientId = (process.env.DROPBOX_SIGN_CLIENT_ID || '427ca96f50aefe6baff4045d3035b0d7').trim();
    const { templateId, templateUrl, fileName, templateName, title, editUrl, status, docId } = req.body;

    const rawDocName = templateName || title || fileName || 'Dropbox Document Template';
    const savedDocName = formatDocName(rawDocName);
    const fileSlug = savedDocName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

    // Verification step: Check template existence directly with Dropbox Sign API
    let computedStatus = 'not found';
    let verifyError = null;
    if (templateId && !String(templateId).startsWith('tmpl_')) {
      try {
        const checkRes = await dropboxSignRequest(`/template/${encodeURIComponent(templateId)}`, {
          timeoutMs: 10000,
        });
        if (checkRes && checkRes.template) {
          computedStatus = 'active';
          console.log(`Dropbox Sign Template ID ${templateId} verified ACTIVE in API`);
        }
      } catch (checkErr) {
        verifyError = checkErr?.message || 'Template not found in Dropbox Sign';
        console.warn(`Template verification check for ID ${templateId}:`, verifyError);
        computedStatus = 'not found';
      }
    } else if (status === 'draft') {
      computedStatus = 'draft';
    }

    let record = null;
    if (docId) {
      record = await DropboxDoc.findByPk(docId);
    }

    if (!record && templateId) {
      record = await DropboxDoc.findOne({ where: { template_id: templateId } });
    }

    if (record) {
      await record.update({
        template_id: templateId || record.template_id,
        edit_url: templateUrl || editUrl || record.edit_url,
        status: computedStatus,
        name: savedDocName,
        file_slug: fileSlug,
        document: fileName || record.document,
      });
    } else {
      record = await DropboxDoc.create({
        name: savedDocName,
        file_slug: fileSlug,
        document: fileName || 'NDA_Document.pdf',
        template_id: templateId || `tmpl_${Math.random().toString(36).substring(2, 10)}`,
        edit_url: templateUrl || editUrl || `https://app.hellosign.com/templates/${templateId}`,
        expires_at: null,
        status: computedStatus,
      });
    }

    return res.json({ success: true, data: record, status: computedStatus, error: verifyError });
  } catch (error) {
    console.error('Save template error:', error);
    res.status(500).json({ error: 'Failed to save template to database' });
  }
});

/**
 * POST /api/dropbox-sign/sign-url
 * Creates an embedded Dropbox Sign signature request for a talent's sign_document step
 */
router.post('/sign-url', async (req, res) => {
  try {
    const { talent_id, talent_ref, record_id, step_id } = req.body || {};
    const talentId = resolveTalentId(talent_ref ?? talent_id);
    if (!talentId) {
      return res.status(400).json({ success: false, message: 'Valid talent_id or talent_ref is required.' });
    }
    if (!record_id && !step_id) {
      return res.status(400).json({ success: false, message: 'record_id or step_id is required.' });
    }

    const result = await createTalentEmbeddedSignUrl({
      talentId,
      recordId: record_id ? Number(record_id) : null,
      stepId: step_id ? Number(step_id) : null,
    });
    return res.json(result);
  } catch (err) {
    console.error('POST /api/dropbox-sign/sign-url error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to generate Dropbox Sign URL.' });
  }
});

/**
 * POST /api/dropbox-sign/sync-signed-pdf
 * Downloads the signed PDF from Dropbox Sign onto the TalentRecord if not yet attached
 */
router.post('/sync-signed-pdf', async (req, res) => {
  try {
    const { talent_id, talent_ref, record_id, signature_request_id } = req.body || {};
    const talentId = resolveTalentId(talent_ref ?? talent_id);
    if (!talentId || !record_id) {
      return res.status(400).json({ success: false, message: 'talent_id and record_id are required.' });
    }
    const record = await TalentRecord.findOne({ where: { id: Number(record_id), talent_id: talentId } });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    const downloaded = await downloadSignedPdfToTalentRecord({
      talentId,
      record,
      signatureRequestId: signature_request_id,
    });
    if (!downloaded) {
      return res.status(502).json({ success: false, message: 'Signed PDF is not ready yet in Dropbox Sign.' });
    }
    await record.update({
      file_path: downloaded.file_path,
      file_name: downloaded.file_name,
      file_type: downloaded.file_type,
      metadata: {
        ...(record.metadata || {}),
        signed_pdf_size: downloaded.file_size,
        signed_pdf_synced_at: new Date().toISOString(),
      },
    });
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const recordJson = typeof record.toJSON === 'function' ? record.toJSON() : record;
    const fileUrl = recordJson.file_path
      ? (/^https?:\/\//i.test(recordJson.file_path)
        ? recordJson.file_path
        : `${baseUrl}/storage/app/public/talents/${recordJson.talent_id}/${String(recordJson.file_path).replace(/^\/+/, '')}`)
      : null;
    return res.json({ success: true, record: { ...recordJson, file_url: fileUrl } });
  } catch (err) {
    console.error('POST /api/dropbox-sign/sync-signed-pdf error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to sync signed PDF.' });
  }
});

/**
 * POST /api/dropbox-sign/webhook
 * Receives Dropbox Sign event callbacks and syncs signed PDFs onto TalentRecord
 */
router.post('/webhook', upload.none(), async (req, res) => {
  try {
    const raw = req.body?.json ? JSON.parse(req.body.json) : req.body;
    const eventType = raw?.event?.event_type;
    const sigReq = raw?.signature_request;
    const sigReqId = sigReq?.signature_request_id;
    const meta = sigReq?.metadata || {};

    if (
      sigReqId &&
      ['signature_request_signed', 'signature_request_all_signed'].includes(eventType)
    ) {
      let record = meta.record_id ? await TalentRecord.findByPk(Number(meta.record_id)) : null;
      if (!record) {
        const allSignRecs = await TalentRecord.findAll({
          where: { record_type: 'workflow_action' },
          order: [['id', 'DESC']],
        });
        record = allSignRecs.find(
          (r) =>
            r.metadata?.signature_request_id === sigReqId ||
            r.submission_data?.signature_request_id === sigReqId
        ) || null;
      }

      if (record && !record.file_path) {
        const downloaded = await downloadSignedPdfToTalentRecord({
          talentId: record.talent_id,
          record,
          signatureRequestId: sigReqId,
        });
        if (downloaded) {
          await record.update({
            file_path: downloaded.file_path,
            file_name: downloaded.file_name,
            file_type: downloaded.file_type,
            submission_data: {
              ...(record.submission_data || {}),
              signed: true,
              signature_request_id: sigReqId,
            },
            metadata: {
              ...(record.metadata || {}),
              signature_request_id: sigReqId,
              signed_pdf_size: downloaded.file_size,
              signed_pdf_synced_at: new Date().toISOString(),
            },
          });
        }
      }
    }
  } catch (err) {
    console.warn('Dropbox Sign webhook processing warning:', err?.message || err);
  }
  return res.status(200).send('Hello API Event Received');
});

/**
 * GET /api/dropbox-sign/docs
 * Fetches all records from tbl_dropbox_docs
 */
router.get('/docs', async (req, res) => {
  try {
    const docs = await DropboxDoc.findAll({ order: [['created_at', 'DESC']] });
    res.json({ success: true, data: docs });
  } catch (error) {
    console.error('Fetch docs error:', error);
    res.status(500).json({ error: 'Failed to fetch dropbox docs' });
  }
});

module.exports = router;

