const router = require('express').Router({ mergeParams: true });
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Talent = require('../models/Talent');
const TalentRecord = require('../models/TalentRecord');
const TalentRecordAudit = require('../models/TalentRecordAudit');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const {
  stepRequiresApproval,
  checkStepUnlockedInGroup,
  activateSiblingAgentApproval,
  createAuditEntry,
  initializeTalentRecords,
  checkAndAdvanceJourneyStage,
  summarizeTalentRecords,
  buildDerivedJourney,
  logTalentActivity,
  resolveStageAgentId,
} = require('../utils/talentRecordService');
const { emitTalentWorkflowEvent } = require('../sockets');
const { resolveTalentId } = require('../utils/idCrypto');

const TALENT_STORAGE_BASE = path.join(__dirname, '../storage/app/public/talents');

function getRecordStepType(record) {
  return record?.metadata?.step_type || record?.step?.type || null;
}

const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, cb) {
      const dir = path.join(TALENT_STORAGE_BASE, String(req.talent?.id || resolveTalentId(req.params.talentId) || 'general'));
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

const RECORD_INCLUDES = [
  { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'creator', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'updater', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
  { model: Stage, as: 'stage', attributes: ['id', 'name', 'phase_id', 'agent_id'] },
  { model: Step, as: 'step', attributes: ['id', 'title', 'type', 'actor', 'option_id', 'group_name', 'sort_order'] },
];

function formatRecord(req, row) {
  const json = row.toJSON();
  let fileUrl = json.metadata?.url || null;
  if (json.file_path) {
    if (/^https?:\/\//i.test(json.file_path)) {
      fileUrl = json.file_path;
    } else {
      fileUrl = `${req.protocol}://${req.get('host')}/storage/app/public/talents/${json.talent_id}/${json.file_path}`;
    }
  }
  return {
    ...json,
    file_url: fileUrl,
  };
}

// Validate talentId on all routes
router.use(async (req, res, next) => {
  try {
    const talentId = resolveTalentId(req.params.talentId);
    if (!talentId) {
      return res.status(400).json({ message: 'Invalid talent ID.' });
    }
    req.params.talentId = String(talentId);
    const talent = await Talent.findByPk(talentId);
    if (!talent) {
      return res.status(404).json({ message: 'Talent not found.' });
    }
    req.talent = talent;
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/talents/:talentId/records
router.get('/', async (req, res) => {
  try {
    const {
      record_type,
      status,
      priority,
      search,
      page = 1,
      limit = 50,
    } = req.query;

    const where = { talent_id: req.talent.id };
    if (record_type && record_type !== 'all') {
      where.record_type = String(record_type).trim().toLowerCase();
    }
    if (status && status !== 'all') {
      where.status = status;
    }
    if (priority && priority !== 'all') {
      where.priority = priority;
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { title: { [Op.like]: q } },
        { description: { [Op.like]: q } },
        { file_name: { [Op.like]: q } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const offset = (pageNum - 1) * limitNum;

    const order =
      record_type === 'journey'
        ? [['sort_order', 'ASC'], ['id', 'ASC']]
        : record_type === 'activity' || record_type === 'workflow_action'
          ? [['created_at', 'DESC'], ['id', 'DESC']]
          : [['sort_order', 'ASC'], ['created_at', 'DESC'], ['id', 'DESC']];

    if (record_type === 'journey') {
      const [derived, summary] = await Promise.all([
        buildDerivedJourney(req.talent),
        summarizeTalentRecords(req.talent),
      ]);
      return res.json({
        records: derived,
        counts: summary.counts,
        progress: summary.progress,
        pagination: { total: derived.length, page: 1, limit: derived.length || 50, totalPages: 1 },
      });
    }

    const [{ rows, count }, summary] = await Promise.all([
      TalentRecord.findAndCountAll({
        where,
        include: RECORD_INCLUDES,
        order,
        limit: limitNum,
        offset,
      }),
      summarizeTalentRecords(req.talent),
    ]);

    res.json({
      records: rows.map((r) => formatRecord(req, r)),
      counts: summary.counts,
      progress: summary.progress,
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(count / limitNum)),
      },
    });
  } catch (err) {
    console.error('GET /api/talents/:talentId/records error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records/sync-journey
router.post('/sync-journey', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const existingActions = await TalentRecord.count({
      where: { talent_id: req.talent.id, record_type: 'workflow_action' },
      transaction: t,
    });
    if (existingActions === 0 && req.talent.workflow_id) {
      await initializeTalentRecords(req.talent, { transaction: t });
    }
    await t.commit();
    const summary = await summarizeTalentRecords(req.talent);
    res.json({ ok: true, ...summary });
  } catch (err) {
    await t.rollback();
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records
router.post('/', upload.single('file'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const body = req.body || {};
    const recordType = String(body.record_type || '').trim().toLowerCase();
    if (!recordType || !/^[a-z0-9_-]+$/.test(recordType)) {
      await t.rollback();
      return res.status(400).json({ message: 'Valid record_type is required (e.g. task, journey, file, activity).' });
    }

    let parsedMetadata = {};
    if (body.metadata) {
      try {
        parsedMetadata = typeof body.metadata === 'string' ? JSON.parse(body.metadata) : body.metadata;
      } catch {
        parsedMetadata = {};
      }
    }

    const uploadedFile = req.file;
    const rawTitle = String(body.title || '').trim();
    const finalTitle = rawTitle || (uploadedFile ? uploadedFile.originalname : '');

    if (!finalTitle) {
      await t.rollback();
      return res.status(400).json({ message: 'Title is required.' });
    }

    let filePath = body.file_path || null;
    let fileName = body.file_name || null;
    let fileType = body.file_type || null;

    if (uploadedFile) {
      filePath = uploadedFile.filename;
      fileName = uploadedFile.originalname;
      fileType = uploadedFile.mimetype || path.extname(uploadedFile.originalname).replace('.', '').toUpperCase();
      parsedMetadata = {
        ...parsedMetadata,
        file_size: uploadedFile.size,
        mime_type: uploadedFile.mimetype,
      };
    }

    const status = body.status || (recordType === 'activity' ? 'logged' : recordType === 'file' ? 'uploaded' : 'pending');
    const isCompleted = status === 'completed' || status === 'approved';
    const userId = body.created_by ? Number(body.created_by) : null;

    let sortOrder = body.sort_order !== undefined ? Number(body.sort_order) : 0;
    if (!sortOrder && recordType === 'journey') {
      const maxOrder = await TalentRecord.max('sort_order', {
        where: { talent_id: req.talent.id, record_type: 'journey' },
        transaction: t,
      });
      sortOrder = (maxOrder || 0) + 1;
    }

    const created = await TalentRecord.create(
      {
        talent_id: req.talent.id,
        record_type: recordType,
        title: finalTitle,
        description: body.description || null,
        status,
        priority: body.priority || 'medium',
        assigned_to: body.assigned_to ? Number(body.assigned_to) : null,
        due_date: body.due_date || null,
        start_date: body.start_date || (recordType === 'activity' ? new Date() : null),
        completed_at: isCompleted ? new Date() : (body.completed_at || null),
        file_path: filePath,
        file_name: fileName,
        file_type: fileType,
        metadata: parsedMetadata,
        sort_order: sortOrder,
        created_by: userId,
        updated_by: userId,
      },
      { transaction: t }
    );

    if (recordType === 'task' || recordType === 'file') {
      await logTalentActivity(req.talent.id, {
        title: recordType === 'task' ? `Task created: ${finalTitle}` : `File uploaded: ${finalTitle}`,
        description: body.description || null,
        activityType: recordType,
        tag: recordType === 'task' ? 'Task' : 'File',
        createdBy: userId,
        transaction: t,
      });
    }

    await t.commit();
    const full = await TalentRecord.findByPk(created.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);

    if (recordType === 'file') {
      const targetAgentId = created.stage_id
        ? await resolveStageAgentId(created.stage_id, req.talent)
        : req.talent.agent_id;
      emitTalentWorkflowEvent({
        talentId: req.talent.id,
        agentId: targetAgentId,
        event: 'talent:file:uploaded',
        payload: { record: formatted },
      });
    }

    res.status(201).json(formatted);
  } catch (err) {
    await t.rollback();
    console.error('POST /api/talents/:talentId/records error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/talents/:talentId/records/:recordId
router.put('/:recordId', async (req, res) => {
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
    });
    if (!record) return res.status(404).json({ message: 'Record not found.' });

    const body = req.body || {};
    const updates = {};
    const allowedFields = [
      'title',
      'description',
      'status',
      'priority',
      'assigned_to',
      'due_date',
      'start_date',
      'completed_at',
      'file_path',
      'file_name',
      'file_type',
      'sort_order',
      'updated_by',
    ];

    for (const f of allowedFields) {
      if (body[f] !== undefined) {
        updates[f] = body[f] === '' ? null : body[f];
      }
    }

    if (body.metadata !== undefined) {
      const nextMeta = typeof body.metadata === 'string' ? JSON.parse(body.metadata) : body.metadata;
      updates.metadata = { ...(record.metadata || {}), ...(nextMeta || {}) };
    }

    if (updates.status) {
      if ((updates.status === 'completed' || updates.status === 'approved') && !record.completed_at && !updates.completed_at) {
        updates.completed_at = new Date();
      } else if (updates.status === 'pending' || updates.status === 'in_progress') {
        updates.completed_at = null;
      }
    }

    await record.update(updates);
    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    res.json(formatRecord(req, full));
  } catch (err) {
    console.error('PUT /api/talents/:talentId/records/:recordId error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/talents/:talentId/records/:recordId/status
router.patch('/:recordId/status', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'option_id'] }],
      transaction: t,
    });
    if (!record) {
      await t.rollback();
      return res.status(404).json({ message: 'Record not found.' });
    }

    const { status, updated_by = null } = req.body || {};
    if (!status) {
      await t.rollback();
      return res.status(400).json({ message: 'Status is required.' });
    }

    const isDone = status === 'completed' || status === 'approved';

    // Mandatory workflow actions must be approved before advancing a journey stage
    if (record.record_type === 'journey' && isDone) {
      const pendingMandatory = await TalentRecord.count({
        where: {
          talent_id: req.talent.id,
          journey_record_id: record.id,
          record_type: { [Op.in]: ['workflow_action', 'task'] },
          is_mandatory: true,
          approval_status: { [Op.ne]: 'approved' },
          submission_status: { [Op.ne]: 'cancelled' },
        },
        transaction: t,
      });
      if (pendingMandatory > 0) {
        await t.rollback();
        return res.status(400).json({
          message: `Cannot complete stage "${record.title}" while ${pendingMandatory} mandatory workflow action(s) are pending approval.`,
        });
      }
    }

    await record.update(
      {
        status,
        completed_at: isDone ? new Date() : null,
        updated_by: updated_by ? Number(updated_by) : record.updated_by,
      },
      { transaction: t }
    );

    if (record.record_type === 'task' || record.record_type === 'journey') {
      await logTalentActivity(req.talent.id, {
        title: `${record.record_type === 'journey' ? 'Journey stage' : 'Task'} "${record.title}" marked ${status}`,
        activityType: 'status_change',
        tag: record.record_type === 'journey' ? 'Journey' : 'Task',
        createdBy: updated_by ? Number(updated_by) : null,
        transaction: t,
      });
    }

    await t.commit();
    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);

    const targetAgentId = full?.stage_id
      ? await resolveStageAgentId(full.stage_id, req.talent, { optionId: full.step?.option_id || null })
      : (full?.assigned_to || req.talent.agent_id);

    emitTalentWorkflowEvent({
      talentId: req.talent.id,
      agentId: targetAgentId,
      event: isResubmission ? 'submission:resubmitted' : 'submission:created',
      payload: { record: formatted },
    });

    const submitMessage = requiresApproval
      ? 'Document submitted for agent approval.'
      : 'Document signed and submitted. No agent approval required.';

    res.json({
      ...formatted,
      requires_approval: requiresApproval,
      message: submitMessage,
    });
  } catch (err) {
    await t.rollback();
    console.error('PATCH /api/talents/:talentId/records/:recordId/status error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records/:recordId/submit
router.post('/:recordId/submit', upload.single('file'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'option_id'] }],
      transaction: t,
    });
    if (!record) {
      await t.rollback();
      return res.status(404).json({ message: 'Record not found.' });
    }

    const body = req.body || {};
    const actorType = body.actor_type === 'agent' || body.actor_type === 'admin' ? body.actor_type : 'talent';

    if (getRecordStepType(record) === 'agent_approval' && actorType === 'talent') {
      await t.rollback();
      return res.status(403).json({ message: 'This step is an agent-only approval step and cannot be submitted by talent.' });
    }

    if (record.approval_status === 'approved' && !record.metadata?.allow_edit_after_approval) {
      await t.rollback();
      return res.status(403).json({ message: 'Approved submissions cannot be edited.' });
    }

    if (actorType === 'talent') {
      const { unlocked, blockingStep } = await checkStepUnlockedInGroup(record, { transaction: t });
      if (!unlocked) {
        await t.rollback();
        return res.status(400).json({
          message: `Please complete "${blockingStep?.title || 'the previous step'}" first.`,
        });
      }
    }

    let submissionData = record.submission_data || {};
    if (body.submission_data) {
      try {
        submissionData = typeof body.submission_data === 'string' ? JSON.parse(body.submission_data) : body.submission_data;
      } catch {
        submissionData = { notes: String(body.submission_data) };
      }
    }

    const prevSubStatus = record.submission_status;
    const prevApprStatus = record.approval_status;
    const isViewContent = getRecordStepType(record) === 'view_content';
    const requiresApproval = isViewContent ? false : await stepRequiresApproval(record);
    const isResubmission = prevSubStatus === 'rejected' || prevSubStatus === 'changes_requested' || prevApprStatus === 'rejected' || prevApprStatus === 'changes_requested';
    const nextSubStatus = isViewContent
      ? 'approved'
      : requiresApproval
        ? (isResubmission ? 'resubmitted' : 'pending_approval')
        : 'submitted';
    const nextApprStatus = isViewContent ? 'approved' : (requiresApproval ? 'pending' : 'not_required');
    const nextStatus = isViewContent ? 'approved' : (requiresApproval ? 'in_progress' : 'completed');

    let filePath = record.file_path;
    let fileName = record.file_name;
    let fileType = record.file_type;
    let nextMetadata = { ...(record.metadata || {}) };

    if (req.file) {
      filePath = req.file.filename;
      fileName = req.file.originalname;
      fileType = req.file.mimetype || path.extname(req.file.originalname).replace('.', '').toUpperCase();
      nextMetadata = {
        ...nextMetadata,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
      };
    }

    const now = new Date();
    const actorId = body.submitted_by ? Number(body.submitted_by) : req.talent.id;
    const actorName = body.actor_name || req.talent.full_name;

    await record.update(
      {
        status: nextStatus,
        submission_status: nextSubStatus,
        approval_status: nextApprStatus,
        submission_data: submissionData,
        submitted_at: now,
        submitted_by: actorId,
        completed_at: requiresApproval ? null : now,
        file_path: filePath,
        file_name: fileName,
        file_type: fileType,
        metadata: nextMetadata,
      },
      { transaction: t }
    );

    await createAuditEntry({
      recordId: record.id,
      talentId: req.talent.id,
      action: requiresApproval ? (isResubmission ? 'resubmitted' : 'submitted') : 'approved',
      actorType,
      actorId,
      actorName,
      previousSubmissionStatus: prevSubStatus,
      newSubmissionStatus: nextSubStatus,
      previousApprovalStatus: prevApprStatus,
      newApprovalStatus: nextApprStatus,
      comment: submissionData?.notes || body.notes || (requiresApproval ? (isResubmission ? 'Resubmitted for review' : 'Submitted for approval') : 'Completed (no approval required)'),
      submissionSnapshot: { submission_data: submissionData, file_name: fileName, file_path: filePath },
      transaction: t,
    });

    let journeyResult = null;
    if (requiresApproval) {
      await activateSiblingAgentApproval(record, {
        isResubmission,
        actorId,
        submissionData,
        now,
        transaction: t,
      });
    } else if (record.stage_id || record.journey_record_id) {
      await activateSiblingAgentApproval(record, {
        isResubmission,
        actorId,
        submissionData,
        now,
        transaction: t,
        targetTypes: ['mark_attendance'],
      });
      journeyResult = await checkAndAdvanceJourneyStage(req.talent, record.stage_id || record.journey_record_id, {
        actorId: null,
        actorName: 'System',
        transaction: t,
      });
    }

    await t.commit();
    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);

    const targetAgentId = full?.stage_id
      ? await resolveStageAgentId(full.stage_id, req.talent, { optionId: full.step?.option_id || null })
      : (full?.assigned_to || req.talent.agent_id);

    emitTalentWorkflowEvent({
      talentId: req.talent.id,
      agentId: targetAgentId,
      event: requiresApproval ? (isResubmission ? 'submission:resubmitted' : 'submission:created') : 'talent:action:updated',
      payload: { record: formatted, journeyAdvance: journeyResult },
    });

    if (journeyResult?.advanced) {
      await req.talent.reload();
      emitTalentWorkflowEvent({
        talentId: req.talent.id,
        agentId: req.talent.agent_id || targetAgentId,
        event: 'talent:journey:updated',
        payload: journeyResult,
      });
    }

    const submitMessage = requiresApproval
      ? 'Document submitted for agent approval.'
      : 'Document signed and submitted. No agent approval required.';

    res.json({
      ...formatted,
      requires_approval: requiresApproval,
      message: submitMessage,
    });
  } catch (err) {
    await t.rollback();
    console.error('POST /api/talents/:talentId/records/:recordId/submit error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records/:recordId/review
router.post('/:recordId/review', upload.single('agent_file'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'option_id'] }],
      transaction: t,
    });
    if (!record) {
      await t.rollback();
      return res.status(404).json({ message: 'Record not found.' });
    }

    if (record.approval_status === 'not_required') {
      await t.rollback();
      return res.status(400).json({ message: 'This step does not require agent approval.' });
    }

    const {
      decision,
      rejection_reason,
      reviewer_notes,
      reviewer_id = null,
      reviewer_name = 'Agent',
      reviewer_role = 'agent',
      document_category = 'Signed Document',
    } = req.body || {};

    // Permission check: assigned stage agent or admin can review (admins can review any)
    if (reviewer_role === 'agent' && reviewer_id) {
      const stageAgentId = await resolveStageAgentId(record.stage_id, req.talent, {
        optionId: record.step?.option_id || null,
        transaction: t,
      });
      const effectiveAgentId = stageAgentId || record.assigned_to || req.talent.agent_id || null;
      if (effectiveAgentId && Number(effectiveAgentId) !== Number(reviewer_id)) {
        await t.rollback();
        return res.status(403).json({ message: 'You are not assigned to this stage.' });
      }
    }

    if (!['approve', 'reject', 'request_changes'].includes(decision)) {
      await t.rollback();
      return res.status(400).json({ message: 'Decision must be approve, reject, or request_changes.' });
    }

    if (decision === 'reject' && !String(rejection_reason || '').trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Rejection reason is required.' });
    }

    if (decision === 'request_changes' && !String(reviewer_notes || '').trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Instructions are required when requesting changes.' });
    }

    const prevSubStatus = record.submission_status;
    const prevApprStatus = record.approval_status;
    const now = new Date();

    const nextSubStatus =
      decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested';
    const nextApprStatus =
      decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested';
    const nextStatus = decision === 'approve' ? 'completed' : decision === 'reject' ? 'rejected' : 'pending';

    let nextMetadata = { ...(record.metadata || {}) };
    let agentFileRecord = null;

    if (req.file) {
      const agentFileUrl = `${req.protocol}://${req.get('host')}/storage/app/public/talents/${req.talent.id}/${req.file.filename}`;
      agentFileRecord = await TalentRecord.create(
        {
          talent_id: req.talent.id,
          workflow_id: record.workflow_id || req.talent.workflow_id || null,
          stage_id: record.stage_id || null,
          journey_record_id: record.journey_record_id || null,
          record_type: 'file',
          title: `${document_category}: ${req.file.originalname}`,
          description: `Uploaded by ${reviewer_name} during review of "${record.title}"`,
          status: 'approved',
          submission_status: 'approved',
          approval_status: 'approved',
          is_mandatory: false,
          file_path: req.file.filename,
          file_name: req.file.originalname,
          file_type: req.file.mimetype || path.extname(req.file.originalname).replace('.', '').toUpperCase(),
          completed_at: now,
          created_by: reviewer_id ? Number(reviewer_id) : null,
          updated_by: reviewer_id ? Number(reviewer_id) : null,
          metadata: {
            source_record_id: record.id,
            document_category,
            uploaded_by_agent: true,
            keep_open_after_complete: true,
            file_size: req.file.size,
            mime_type: req.file.mimetype,
          },
        },
        { transaction: t }
      );

      nextMetadata = {
        ...nextMetadata,
        agent_file_id: agentFileRecord.id,
        agent_file_name: req.file.originalname,
        agent_file_url: agentFileUrl,
        agent_document_category: document_category,
      };
    }

function buildClearedSignDocumentFields(targetRecord, talentId, baseMetadata) {
  if (getRecordStepType(targetRecord) !== 'sign_document') return {};
  if (targetRecord.file_path && !/^https?:\/\//i.test(targetRecord.file_path)) {
    const oldFile = path.join(TALENT_STORAGE_BASE, String(talentId), targetRecord.file_path);
    if (fs.existsSync(oldFile)) {
      try {
        fs.unlinkSync(oldFile);
      } catch {
        // ignore unlink errors
      }
    }
  }
  const cleanMeta = { ...(baseMetadata || targetRecord.metadata || {}) };
  delete cleanMeta.signature_id;
  delete cleanMeta.signature_request_id;
  delete cleanMeta.signed_pdf_size;
  delete cleanMeta.signed_pdf_synced_at;
  const cleanSubData = { ...(targetRecord.submission_data || {}) };
  delete cleanSubData.signature_id;
  delete cleanSubData.signature_request_id;
  delete cleanSubData.signed;

  return {
    file_path: null,
    file_name: null,
    file_type: null,
    metadata: cleanMeta,
    submission_data: cleanSubData,
  };
}

    const clearedSelfFields = decision !== 'approve'
      ? buildClearedSignDocumentFields(record, req.talent.id, nextMetadata)
      : {};

    await record.update(
      {
        status: nextStatus,
        submission_status: nextSubStatus,
        approval_status: nextApprStatus,
        completed_at: decision === 'approve' ? now : null,
        reviewed_by: reviewer_id ? Number(reviewer_id) : null,
        reviewed_at: now,
        rejection_reason: decision === 'reject' ? String(rejection_reason).trim() : (decision === 'approve' ? null : record.rejection_reason),
        reviewer_notes: reviewer_notes ? String(reviewer_notes).trim() : record.reviewer_notes,
        metadata: nextMetadata,
        ...clearedSelfFields,
        updated_by: reviewer_id ? Number(reviewer_id) : null,
      },
      { transaction: t }
    );

    const commentText =
      decision === 'reject'
        ? String(rejection_reason).trim()
        : String(reviewer_notes || '').trim() || (decision === 'approve' ? 'Approved' : null);

    await createAuditEntry({
      recordId: record.id,
      talentId: req.talent.id,
      action: decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested',
      actorType: reviewer_role === 'admin' ? 'admin' : 'agent',
      actorId: reviewer_id ? Number(reviewer_id) : null,
      actorName: reviewer_name,
      previousSubmissionStatus: prevSubStatus,
      newSubmissionStatus: nextSubStatus,
      previousApprovalStatus: prevApprStatus,
      newApprovalStatus: nextApprStatus,
      comment: commentText,
      transaction: t,
    });

    const sourceGroupName = record.step?.group_name ?? record.metadata?.group_name ?? null;
    const sourceOptionId = record.step?.option_id ?? record.metadata?.option_id ?? null;
    const sourceSortOrder = record.step?.sort_order ?? null;
    const sameGroupAndOption = (sib) => {
      const sibGroup = sib.step?.group_name ?? sib.metadata?.group_name ?? null;
      const sibOption = sib.step?.option_id ?? sib.metadata?.option_id ?? null;
      if (sourceOptionId && sibOption && Number(sourceOptionId) !== Number(sibOption)) return false;
      if (sourceGroupName && sibGroup && sourceGroupName !== sibGroup) return false;
      if (!sourceGroupName && sibGroup) return false;
      if (sourceGroupName && !sibGroup) return false;
      return true;
    };

    const TALENT_SUBMISSION_STEP_TYPES = ['sign_document', 'upload_files', 'complete_quiz', 'talent_confirmation'];
    const currentStepType = getRecordStepType(record);
    if (record.stage_id) {
      if (currentStepType !== 'agent_approval' && TALENT_SUBMISSION_STEP_TYPES.includes(currentStepType)) {
        const siblingWorkflowRecords = await TalentRecord.findAll({
          where: {
            talent_id: req.talent.id,
            stage_id: record.stage_id,
            record_type: 'workflow_action',
            id: { [Op.ne]: record.id },
          },
          include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'group_name', 'option_id', 'sort_order'] }],
          transaction: t,
        });
        const sameGroupOrdered = siblingWorkflowRecords
          .filter(sameGroupAndOption)
          .sort((a, b) => ((a.step?.sort_order ?? 0) - (b.step?.sort_order ?? 0)) || ((a.step_id || a.id) - (b.step_id || b.id)));
        const immediateNext = sourceSortOrder !== null && sourceSortOrder !== undefined
          ? sameGroupOrdered.find((sib) => {
              const sibSort = sib.step?.sort_order ?? 0;
              return sibSort > sourceSortOrder || (sibSort === sourceSortOrder && Number(sib.step_id) > Number(record.step_id));
            })
          : sameGroupOrdered[0];
        const siblingApprovals =
          immediateNext && getRecordStepType(immediateNext) === 'agent_approval'
            ? [immediateNext]
            : [];

        for (const sibling of siblingApprovals) {
          if (decision === 'approve' && sibling.approval_status !== 'approved') {
            const sibPrevSub = sibling.submission_status;
            const sibPrevAppr = sibling.approval_status;
            await sibling.update(
              {
                status: 'completed',
                submission_status: 'approved',
                approval_status: 'approved',
                completed_at: now,
                reviewed_by: reviewer_id ? Number(reviewer_id) : null,
                reviewed_at: now,
                metadata: {
                  ...(sibling.metadata || {}),
                  auto_completed_from_record_id: record.id,
                  ...(nextMetadata.agent_file_id ? {
                    agent_file_id: nextMetadata.agent_file_id,
                    agent_file_name: nextMetadata.agent_file_name,
                    agent_file_url: nextMetadata.agent_file_url,
                    agent_document_category: nextMetadata.agent_document_category,
                  } : {}),
                },
                updated_by: reviewer_id ? Number(reviewer_id) : null,
              },
              { transaction: t }
            );
            await createAuditEntry({
              recordId: sibling.id,
              talentId: req.talent.id,
              action: 'approved',
              actorType: reviewer_role === 'admin' ? 'admin' : 'agent',
              actorId: reviewer_id ? Number(reviewer_id) : null,
              actorName: reviewer_name,
              previousSubmissionStatus: sibPrevSub,
              newSubmissionStatus: 'approved',
              previousApprovalStatus: sibPrevAppr,
              newApprovalStatus: 'approved',
              comment: `Auto-completed on approval of "${record.title}"`,
              transaction: t,
            });
          } else if (decision !== 'approve' && sibling.status !== 'pending') {
            await sibling.update(
              {
                status: 'pending',
                submission_status: 'not_submitted',
                approval_status: 'pending',
                completed_at: null,
                updated_by: reviewer_id ? Number(reviewer_id) : null,
              },
              { transaction: t }
            );
          }
        }
      } else if (currentStepType === 'agent_approval') {
        const siblingSubmissionCandidates = await TalentRecord.findAll({
          where: {
            talent_id: req.talent.id,
            stage_id: record.stage_id,
            record_type: 'workflow_action',
            submission_status: { [Op.in]: ['pending_approval', 'resubmitted', 'submitted'] },
            id: { [Op.ne]: record.id },
          },
          include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'group_name', 'option_id'] }],
          transaction: t,
        });
        const siblingSubmissions = siblingSubmissionCandidates.filter(
          (sibling) => TALENT_SUBMISSION_STEP_TYPES.includes(getRecordStepType(sibling)) && sameGroupAndOption(sibling)
        );

        for (const sibling of siblingSubmissions) {
          const sibPrevSub = sibling.submission_status;
          const sibPrevAppr = sibling.approval_status;
          const sibMetadata = {
            ...(sibling.metadata || {}),
            ...(nextMetadata.agent_file_id ? {
              agent_file_id: nextMetadata.agent_file_id,
              agent_file_name: nextMetadata.agent_file_name,
              agent_file_url: nextMetadata.agent_file_url,
              agent_document_category: nextMetadata.agent_document_category,
            } : {}),
          };
          const clearedSibFields = decision !== 'approve'
            ? buildClearedSignDocumentFields(sibling, req.talent.id, sibMetadata)
            : {};

          await sibling.update(
            {
              status: nextStatus,
              submission_status: nextSubStatus,
              approval_status: nextApprStatus,
              completed_at: decision === 'approve' ? now : null,
              reviewed_by: reviewer_id ? Number(reviewer_id) : null,
              reviewed_at: now,
              rejection_reason: decision === 'reject' ? String(rejection_reason).trim() : (decision === 'approve' ? null : sibling.rejection_reason),
              reviewer_notes: reviewer_notes ? String(reviewer_notes).trim() : sibling.reviewer_notes,
              metadata: sibMetadata,
              ...clearedSibFields,
              updated_by: reviewer_id ? Number(reviewer_id) : null,
            },
            { transaction: t }
          );
          await createAuditEntry({
            recordId: sibling.id,
            talentId: req.talent.id,
            action: decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested',
            actorType: reviewer_role === 'admin' ? 'admin' : 'agent',
            actorId: reviewer_id ? Number(reviewer_id) : null,
            actorName: reviewer_name,
            previousSubmissionStatus: sibPrevSub,
            newSubmissionStatus: nextSubStatus,
            previousApprovalStatus: sibPrevAppr,
            newApprovalStatus: nextApprStatus,
            comment: `Synced from "${record.title}": ${commentText}`,
            transaction: t,
          });
        }
      }
    }

    let journeyResult = null;
    if (decision === 'approve' && (record.stage_id || record.journey_record_id)) {
      journeyResult = await checkAndAdvanceJourneyStage(req.talent, record.stage_id || record.journey_record_id, {
        actorId: reviewer_id ? Number(reviewer_id) : null,
        actorName: reviewer_name,
        transaction: t,
      });
    }

    await t.commit();
    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);

    const reviewTargetAgentId = full?.stage_id
      ? await resolveStageAgentId(full.stage_id, req.talent, { optionId: full.step?.option_id || null })
      : (full?.assigned_to || req.talent.agent_id);

    emitTalentWorkflowEvent({
      talentId: req.talent.id,
      agentId: reviewTargetAgentId,
      event: 'submission:reviewed',
      payload: { record: formatted, decision, journeyAdvance: journeyResult },
    });

    if (agentFileRecord) {
      emitTalentWorkflowEvent({
        talentId: req.talent.id,
        agentId: reviewTargetAgentId,
        event: 'talent:file:uploaded',
        payload: { record: formatRecord(req, agentFileRecord) },
      });
    }

    if (journeyResult?.advanced) {
      await req.talent.reload();
      emitTalentWorkflowEvent({
        talentId: req.talent.id,
        agentId: req.talent.agent_id || reviewTargetAgentId,
        event: 'talent:journey:updated',
        payload: journeyResult,
      });
    }

    res.json({
      record: formatted,
      agentFile: agentFileRecord ? formatRecord(req, agentFileRecord) : null,
      journeyAdvance: journeyResult,
    });
  } catch (err) {
    await t.rollback();
    console.error('POST /api/talents/:talentId/records/:recordId/review error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records/:recordId/shoot-update
router.post('/:recordId/shoot-update', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'option_id'] }],
      transaction: t,
    });
    if (!record) {
      await t.rollback();
      return res.status(404).json({ message: 'Record not found.' });
    }

    const {
      photographer = '',
      package_name = '',
      shoot_date = '',
      shoot_time = '',
      location = '',
      milestone = '',
      actor_id = null,
      actor_name = 'Agent',
    } = req.body || {};

    const now = new Date();
    const shootDetails = {
      ...(record.submission_data || {}),
      ...(photographer ? { photographer } : {}),
      ...(package_name ? { package_name } : {}),
      ...(shoot_date ? { shoot_date } : {}),
      ...(shoot_time ? { shoot_time } : {}),
      ...(location ? { location } : {}),
      ...(milestone ? { milestone } : {}),
    };

    const accessFields = [
      { id: 'sh-1', name: 'Photographer', type: 'text', value: shootDetails.photographer || '' },
      { id: 'sh-2', name: 'Package', type: 'text', value: shootDetails.package_name || '' },
      { id: 'sh-3', name: 'Shoot Date', type: 'text', value: shootDetails.shoot_date || '' },
      { id: 'sh-4', name: 'Shoot Time', type: 'text', value: shootDetails.shoot_time || '' },
      { id: 'sh-5', name: 'Location', type: 'text', value: shootDetails.location || '' },
    ];

    const isComplete = milestone === 'images_received' || milestone === 'photoshoot_complete' || Boolean(shoot_date && photographer);

    await record.update(
      {
        status: isComplete ? 'completed' : 'in_progress',
        submission_status: isComplete ? 'approved' : 'in_progress',
        approval_status: isComplete ? 'approved' : 'pending',
        completed_at: isComplete ? now : null,
        submission_data: shootDetails,
        metadata: {
          ...(record.metadata || {}),
          accessFields,
          keep_open_after_complete: true,
        },
        updated_by: actor_id ? Number(actor_id) : null,
      },
      { transaction: t }
    );

    await logTalentActivity(req.talent.id, {
      title: milestone
        ? `Shoot update (${milestone.replace(/_/g, ' ')}): ${record.title}`
        : `Shoot details confirmed for "${record.title}"`,
      description: [photographer, shoot_date, shoot_time, location].filter(Boolean).join(' · ') || null,
      activityType: 'shoot',
      tag: 'Testing',
      createdBy: actor_id ? Number(actor_id) : null,
      transaction: t,
    });

    let journeyResult = null;
    if (isComplete && record.journey_record_id) {
      journeyResult = await checkAndAdvanceJourneyStage(req.talent, record.journey_record_id, {
        actorId: actor_id ? Number(actor_id) : null,
        actorName: actor_name,
        transaction: t,
      });
    }

    await t.commit();
    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);

    const shootAgentId = full?.stage_id
      ? await resolveStageAgentId(full.stage_id, req.talent, { optionId: full.step?.option_id || null })
      : (full?.assigned_to || req.talent.agent_id);

    emitTalentWorkflowEvent({
      talentId: req.talent.id,
      agentId: shootAgentId,
      event: 'talent:action:updated',
      payload: { record: formatted, journeyAdvance: journeyResult },
    });

    res.json({ record: formatted, journeyAdvance: journeyResult });
  } catch (err) {
    await t.rollback();
    console.error('POST /api/talents/:talentId/records/:recordId/shoot-update error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents/:talentId/records/:recordId/provide-access
router.post('/:recordId/provide-access', async (req, res) => {
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: RECORD_INCLUDES,
    });
    if (!record) return res.status(404).json({ message: 'Record not found.' });

    const {
      access_fields = [],
      provided_by = null,
      provided_by_name = 'Agent',
      provided_by_role = 'agent',
    } = req.body || {};

    const cleanFields = Array.isArray(access_fields)
      ? access_fields.map((f, idx) => ({
          id: f.id || `f-${idx + 1}`,
          name: String(f.name || '').trim() || `Field ${idx + 1}`,
          type: f.type || 'text',
          value: f.value != null ? String(f.value) : '',
        }))
      : [];

    const now = new Date();
    await record.update({
      submission_data: {
        ...(record.submission_data && typeof record.submission_data === 'object' ? record.submission_data : {}),
        accessFields: cleanFields,
      },
      metadata: {
        ...(record.metadata || {}),
        accessFields: cleanFields,
        access_provided_at: now.toISOString(),
        access_provided_by: provided_by ? Number(provided_by) : null,
      },
      updated_by: provided_by ? Number(provided_by) : null,
    });

    await createAuditEntry({
      recordId: record.id,
      talentId: req.talent.id,
      action: 'updated',
      actorType: provided_by_role === 'admin' ? 'admin' : 'agent',
      actorId: provided_by ? Number(provided_by) : null,
      actorName: provided_by_name,
      previousSubmissionStatus: record.submission_status,
      newSubmissionStatus: record.submission_status,
      previousApprovalStatus: record.approval_status,
      newApprovalStatus: record.approval_status,
      comment: 'Session / access details provided by agent',
      submissionSnapshot: { accessFields: cleanFields },
    });

    const full = await TalentRecord.findByPk(record.id, { include: RECORD_INCLUDES });
    const formatted = formatRecord(req, full);
    const agentId = full?.stage_id
      ? await resolveStageAgentId(full.stage_id, req.talent, { optionId: full.step?.option_id || null })
      : (full?.assigned_to || req.talent.agent_id);

    emitTalentWorkflowEvent({
      talentId: req.talent.id,
      agentId,
      event: 'talent:action:updated',
      payload: {
        talent_id: req.talent.id,
        record: formatted,
        message: 'Session details updated by your agent.',
      },
    });

    return res.json({ success: true, record: formatted });
  } catch (err) {
    console.error('POST /api/talents/:talentId/records/:recordId/provide-access error:', err);
    return res.status(500).json({ message: err.message });
  }
});

