const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const User = require('../models/User');

const BASE = path.join(__dirname, '../storage/app/public/documents');

// Walk up the parent chain to build nested path by folder names
// e.g. root > "Projects" > "2024" => "Projects/2024"
async function resolveStoragePath(parentId) {
  if (!parentId) return '';
  const parts = [];
  let id = parentId;
  while (id) {
    const node = await Document.findByPk(id);
    if (!node) break;
    parts.unshift(node.name.replace(/[/\\?%*:|"<>]/g, '_')); // sanitize
    id = node.parent_id;
  }
  return parts.join('/');
}

function makeUpload(subDir) {
  const storage = multer.diskStorage({
    destination(req, file, cb) {
      const dir = path.join(BASE, subDir || '');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
    },
  });
  return multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });
}

function docUrl(req, filePath) {
  if (!filePath) return null;
  return `${req.protocol}://${req.get('host')}/storage/app/public/documents/${filePath}`;
}

function stripFileExtension(filename) {
  if (!filename || typeof filename !== 'string') return filename;
  const trimmed = filename.trim();
  const parsed = path.parse(trimmed);
  return parsed.name || trimmed;
}

// GET /api/documents?parent_id=&option_id=
router.get('/', async (req, res) => {
  try {
    const parentId = req.query.parent_id ? Number(req.query.parent_id) : null;
    const where = { parent_id: parentId };
    
    // Support option_id parameter (or fallback to stage_id for backward compatibility)
    const optIdParam = req.query.option_id !== undefined && req.query.option_id !== null && req.query.option_id !== '' 
      ? req.query.option_id 
      : req.query.stage_id;

    if (optIdParam !== undefined && optIdParam !== null && optIdParam !== '') {
      where.option_id = String(optIdParam);
    } else {
      where.option_id = null;
    }

    const docs = await Document.findAll({ where, order: [['type', 'ASC'], ['name', 'ASC']] });
    res.json(docs.map((d) => ({ ...d.toJSON(), file_url: docUrl(req, d.file_path) })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/documents — create folder or upload file
router.post('/', async (req, res) => {
  try {
    const parentId = req.query.parent_id ? Number(req.query.parent_id) : (req.body.parent_id ? Number(req.body.parent_id) : null);
    const subDir = await resolveStoragePath(parentId);
    const upload = makeUpload(subDir);
    upload.single('file')(req, res, async (err) => {
      if (err) return res.status(400).json({ error: err.message });
      try {
        const { name, type, parent_id, created_by, option_id, stage_id } = req.body;
        const rawName = (name && String(name).trim()) || req.file?.originalname || '';
        const docName = (type === 'file' || req.file) && type !== 'folder'
          ? stripFileExtension(rawName)
          : rawName;
        if (type === 'folder') {
          const sanitized = docName.replace(/[/\\?%*:|"<>]/g, '_');
          fs.mkdirSync(path.join(BASE, subDir, sanitized), { recursive: true });
        }
        const filePath = req.file ? (subDir ? `${subDir}/${req.file.filename}` : req.file.filename) : null;

        let createdBy = created_by || req.query.created_by || req.user?.id || (req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : null);
        if (!createdBy) {
          const firstUser = await User.findOne({ order: [['id', 'ASC']] });
          if (firstUser) createdBy = firstUser.id;
        }
        if (createdBy) createdBy = Number(createdBy);

        let optionId = option_id || req.query.option_id || stage_id || req.query.stage_id || null;
        if (optionId) optionId = String(optionId);

        const doc = await Document.create({
          name: docName,
          type,
          parent_id: parent_id || parentId || null,
          file_path: filePath,
          size: req.file ? String(req.file.size) : null,
          mime_type: req.file ? req.file.mimetype : null,
          created_by: createdBy || null,
          option_id: optionId || null,
        });
        res.status(201).json({ ...doc.toJSON(), file_url: docUrl(req, doc.file_path) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/documents/:id/replace — replace file (delete old, upload new)
router.put('/:id/replace', async (req, res) => {
  try {
    const doc = await Document.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    const subDir = await resolveStoragePath(doc.parent_id);
    makeUpload(subDir).single('file')(req, res, async (err) => {
      if (err) return res.status(400).json({ error: err.message });
      try {
        if (!req.file) return res.status(400).json({ error: 'No file provided' });
        if (doc.file_path) {
          const oldPath = path.join(BASE, doc.file_path);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }
        const filePath = subDir ? `${subDir}/${req.file.filename}` : req.file.filename;
        const rawName = req.body?.name && req.body.name.trim() ? req.body.name.trim() : req.file.originalname;
        const newName = doc.type === 'folder' ? rawName : stripFileExtension(rawName);
        await doc.update({
          name: newName,
          file_path: filePath,
          size: String(req.file.size),
          mime_type: req.file.mimetype,
        });
        res.json({ ...doc.toJSON(), file_url: docUrl(req, doc.file_path) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/documents/:id — rename
router.put('/:id', async (req, res) => {
  try {
    const doc = await Document.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    // if renaming a folder, also rename the physical directory
    if (doc.type === 'folder') {
      const parentPath = await resolveStoragePath(doc.parent_id);
      const oldDir = path.join(BASE, parentPath, doc.name.replace(/[/\\?%*:|"<>]/g, '_'));
      const newDir = path.join(BASE, parentPath, req.body.name.replace(/[/\\?%*:|"<>]/g, '_'));
      if (fs.existsSync(oldDir)) fs.renameSync(oldDir, newDir);
    }
    await doc.update({ name: req.body.name });
    res.json({ ...doc.toJSON(), file_url: docUrl(req, doc.file_path) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/documents/:id — deletes node + all descendants
router.delete('/:id', async (req, res) => {
  try {
    async function deleteRecursive(id) {
      const children = await Document.findAll({ where: { parent_id: id } });
      for (const child of children) await deleteRecursive(child.id);
      const doc = await Document.findByPk(id);
      if (doc) {
        if (doc.file_path) {
          const fp = path.join(BASE, doc.file_path);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        }
        await doc.destroy();
      }
    }
    // if deleting a folder, remove the physical directory too
    const doc = await Document.findByPk(Number(req.params.id));
    if (doc?.type === 'folder') {
      const subDir = await resolveStoragePath(doc.parent_id);
      const dirPath = path.join(BASE, subDir, doc.name.replace(/[/\\?%*:|"<>]/g, '_'));
      if (fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true });
    }
    await deleteRecursive(Number(req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
