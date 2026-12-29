const router = require('express').Router();
const { Op } = require('sequelize');
const TalentRecord = require('../models/TalentRecord');
const Talent = require('../models/Talent');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const { encodeTalentRef } = require('../utils/idCrypto');
const {
  classifyRecord,
  computeDelegatedApprovalStepIds,
  computeRecordLock,
} = require('../utils/adminTaskService');
const { isApprovalAwaitingTalentSubmission } = require('../utils/talentRecordService');

const INCLUDES = [
  {
    model: Talent,
    as: 'talent',
    attributes: ['id', 'first_name', 'last_name', 'email', 'type', 'division', 'location', 'agent_id', 'workflow_id'],
    include: [
      { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
      { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
    ],
  },
  { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name'] },
  {
    model: Stage,
    as: 'stage',
    attributes: ['id', 'name', 'agent_id'],
    include: [{ model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] }],
  },
  { model: Step, as: 'step', attributes: ['id', 'title', 'type', 'actor', 'option_id', 'group_name', 'sort_order', 'settings'] },
];

// GET /api/workflow-approvals
router.get('/', async (req, res) => {
  try {
    const {
      agent_id,
      talent_id,
      workflow_id,
      stage_id,
      submission_status,
      approval_status,
      date_from,
      date_to,
      search,
      page = 1,
      limit = 50,
    } = req.query;

    // Scope by stage-wise agent, record assigned_to, or talent.agent_id when agent_id is provided
    let agentStageIds = [];
    let legacyTalentIds = [];
    let totalAssignedTalents = 0;

    if (agent_id) {
      const aid = Number(agent_id);
      const [agentStages, agentTalents] = await Promise.all([
        Stage.findAll({ where: { agent_id: aid }, attributes: ['id', 'parent_id'] }),
        Talent.findAll({ where: { agent_id: aid }, attributes: ['id'] }),
      ]);
      agentStageIds = [...new Set(agentStages.map((s) => Number(s.parent_id || s.id)))];
      legacyTalentIds = agentTalents.map((t) => t.id);
    } else {
      const allTalents = await Talent.findAll({ attributes: ['id'] });
      totalAssignedTalents = allTalents.length;
    }

    const agentOrConditions = [];
    if (agent_id) {
      const aid = Number(agent_id);
      agentOrConditions.push({ assigned_to: aid });
      if (agentStageIds.length > 0) {
        agentOrConditions.push({ stage_id: { [Op.in]: agentStageIds } });
      }
      if (legacyTalentIds.length > 0) {
        agentOrConditions.push({ talent_id: { [Op.in]: legacyTalentIds } });
      }
    }

    const baseWhere = {
      record_type: { [Op.in]: ['workflow_action', 'task'] },
      submission_status: { [Op.ne]: 'cancelled' },
      approval_status: { [Op.ne]: 'not_required' },
      ...(agent_id ? { [Op.or]: agentOrConditions } : {}),
    };

    const isAdminOwnedRecord = (r) => {
      const sType = r.step?.type || r.metadata?.step_type || null;
      const actor = r.metadata?.actor || r.step?.actor || 'talent';
      return actor === 'agent'
        || ['agent_approval', 'mark_attendance', 'assign_agent'].includes(sType)
        || Boolean(r.metadata?.admin_action_completed_at);
    };
    // An agent_approval step that follows a talent submission is spawned when the
    // stage starts, but only becomes relevant once that submission is submitted.
    const TALENT_SUBMISSION_TYPES = new Set(['sign_document', 'upload_files', 'complete_quiz', 'talent_confirmation']);
    const REVIEWABLE_SUBMISSION_STATUSES = new Set([
      'submitted',
      'pending_approval',
      'resubmitted',
      'approved',
      'rejected',
      'changes_requested',
    ]);

    // Stats across the agent's (or agency's) scope
    const allScopedRaw = await TalentRecord.findAll({
      where: baseWhere,
      attributes: ['id', 'talent_id', 'stage_id', 'step_id', 'submission_status', 'approval_status', 'due_date', 'metadata', 'created_at', 'updated_at', 'status', 'rejection_reason', 'reviewer_notes'],
      include: [
        { model: Step, as: 'step', attributes: ['id', 'type', 'actor', 'option_id', 'group_name', 'settings', 'stage_id', 'sort_order', 'title'] },
        { model: Stage, as: 'stage', attributes: ['id', 'name', 'agent_id'] },
      ],
    });
    const allScopedInitial = allScopedRaw.filter((r) => (
      REVIEWABLE_SUBMISSION_STATUSES.has(r.submission_status)
      || isAdminOwnedRecord(r)
      || classifyRecord(r, r.step || null).admin_action_required
    ));

    // Hide duplicate talent-submission records in a stage/group when their approval
    // is delegated to the immediately following agent_approval step (or linked via source_record_id).
    const stageScopeIds = new Set();
    for (const r of allScopedInitial) {
      if (r.stage_id) stageScopeIds.add(Number(r.stage_id));
      if (r.step?.option_id) stageScopeIds.add(Number(r.step.option_id));
      if (r.metadata?.option_id) stageScopeIds.add(Number(r.metadata.option_id));
    }
    let delegatedStepIds = new Set();
    let scopedSteps = [];
    if (stageScopeIds.size > 0) {
      scopedSteps = await Step.findAll({
        where: {
          [Op.or]: [
            { stage_id: [...stageScopeIds] },
            { option_id: [...stageScopeIds] },
          ],
        },
        attributes: ['id', 'stage_id', 'option_id', 'group_name', 'type', 'sort_order', 'title'],
      });
      delegatedStepIds = computeDelegatedApprovalStepIds(scopedSteps);
    }

    const previousStepByStepId = new Map();
    const stepsByGroup = new Map();
    for (const s of scopedSteps) {
      const scope = s.option_id ? `opt:${s.option_id}` : `stage:${s.stage_id}`;
      const key = `${scope}|grp:${s.group_name ?? ''}`;
      if (!stepsByGroup.has(key)) stepsByGroup.set(key, []);
      stepsByGroup.get(key).push(s);
    }
    for (const list of stepsByGroup.values()) {
      const ordered = [...list].sort(
        (a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id)
      );
      for (let i = 1; i < ordered.length; i += 1) {
        previousStepByStepId.set(Number(ordered[i].id), ordered[i - 1]);
      }
    }

    // Only hide an unactivated agent_approval step when it is delegated from a
    // preceding talent submission step. Standalone agent_approval steps (e.g. after
    // an assign_agent step) stay visible as agent actions.
    // Talent-scoped: the submission looked up is always the SAME talent's record,
    // so a linked parent/child profile's submission can never unlock this approval.
    const waitingRecordIds = new Set();
    for (const r of allScopedInitial) {
      const sType = r.step?.type || r.metadata?.step_type || null;
      if (sType !== 'agent_approval' && sType !== 'mark_attendance') continue;
      if (r.metadata?.source_record_id || r.metadata?.auto_completed_from_record_id) continue;
      if (['approved', 'rejected'].includes(r.approval_status) || r.status === 'completed') continue;
      const prevStep = previousStepByStepId.get(Number(r.step_id));
      if (!prevStep || !TALENT_SUBMISSION_TYPES.has(prevStep.type)) continue;
      const awaiting = await isApprovalAwaitingTalentSubmission(r, { prevStep });
      if (awaiting) waitingRecordIds.add(Number(r.id));
    }
    const allScoped = allScopedInitial.filter((r) => !waitingRecordIds.has(Number(r.id)));

    const hiddenSourceIds = new Set();
    const delegatedSourceIds = new Set();
    for (const r of allScoped) {
      const sType = r.step?.type || r.metadata?.step_type || null;
      const srcId = r.metadata?.source_record_id || r.metadata?.auto_completed_from_record_id;
      if (sType === 'agent_approval' && srcId) {
        hiddenSourceIds.add(Number(srcId));
        delegatedSourceIds.add(Number(srcId));
      } else if (srcId) {
        hiddenSourceIds.add(Number(srcId));
      }
      if (
        TALENT_SUBMISSION_TYPES.has(sType)
        && r.step_id
        && delegatedStepIds.has(Number(r.step_id))
      ) {
        hiddenSourceIds.add(Number(r.id));
        if (['submitted', 'pending_approval', 'resubmitted'].includes(r.submission_status)) {
          delegatedSourceIds.add(Number(r.id));
        }
      }
    }

    const dedupedScoped = hiddenSourceIds.size > 0
      ? allScoped.filter((r) => !hiddenSourceIds.has(Number(r.id)))
      : allScoped;

    // Compute lock state (previous incomplete steps in the same group/option)
    const lockTalentIds = [...new Set(dedupedScoped.map((r) => Number(r.talent_id)).filter(Boolean))];
    const lockRecordByTalentStep = new Map();
    if (lockTalentIds.length > 0) {
      const lockRecords = await TalentRecord.findAll({
        where: {
          talent_id: lockTalentIds,
          record_type: { [Op.in]: ['workflow_action', 'task'] },
          submission_status: { [Op.ne]: 'cancelled' },
        },
        attributes: ['id', 'talent_id', 'step_id', 'record_type', 'status', 'submission_status', 'approval_status', 'metadata'],
      });
      for (const r of lockRecords) {
        if (!r.talent_id || !r.step_id) continue;
        const key = `${r.talent_id}:${r.step_id}`;
        if (!lockRecordByTalentStep.has(key) || r.record_type === 'workflow_action') {
          lockRecordByTalentStep.set(key, r);
        }
      }
    }
    const lockById = new Map();
    for (const r of dedupedScoped) {
      const cls = classifyRecord(r, r.step || null);
      if (cls.admin_action_required && r.step) {
        lockById.set(
          Number(r.id),
          computeRecordLock(r, scopedSteps, lockRecordByTalentStep, delegatedSourceIds)
        );
      }
    }

    if (agent_id) {
      const talentSet = new Set([
        ...legacyTalentIds.map(Number),
        ...dedupedScoped.map((r) => Number(r.talent_id)),
      ]);
      totalAssignedTalents = talentSet.size;
    }

    const now = new Date();
    const stats = {
      totalAssignedTalents,
      pendingApprovals: 0,
      approvedSubmissions: 0,
      rejectedSubmissions: 0,
      changesRequested: 0,
      overdueSubmissions: 0,
    };

    for (const r of dedupedScoped) {
      const cls = classifyRecord(r, r.step || null);
      const lock = lockById.get(Number(r.id)) || { locked: false };
      if (cls.admin_action_required && !lock.locked) {
        stats.pendingApprovals += 1;
      } else if (!cls.admin_action_required && r.submission_status === 'approved') {
        stats.approvedSubmissions += 1;
      } else if (!cls.admin_action_required && r.submission_status === 'rejected') {
        stats.rejectedSubmissions += 1;
      } else if (!cls.admin_action_required && r.submission_status === 'changes_requested') {
        stats.changesRequested += 1;
      }

      if (
        r.due_date &&
        new Date(r.due_date) < now &&
        !['approved', 'cancelled', 'completed'].includes(r.submission_status)
      ) {
        stats.overdueSubmissions += 1;
      }
    }

    // Filtered query
    const where = { ...baseWhere };
    if (hiddenSourceIds.size > 0) {
      where.id = { [Op.notIn]: [...hiddenSourceIds] };
    }
    if (talent_id) where.talent_id = Number(talent_id);
    if (workflow_id) where.workflow_id = Number(workflow_id);
    if (stage_id) where.stage_id = Number(stage_id);
    if (submission_status && submission_status !== 'all') {
      if (submission_status === 'pending_review') {
        where.submission_status = { [Op.in]: ['assigned', 'in_progress', 'submitted', 'pending_approval', 'resubmitted'] };
        where.approval_status = 'pending';
      } else if (submission_status === 'agent_action') {
        where.approval_status = 'pending';
        where.submission_status = { [Op.in]: ['assigned', 'in_progress', 'submitted', 'pending_approval', 'resubmitted'] };
      } else if (submission_status === 'waiting') {
        where.submission_status = { [Op.in]: ['assigned', 'in_progress'] };
        where.approval_status = 'pending';
      } else {
        where.submission_status = submission_status;
      }
    }
    if (approval_status && approval_status !== 'all') {
      where.approval_status = approval_status;
    }
    if (date_from || date_to) {
      where.created_at = {};
      if (date_from) where.created_at[Op.gte] = new Date(date_from);
      if (date_to) {
        const end = new Date(date_to);
        end.setHours(23, 59, 59, 999);
        where.created_at[Op.lte] = end;
      }
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { title: { [Op.like]: q } },
        { description: { [Op.like]: q } },
      ];
    }

    // Filter to records the admin portal can act on (talent submissions + all agent actions)
    const allMatching = await TalentRecord.findAll({
      where,
      attributes: ['id', 'submission_status', 'approval_status', 'status', 'step_id', 'metadata'],
      include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'actor', 'option_id', 'group_name', 'settings'] }],
    });
    const visibleMatching = allMatching.filter((r) => (
      !waitingRecordIds.has(Number(r.id))
      && (
        ['submitted', 'pending_approval', 'resubmitted', 'approved', 'rejected', 'changes_requested'].includes(r.submission_status)
        || isAdminOwnedRecord(r)
        || classifyRecord(r, r.step || null).admin_action_required
      )
    ));
    const visibleIds = visibleMatching.map((r) => r.id);

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const offset = (pageNum - 1) * limitNum;

    const matchedRows = visibleIds.length
      ? await TalentRecord.findAll({
          where: { id: visibleIds },
          include: INCLUDES,
          order: [
            ['submitted_at', 'DESC'],
            ['updated_at', 'DESC'],
            ['id', 'DESC'],
          ],
        })
      : [];
    const rows = matchedRows.slice(offset, offset + limitNum);
    const count = matchedRows.length;

    const sourceIds = [
      ...new Set(
        rows
          .map((r) => r.metadata?.source_record_id || r.metadata?.auto_completed_from_record_id)
          .filter(Boolean)
          .map(Number)
      ),
    ];
    const stagePairs = rows
      .filter((r) => {
        const sType = r.step?.type || r.metadata?.step_type || null;
        return (sType === 'agent_approval' || sType === 'mark_attendance') && r.talent_id && r.stage_id;
      })
      .map((r) => ({ talent_id: r.talent_id, stage_id: r.stage_id }));

    const sourceWhereOr = [];
    if (sourceIds.length > 0) sourceWhereOr.push({ id: sourceIds });
    for (const pair of stagePairs) {
      sourceWhereOr.push({
        talent_id: pair.talent_id,
        stage_id: pair.stage_id,
        record_type: 'workflow_action',
      });
    }

    const sourceRecords = sourceWhereOr.length > 0
      ? await TalentRecord.findAll({
          where: { [Op.or]: sourceWhereOr },
          include: [{ model: Step, as: 'step', attributes: ['id', 'type'] }],
        })
      : [];

    const formatSource = (sr) => {
      const sJson = sr.toJSON();
      let sFileUrl = null;
      if (sJson.file_path) {
        sFileUrl = /^https?:\/\//i.test(sJson.file_path)
          ? sJson.file_path
          : `${req.protocol}://${req.get('host')}/storage/app/public/talents/${sJson.talent_id}/${sJson.file_path}`;
      }
      return { ...sJson, file_url: sFileUrl };
    };

    const sourceMap = new Map();
    const sourceByStageKey = new Map();
    for (const sr of sourceRecords) {
      const formatted = formatSource(sr);
      sourceMap.set(Number(formatted.id), formatted);
      const sType = formatted.step?.type || formatted.metadata?.step_type || null;
      if (formatted.talent_id && formatted.stage_id && TALENT_SUBMISSION_TYPES.has(sType)) {
        const key = `${formatted.talent_id}:${formatted.stage_id}`;
        if (!sourceByStageKey.has(key) || formatted.file_name) {
          sourceByStageKey.set(key, formatted);
        }
      }
    }

    const submissions = rows.map((row) => {
      const json = row.toJSON();
      let fileUrl = null;
      if (json.file_path) {
        fileUrl = /^https?:\/\//i.test(json.file_path)
          ? json.file_path
          : `${req.protocol}://${req.get('host')}/storage/app/public/talents/${json.talent_id}/${json.file_path}`;
      }
      const srcId = json.metadata?.source_record_id || json.metadata?.auto_completed_from_record_id;
      const stageKey = json.talent_id && json.stage_id ? `${json.talent_id}:${json.stage_id}` : null;
      const sourceRecord =
        (srcId ? sourceMap.get(Number(srcId)) : null) ||
        (stageKey ? sourceByStageKey.get(stageKey) : null) ||
        null;
      const stepActor = json.metadata?.actor || json.step?.actor || 'talent';
      const stepType = json.step?.type || json.metadata?.step_type || null;
      const isAdminStep = stepActor === 'agent' || ['agent_approval', 'mark_attendance', 'assign_agent'].includes(stepType);
      const cls = classifyRecord(row, row.step || null);
      const needsApproval = stepType !== 'view_content'
        && stepType !== 'provide_access'
        && stepType !== 'view_resources'
        && stepType !== 'calendly'
        && stepType !== 'vimeo'
        && json.approval_status !== 'not_required';

      // An agent_approval step is only actionable once the talent submission it
      // reviews exists (activated or already submitted).
      const sourceStatus = sourceRecord?.submission_status || null;
      const hasLinkedSubmission = Boolean(
        srcId
        || (sourceRecord && ['submitted', 'pending_approval', 'resubmitted', 'approved'].includes(sourceStatus))
      );
      const awaitingTalentSubmission = Boolean(
        stepType === 'agent_approval'
        && json.approval_status !== 'approved'
        && json.status !== 'completed'
        && !hasLinkedSubmission
      );

      const adminActionable = Boolean(
        !awaitingTalentSubmission
        && (
          cls.admin_action_required
          || (isAdminStep && json.approval_status === 'pending' && json.status !== 'completed')
          || (!isAdminStep && needsApproval && ['submitted', 'pending_approval', 'resubmitted'].includes(json.submission_status))
        )
      );
      const adminActionType = cls.admin_action_type
        || (adminActionable ? (isAdminStep ? 'complete_agent_step' : 'review_approval') : null);
      const adminActionLabel = cls.admin_action_label
        || (adminActionable ? (adminActionType === 'review_approval' ? 'Review & Approve' : 'Open') : null);
      const lock = lockById.get(Number(json.id)) || { locked: false, blocked_by_step: null };
      const actionableNow = Boolean(adminActionable && !lock.locked);

      return {
        ...json,
        step_type: stepType,
        step_actor: stepActor,
        is_admin_step: isAdminStep,
        admin_action_type: adminActionType,
        admin_action_label: adminActionLabel,
        admin_action_required: actionableNow,
        admin_action_pending: Boolean(cls.admin_action_required && !cls.completed),
        locked: Boolean(lock.locked),
        blocked_by_step: lock.blocked_by_step,
        waiting_on: cls.waiting_on,
        responsibility: cls.responsibility,
        waiting_for_talent_submission: awaitingTalentSubmission || Boolean(isAdminStep && !actionableNow && !lock.locked && json.approval_status !== 'approved' && json.status !== 'completed'),
        admin_actionable: actionableNow,
        talent: json.talent ? { ...json.talent, workflow_ref: encodeTalentRef(json.talent.id) } : json.talent,
        file_url: fileUrl,
        source_record: sourceRecord,
      };
    });

    res.json({
      submissions,
      stats,
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(count / limitNum)),
      },
    });
  } catch (err) {
    console.error('GET /api/workflow-approvals error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