// GET /api/talents/:talentId/records/:recordId
router.get('/:recordId', async (req, res) => {
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
      include: RECORD_INCLUDES,
    });
    if (!record) return res.status(404).json({ message: 'Record not found.' });
    res.json(formatRecord(req, record));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/talents/:talentId/records/:recordId/audit
router.get('/:recordId/audit', async (req, res) => {
  try {
    const audits = await TalentRecordAudit.findAll({
      where: { record_id: req.params.recordId, talent_id: req.talent.id },
      order: [['created_at', 'DESC'], ['id', 'DESC']],
    });
    res.json(audits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/talents/:talentId/records/:recordId/download
router.get('/:recordId/download', async (req, res) => {
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
    });
    if (!record || !record.file_path) {
      return res.status(404).json({ message: 'File not found.' });
    }
    if (/^https?:\/\//i.test(record.file_path)) {
      return res.redirect(record.file_path);
    }
    const fullPath = path.join(TALENT_STORAGE_BASE, String(req.talent.id), record.file_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'File missing on disk.' });
    }
    const fileName = record.file_name || record.file_path;
    if (req.query.inline === '1' || req.query.view === '1') {
      res.setHeader('Content-Disposition', `inline; filename="${String(fileName).replace(/"/g, '')}"`);
      if (record.file_type) res.setHeader('Content-Type', record.file_type);
      return res.sendFile(fullPath);
    }
    return res.download(fullPath, fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/talents/:talentId/records/:recordId
router.delete('/:recordId', async (req, res) => {
  try {
    const record = await TalentRecord.findOne({
      where: { id: req.params.recordId, talent_id: req.talent.id },
    });
    if (!record) return res.status(404).json({ message: 'Record not found.' });
    await record.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('DELETE /api/talents/:talentId/records/:recordId error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
