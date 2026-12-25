const { Op } = require('sequelize');
const TalentRecord = require('../models/TalentRecord');
const TalentRecordAudit = require('../models/TalentRecordAudit');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const { sendTemplatedEmail } = require('./mailer');

const ALLOWED_RECORD_TYPES = ['task', 'journey', 'file', 'activity', 'workflow_action'];

const SUBMISSION_STATUSES = [
  'assigned',
  'in_progress',
  'submitted',
  'pending_approval',
  'approved',
  'rejected',
  'changes_requested',
  'resubmitted',
  'cancelled',
];

const APPROVAL_STATUSES = [
  'not_required',
  'pending',
  'approved',
  'rejected',
  'changes_requested',
];

const NO_APPROVAL_STEP_TYPES = new Set([
  'view_content',
  'provide_access',
  'view_resources',
  'calendly',
  'vimeo',
]);

/**
 * Return the immediate next sibling step in the same option/stage + group.
 */
async function findImmediateNextStep(step, { transaction = null } = {}) {
  if (!step) return null;
  const scopeWhere = step.option_id
    ? { option_id: step.option_id }
    : { stage_id: step.stage_id, option_id: null };
  const groupSteps = await Step.findAll({
    where: { ...scopeWhere, group_name: step.group_name ?? null },
    attributes: ['id', 'type', 'sort_order'],
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });
  const idx = groupSteps.findIndex((s) => Number(s.id) === Number(step.id));
  return idx >= 0 ? (groupSteps[idx + 1] || null) : null;
}

/**
 * The previous sibling step in the same option/stage + group.
 */
async function findImmediatePreviousStep(step, { transaction = null } = {}) {
  if (!step) return null;
  const scopeWhere = step.option_id
    ? { option_id: step.option_id }
    : { stage_id: step.stage_id, option_id: null };
  const groupSteps = await Step.findAll({
    where: { ...scopeWhere, group_name: step.group_name ?? null },
    attributes: ['id', 'type', 'sort_order'],
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });
  const idx = groupSteps.findIndex((s) => Number(s.id) === Number(step.id));
  return idx > 0 ? groupSteps[idx - 1] : null;
}

const TALENT_SUBMISSION_STEP_TYPES = ['sign_document', 'upload_files', 'complete_quiz', 'talent_confirmation'];
const TERMINAL_TALENT_SUBMISSION_STATUSES = ['submitted', 'pending_approval', 'resubmitted', 'approved'];

/**
 * Single source of truth for a record's workflow-level status, used by the
 * talent workflow tree, the workflow:list socket records array, the admin task
 * list and the workflow approvals API so every surface reports the same state.
 *
 * Returns one of:
 *   locked | rejected | changes_requested | waiting_for_admin | waiting_for_talent |
 *   pending_approval | completed | in_progress | assigned
 */
function deriveRecordWorkflowState(record, {
  isLocked = false,
  waitingForAdmin = false,
  waitingForTalentSubmission = false,
} = {}) {
  if (!record) return 'not_created';
  const sub = record.submission_status || 'assigned';
  const appr = record.approval_status || 'pending';
  const status = record.status || 'pending';

  if (isLocked) return 'locked';
  if (waitingForAdmin) return 'waiting_for_admin';
  if (waitingForTalentSubmission) return 'waiting_for_talent';
  if (appr === 'changes_requested' || sub === 'changes_requested') return 'changes_requested';
  if (appr === 'rejected' || sub === 'rejected') return 'rejected';
  if (appr === 'approved' || appr === 'not_required' || status === 'completed' || status === 'approved') {
    return 'completed';
  }
  const stepType = record.metadata?.step_type || record.step_type || null;
  const actor = record.metadata?.actor || record.actor || null;
  const isAgentStep = actor === 'agent' || stepType === 'agent_approval' || stepType === 'mark_attendance';
  if (isAgentStep && appr === 'pending') {
    // Agent-owned approval/attendance step that is open and its talent submission
    // is already in: waiting on the agent decision.
    return 'pending_approval';
  }
  if (['submitted', 'pending_approval', 'resubmitted'].includes(sub)) {
    return 'pending_approval';
  }
  if (status === 'in_progress' || sub === 'in_progress') return 'in_progress';
  return 'assigned';
}

/**
 * Find the talent submission record that an agent_approval / mark_attendance record
 * is waiting on: the record linked through source_record_id, or the record of the
 * immediately preceding sibling step for the SAME talent.
 * Scoped by talent_id so a linked parent/child profile can never leak into it.
 */
async function findLinkedSubmissionRecord(approvalRecord, { prevStep = null, transaction = null } = {}) {
  if (!approvalRecord) return null;
  const srcId = approvalRecord.metadata?.source_record_id
    || approvalRecord.metadata?.auto_completed_from_record_id;
  if (srcId) {
    const linked = await TalentRecord.findOne({
      where: { id: Number(srcId), talent_id: approvalRecord.talent_id },
      transaction,
    });
    if (linked) return linked;
  }
  if (!approvalRecord.step_id) return null;
  let previous = prevStep;
  if (!previous) {
    const stepRow = await Step.findByPk(approvalRecord.step_id, {
      attributes: ['id', 'stage_id', 'option_id', 'group_name', 'sort_order', 'type'],
      transaction,
    });
    previous = await findImmediatePreviousStep(stepRow, { transaction });
  }
  if (!previous) return null;
  return TalentRecord.findOne({
    where: {
      talent_id: approvalRecord.talent_id,
      step_id: previous.id,
      record_type: 'workflow_action',
    },
    order: [['id', 'DESC']],
    transaction,
  });
}

/**
 * True when an approval-type record is still waiting for the talent submission
 * it is supposed to review (not submitted yet / rejected & not resubmitted).
 * Standalone agent steps (previous sibling is not a talent submission) return false.
 */
async function isApprovalAwaitingTalentSubmission(approvalRecord, { prevStep = undefined, transaction = null } = {}) {
  const stepType = approvalRecord?.metadata?.step_type || null;
  if (!['agent_approval', 'mark_attendance'].includes(stepType)) return false;
  const completed = approvalRecord?.approval_status === 'approved'
    || approvalRecord?.status === 'completed'
    || approvalRecord?.status === 'approved';
  if (completed) return false;
  if (approvalRecord?.metadata?.source_record_id || approvalRecord?.metadata?.auto_completed_from_record_id) {
    return false;
  }
  let previous = prevStep;
  if (previous === undefined) {
    if (!approvalRecord.step_id) return false;
    const stepRow = await Step.findByPk(approvalRecord.step_id, {
      attributes: ['id', 'stage_id', 'option_id', 'group_name', 'sort_order', 'type'],
      transaction,
    });
    previous = await findImmediatePreviousStep(stepRow, { transaction });
  }
  if (!previous || !TALENT_SUBMISSION_STEP_TYPES.includes(previous.type)) {
    return false;
  }
  const source = await findLinkedSubmissionRecord(approvalRecord, { prevStep: previous, transaction });
  if (!source) return true;
  return !TERMINAL_TALENT_SUBMISSION_STATUSES.includes(source.submission_status);
}

async function stepRequiresApproval(record) {
  const stepType = record?.metadata?.step_type || null;
  let stepSettings = record?.metadata?.settings || {};
  let resolvedType = stepType;
  let sourceStep = null;

  if (record?.step_id) {
    const step = await Step.findByPk(record.step_id, {
      attributes: ['id', 'type', 'settings', 'stage_id', 'option_id', 'group_name', 'sort_order'],
    });
    if (step) {
      sourceStep = step;
      if (step.settings) stepSettings = { ...stepSettings, ...step.settings };
      if (!resolvedType && step.type) resolvedType = step.type;
    }
  }

  // When the workflow has a dedicated agent_approval step immediately after this
  // talent step, the approval is handled there. Do not require approval twice.
  if (sourceStep && resolvedType !== 'agent_approval') {
    const nextStep = await findImmediateNextStep(sourceStep);
    if (nextStep && nextStep.type === 'agent_approval') {
      return false;
    }
  }

  if (typeof stepSettings.needsAgentApproval === 'boolean') {
    return stepSettings.needsAgentApproval;
  }
  if (typeof stepSettings.requireAgentApproval === 'boolean') {
    return stepSettings.requireAgentApproval;
  }
  if (resolvedType && NO_APPROVAL_STEP_TYPES.has(resolvedType)) {
    return false;
  }
  return true;
}

const AUTO_COMPLETE_ON_SUBMIT_TYPES = new Set([
  'calendly',
  'view_content',
  'provide_access',
  'view_resources',
  'vimeo',
]);

/**
 * Determine whether a step record is complete enough to unlock subsequent steps in its group.
 */
function isStepRecordComplete(rec, stepTypeOverride = null) {
  if (!rec) return false;
  const type = stepTypeOverride || rec.step_type || rec.metadata?.step_type || rec.step?.type || null;
  if (rec.approval_status === 'approved' || rec.status === 'completed') return true;
  if (AUTO_COMPLETE_ON_SUBMIT_TYPES.has(type)) {
    return rec.submission_status === 'submitted' || rec.submission_status === 'approved';
  }
  return false;
}

/**
 * Verify that all earlier steps in the same option + group_name are complete before allowing
 * submission on the given record.
 */
async function checkStepUnlockedInGroup(record, { transaction = null } = {}) {
  if (!record?.step_id) return { unlocked: true, blockingStep: null };
  const sourceStep = await Step.findByPk(record.step_id, {
    attributes: ['id', 'stage_id', 'option_id', 'group_name', 'sort_order'],
    transaction,
  });
  if (!sourceStep) return { unlocked: true, blockingStep: null };

  const stepScopeWhere = sourceStep.option_id
    ? { option_id: sourceStep.option_id }
    : { stage_id: sourceStep.stage_id, option_id: null };

  const groupSteps = await Step.findAll({
    where: {
      ...stepScopeWhere,
      group_name: sourceStep.group_name ?? null,
    },
    attributes: ['id', 'title', 'type', 'sort_order', 'group_name', 'option_id'],
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });

  const earlierSteps = [];
  for (const s of groupSteps) {
    if (Number(s.id) === Number(sourceStep.id)) break;
    earlierSteps.push(s);
  }
  if (earlierSteps.length === 0) return { unlocked: true, blockingStep: null };

  const earlierRecords = await TalentRecord.findAll({
    where: {
      talent_id: record.talent_id,
      step_id: earlierSteps.map((s) => s.id),
      record_type: 'workflow_action',
    },
    transaction,
  });
  const recordsByStepId = new Map(earlierRecords.map((r) => [Number(r.step_id), r]));

  for (const earlier of earlierSteps) {
    const earlierRec = recordsByStepId.get(Number(earlier.id));
    if (!isStepRecordComplete(earlierRec, earlier.type)) {
      return { unlocked: false, blockingStep: earlier };
    }
  }
  return { unlocked: true, blockingStep: null };
}

/**
 * When a talent submits a step, activate the immediate next sibling step in the same
 * option + group_name if it matches targetTypes (never jumping ahead over intermediate steps).
 */
async function activateSiblingAgentApproval(
  record,
  {
    isResubmission = false,
    actorId = null,
    submissionData = null,
    now = new Date(),
    transaction = null,
    targetTypes = ['agent_approval', 'mark_attendance'],
  } = {}
) {
  const recType = record?.metadata?.step_type || null;
  if (!record?.stage_id || recType === 'agent_approval' || recType === 'mark_attendance') {
    return [];
  }

  const sourceStep = record.step_id
    ? await Step.findByPk(record.step_id, {
        attributes: ['id', 'stage_id', 'group_name', 'option_id', 'sort_order'],
        transaction,
      })
    : null;
  const sourceGroupName = sourceStep?.group_name ?? record?.metadata?.group_name ?? null;
  const sourceOptionId = sourceStep?.option_id ?? record?.metadata?.option_id ?? null;
  const sourceSortOrder = sourceStep?.sort_order ?? null;

  const siblings = await TalentRecord.findAll({
    where: {
      talent_id: record.talent_id,
      stage_id: record.stage_id,
      record_type: 'workflow_action',
      id: { [Op.ne]: record.id },
    },
    include: [{ model: Step, as: 'step', attributes: ['id', 'type', 'group_name', 'option_id', 'sort_order'] }],
    transaction,
  });

  const sameGroupSiblings = siblings
    .filter((sibling) => {
      const sibGroupName = sibling?.step?.group_name ?? sibling?.metadata?.group_name ?? null;
      const sibOptionId = sibling?.step?.option_id ?? sibling?.metadata?.option_id ?? null;
      if (sourceOptionId && sibOptionId && Number(sourceOptionId) !== Number(sibOptionId)) return false;
      if (sourceGroupName && sibGroupName && sourceGroupName !== sibGroupName) return false;
      if (!sourceGroupName && sibGroupName) return false;
      if (sourceGroupName && !sibGroupName) return false;
      return true;
    })
    .sort((a, b) => {
      const sa = a?.step?.sort_order ?? 0;
      const sb = b?.step?.sort_order ?? 0;
      if (sa !== sb) return sa - sb;
      return (a.step_id || a.id) - (b.step_id || b.id);
    });

  // Find only the immediate next step in this group after the source step
  let immediateNext = null;
  if (sourceSortOrder !== null && sourceSortOrder !== undefined) {
    immediateNext = sameGroupSiblings.find((sib) => {
      const sibSort = sib?.step?.sort_order ?? 0;
      return sibSort > sourceSortOrder || (sibSort === sourceSortOrder && Number(sib.step_id) > Number(record.step_id));
    }) || null;
  } else {
    immediateNext = sameGroupSiblings[0] || null;
  }

  if (!immediateNext) return [];

  const nextType = immediateNext?.metadata?.step_type || immediateNext?.step?.type || null;
  if (!targetTypes.includes(nextType)) return [];
  if (immediateNext.approval_status === 'approved' || immediateNext.status === 'completed') return [];

  await immediateNext.update(
    {
      status: 'pending',
      submission_status: isResubmission ? 'resubmitted' : 'pending_approval',
      approval_status: 'pending',
      rejection_reason: null,
      reviewer_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      submitted_at: now,
      submitted_by: actorId,
      metadata: {
        ...(immediateNext.metadata || {}),
        source_record_id: record.id,
        source_title: record.title,
        talent_outcome: submissionData || null,
      },
    },
    { transaction }
  );
  return [immediateNext];
}

async function createAuditEntry({
  recordId,
  talentId,
  action,
  actorType = 'system',
  actorId = null,
  actorName = null,
  previousSubmissionStatus = null,
  newSubmissionStatus = null,
  previousApprovalStatus = null,
  newApprovalStatus = null,
  comment = null,
  submissionSnapshot = null,
  transaction = null,
}) {
  return TalentRecordAudit.create(
    {
      record_id: recordId,
      talent_id: talentId,
      action,
      actor_type: actorType,
      actor_id: actorId,
      actor_name: actorName,
      previous_submission_status: previousSubmissionStatus,
      new_submission_status: newSubmissionStatus,
      previous_approval_status: previousApprovalStatus,
      new_approval_status: newApprovalStatus,
      comment,
      submission_snapshot: submissionSnapshot,
    },
    { transaction }
  );
}

/**
 * Resolve the assigned agent ID for a stage (checking selected child option first, then parent stage).
 */
async function resolveStageAgentId(stageOrId, talent = null, { optionId = null, transaction = null } = {}) {
  if (optionId) {
    const opt = await Stage.findByPk(Number(optionId), { attributes: ['id', 'agent_id'], transaction });
    if (opt?.agent_id) return Number(opt.agent_id);
  }

  let stage = null;
  if (stageOrId && typeof stageOrId === 'object' && stageOrId.id) {
    stage = stageOrId;
  } else if (stageOrId) {
    stage = await Stage.findByPk(Number(stageOrId), { attributes: ['id', 'agent_id'], transaction });
  }
  if (!stage) return talent?.agent_id ? Number(talent.agent_id) : null;

  // Check if talent has an assigned option with its own agent_id
  const assignedOptions = talent?.assigned_options || {};
  const rawOpt = assignedOptions[String(stage.id)] ?? (stage.name ? assignedOptions[stage.name] : undefined);
  const optList = Array.isArray(rawOpt) ? rawOpt.map(String).filter(Boolean) : (rawOpt ? [String(rawOpt)] : []);
  if (optList.length > 0) {
    const childOpts = await Stage.findAll({
      where: { parent_id: stage.id },
      attributes: ['id', 'name', 'agent_id'],
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
      transaction,
    });
    const matchedOpt = childOpts.find(
      (o) =>
        o.agent_id &&
        (optList.includes(String(o.id)) || optList.some((v) => v.toLowerCase() === String(o.name).toLowerCase()))
    );
    if (matchedOpt?.agent_id) return Number(matchedOpt.agent_id);
  }

  if (stage.agent_id) return Number(stage.agent_id);
  return talent?.agent_id ? Number(talent.agent_id) : null;
}

/**
 * Return ordered parent stages (with phase) for a workflow.
 */
async function getOrderedWorkflowStages(workflowId, { transaction = null } = {}) {
  if (!workflowId) return [];
  const phases = await Phase.findAll({
    where: { workflow_id: workflowId },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });
  const phaseIds = phases.map((p) => p.id);
  if (!phaseIds.length) return [];

  const stages = await Stage.findAll({
    where: { phase_id: phaseIds, parent_id: null },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });
  const stagesByPhase = new Map();
  stages.forEach((s) => {
    if (!stagesByPhase.has(s.phase_id)) stagesByPhase.set(s.phase_id, []);
    stagesByPhase.get(s.phase_id).push(s);
  });

  const ordered = [];
  for (const phase of phases) {
    const pStages = stagesByPhase.get(phase.id) || [];
    for (const stage of pStages) {
      ordered.push({ stage, phase });
    }
  }
  return ordered;
}

/**
 * Spawn workflow_action records in tbl_talent_records from tbl_steps for a given stage.
 */
async function spawnStageWorkflowActions(talent, stageOrObj, { phaseName = null, createdBy = null, transaction = null } = {}) {
  const stageId = typeof stageOrObj === 'number'
    ? stageOrObj
    : (stageOrObj?.stage_id || stageOrObj?.id || stageOrObj?.metadata?.stage_id);
  if (!stageId) return [];

  const existingRecords = await TalentRecord.findAll({
    where: {
      talent_id: talent.id,
      stage_id: stageId,
      record_type: 'workflow_action',
    },
    attributes: ['id', 'step_id'],
    transaction,
  });
  const existingStepIds = new Set(existingRecords.map((r) => Number(r.step_id)).filter(Boolean));

  const stageRow = await Stage.findByPk(stageId, {
    include: [{ model: Phase, as: 'phase', attributes: ['id', 'name', 'workflow_id'] }],
    transaction,
  });
  const stageTitle = stageOrObj?.name || stageOrObj?.title || stageRow?.name || `Stage #${stageId}`;
  const resolvedPhaseName = phaseName || stageOrObj?.metadata?.phase_name || stageRow?.phase?.name || null;

  let steps = [];
  const childOptions = await Stage.findAll({
    where: { parent_id: stageId },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
    transaction,
  });

  if (childOptions.length > 0) {
    const assignedOptions = talent.assigned_options || {};
    const hasExplicit =
      Object.prototype.hasOwnProperty.call(assignedOptions, String(stageId)) ||
      (stageRow && Object.prototype.hasOwnProperty.call(assignedOptions, stageRow.name));
    const assignedOpt = assignedOptions[String(stageId)] ?? (stageRow ? assignedOptions[stageRow.name] : undefined);
    const assignedList = Array.isArray(assignedOpt)
      ? assignedOpt.map(String).filter(Boolean)
      : (assignedOpt ? [String(assignedOpt)] : []);
    let targetOptions = childOptions;
    if (hasExplicit && Array.isArray(assignedOpt)) {
      targetOptions = childOptions.filter(
        (o) =>
          assignedList.includes(String(o.id)) ||
          assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
      );
    } else if (assignedList.length > 0) {
      const matched = childOptions.filter(
        (o) =>
          assignedList.includes(String(o.id)) ||
          assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
      );
      if (matched.length > 0) targetOptions = matched;
    }
    const optIds = targetOptions.map((o) => o.id);
    if (optIds.length > 0) {
      steps = await Step.findAll({
        where: {
          [Op.or]: [
            { option_id: optIds },
            { stage_id: optIds, option_id: null },
          ],
        },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
        transaction,
      });
      const optOrder = new Map(optIds.map((id, idx) => [Number(id), idx]));
      steps.sort((a, b) => {
        const oa = optOrder.get(Number(a.option_id || a.stage_id)) ?? 0;
        const ob = optOrder.get(Number(b.option_id || b.stage_id)) ?? 0;
        if (oa !== ob) return oa - ob;
        return (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id;
      });
    }
  }

  if (steps.length === 0 && childOptions.length === 0) {
    steps = await Step.findAll({
      where: { stage_id: stageId, option_id: null },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
      transaction,
    });
  }

  // Deduplicate by step id so every step in active options gets a record
  const optionAgentById = new Map(
    childOptions.map((o) => [Number(o.id), o.agent_id ? Number(o.agent_id) : null])
  );
  const seen = new Set();
  const uniqueSteps = [];
  for (const st of steps) {
    if (!seen.has(Number(st.id))) {
      seen.add(Number(st.id));
      uniqueSteps.push(st);
    }
  }

  const now = new Date();
  const created = [];
  for (let i = 0; i < uniqueSteps.length; i++) {
    const step = uniqueSteps[i];
    if (existingStepIds.has(Number(step.id))) continue;
    const stepOptionId = step.option_id ? Number(step.option_id) : null;
    const stepSettings = step.settings && typeof step.settings === 'object' ? step.settings : {};
    const preassignedAgentId =
      (stepSettings.assignedAgentId && (stepSettings.assignAgentNow || step.type === 'agent_approval' || stepSettings.alsoAssignAgent))
        ? Number(stepSettings.assignedAgentId)
        : null;
    const stepAgentId =
      (preassignedAgentId || null) ||
      (stepOptionId ? optionAgentById.get(stepOptionId) : null) ||
      (stageRow?.agent_id ? Number(stageRow.agent_id) : null) ||
      (talent.agent_id ? Number(talent.agent_id) : null) ||
      null;

    const extraMetadata = {};
    let initialSubmissionData = null;
    if (step.type === 'provide_access' && stepSettings.assignValuesNow === true) {
      const presetFields = Array.isArray(stepSettings.accessFields)
        ? stepSettings.accessFields.map((f, idx) => ({
            id: f.id || `f-${idx + 1}`,
            name: String(f.name || '').trim() || `Field ${idx + 1}`,
            type: f.type || 'text',
            value: f.value != null ? String(f.value) : '',
          }))
        : [];
      if (presetFields.length > 0) {
        extraMetadata.accessFields = presetFields;
        extraMetadata.access_provided_at = now.toISOString();
        extraMetadata.access_provided_by_name = 'System';
        extraMetadata.access_provided_role = 'system';
        extraMetadata.access_provided_by_system = true;
        initialSubmissionData = { accessFields: presetFields };
      }
    }
    if (preassignedAgentId) {
      extraMetadata.assigned_agent_id = preassignedAgentId;
    }

    const rec = await TalentRecord.create(
      {
        talent_id: talent.id,
        workflow_id: talent.workflow_id || stageRow?.phase?.workflow_id || null,
        stage_id: stageId,
        step_id: step.id,
        journey_record_id: null,
        record_type: 'workflow_action',
        title: step.title,
        description: step.content || null,
        status: 'pending',
        submission_status: 'assigned',
        approval_status: 'pending',
        is_mandatory: true,
        priority: 'medium',
        assigned_to: stepAgentId,
        start_date: now,
        submission_data: initialSubmissionData,
        metadata: {
          step_type: step.type,
          actor: step.actor,
          group_name: step.group_name || null,
          settings: step.settings || {},
          stage_name: stageTitle,
          phase_name: resolvedPhaseName,
          ...extraMetadata,
        },
        sort_order: i + 1,
        created_by: createdBy,
        updated_by: createdBy,
      },
      { transaction }
    );
    created.push(rec);

    await createAuditEntry({
      recordId: rec.id,
      talentId: talent.id,
      action: 'assigned',
      actorType: 'system',
      actorId: createdBy,
      actorName: 'System',
      newSubmissionStatus: 'assigned',
      newApprovalStatus: 'pending',
      comment: `Workflow action assigned for stage "${stageTitle}"`,
      transaction,
    });
  }

  return created;
}

/**
 * Initialize first-stage workflow_action records for a talent's assigned workflow.
 */
async function initializeTalentRecords(talent, { createdBy = null, transaction = null } = {}) {
  if (!talent.workflow_id) return;

  const ordered = await getOrderedWorkflowStages(talent.workflow_id, { transaction });
  if (!ordered.length) return;

  const first = ordered[0];
  const firstStageAgentId = await resolveStageAgentId(first.stage, talent, { transaction });
  await talent.update(
    {
      current_phase_id: talent.current_phase_id || first.phase.id,
      current_stage_id: talent.current_stage_id || first.stage.id,
      agent_id: firstStageAgentId ?? talent.agent_id ?? null,
    },
    { transaction }
  );

  await spawnStageWorkflowActions(talent, first.stage, {
    phaseName: first.phase.name,
    createdBy,
    transaction,
  });
  await executeStageRules(talent, first.stage, 'start', { actorId: createdBy, transaction });
}

/**
 * Evaluate tbl_stages.rules for a stage on 'start' or 'end'.
 * Handles: Keep Open Step, Open Stage — <Name>, Send Email — <Template>, Send Push Notification — <Title>.
 */
async function executeStageRules(talent, stageOrObj, trigger = 'end', { actorId = null, transaction = null } = {}) {
  const stageId = typeof stageOrObj === 'number'
    ? stageOrObj
    : (stageOrObj?.stage_id || stageOrObj?.id || stageOrObj?.metadata?.stage_id);
  if (!stageId) return { applied: [] };

  const stage = await Stage.findByPk(stageId, { transaction });
  const stageTitle = stage?.name || stageOrObj?.title || stageOrObj?.name || `Stage #${stageId}`;
  const rules = Array.isArray(stage?.rules) ? stage.rules : [];
  const matching = rules.filter((r) => r && r.trigger === trigger && r.label);
  const applied = [];

  for (const r of matching) {
    const label = String(r.label).trim();

    if (/^Keep Open Step\s*[—-]\s*/i.test(label)) {
      const targetPart = label.replace(/^Keep Open Step\s*[—-]\s*/i, '').trim();
      const stepTitlePart = targetPart.includes('·') ? targetPart.split('·').pop().trim() : targetPart;

      const stageActions = await TalentRecord.findAll({
        where: {
          talent_id: talent.id,
          stage_id: stageId,
          record_type: { [Op.in]: ['workflow_action', 'task', 'file'] },
        },
        transaction,
      });

      for (const act of stageActions) {
        if (
          act.title.toLowerCase() === stepTitlePart.toLowerCase() ||
          act.title.toLowerCase().includes(stepTitlePart.toLowerCase())
        ) {
          await act.update(
            { metadata: { ...(act.metadata || {}), keep_open_after_complete: true, keep_open: true } },
            { transaction }
          );
        }
      }
      applied.push({ type: 'keep_open_step', target: stepTitlePart });
    } else if (/^Open Stage\s*[—-]\s*/i.test(label)) {
      const targetStageName = label.replace(/^Open Stage\s*[—-]\s*/i, '').trim();
      if (!/^Next Stage$/i.test(targetStageName) && talent.workflow_id) {
        const ordered = await getOrderedWorkflowStages(talent.workflow_id, { transaction });
        const target = ordered.find(
          (item) => item.stage.name.toLowerCase() === targetStageName.toLowerCase()
        );
        if (target) {
          await spawnStageWorkflowActions(talent, target.stage, {
            phaseName: target.phase.name,
            createdBy: actorId,
            transaction,
          });
          applied.push({ type: 'open_stage', target: targetStageName });
        }
      }
    } else if (/^Send Email\s*[—-]\s*/i.test(label)) {
      const templateTitle = label.replace(/^Send Email\s*[—-]\s*/i, '').trim();
      if (talent.email) {
        const fullName = [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim()
          || talent.full_name
          || '';
        const firstName = talent.first_name || fullName.split(/\s+/)[0] || fullName;
        // Fire-and-forget email after rule match
        sendTemplatedEmail({
          to: talent.email,
          templateTitle,
          variables: {
            fullName,
            firstName,
            email: talent.email,
            stageName: stageTitle,
          },
          fallback: {
            subject: `${templateTitle} — Wilhelmina`,
            body: `<p>Hi [firstName],</p><p>Update regarding your stage <strong>[stageName]</strong>: ${templateTitle}.</p>`,
          },
        }).catch(() => {});
      }
      applied.push({ type: 'send_email', template: templateTitle });
    } else if (/^Send Push Notification\s*[—-]\s*/i.test(label)) {
      const notifTitle = label.replace(/^Send Push Notification\s*[—-]\s*/i, '').trim();
      try {
        // Lazy require avoids a circular dependency with sockets -> talentRecordService.
        const { emitTalentNotification } = require('../sockets');
        emitTalentNotification({
          talentId: talent.id,
          agentId: talent.agent_id || null,
          title: notifTitle || 'Workflow update',
          message: `Update regarding your stage "${stageTitle}".`,
          type: 'stage_rule',
          recordId: null,
          extra: { stage_id: stageId, stage_name: stageTitle },
        });
        applied.push({ type: 'send_push', title: notifTitle, sent: true });
      } catch (err) {
        console.warn('[stage-rules] push notification failed:', err.message);
        applied.push({ type: 'send_push', title: notifTitle, sent: false });
      }
    }
  }

  return { applied };
}

/**
 * Check if all mandatory workflow_action / task records in a stage are approved/not_required.
 * If so, execute end rules, unlock the next stage by spawning its workflow_action records,
 * and update talent.current_phase_id / current_stage_id (or mark talent completed).
 */
async function checkAndAdvanceJourneyStage(talent, stageIdOrJourneyId, { actorId = null, actorName = 'System', transaction = null } = {}) {
  if (!stageIdOrJourneyId) return { advanced: false, reason: 'No stage linked' };

  let stageId = Number(stageIdOrJourneyId);
  // Support legacy journey_record_id if passed
  const maybeStage = await Stage.findByPk(stageId, { transaction });
  if (!maybeStage) {
    const legacyJourney = await TalentRecord.findOne({
      where: { id: stageId, talent_id: talent.id, record_type: 'journey' },
      transaction,
    });
    if (legacyJourney?.stage_id) {
      stageId = Number(legacyJourney.stage_id);
    } else {
      return { advanced: false, reason: 'Stage not found' };
    }
  }

  const pendingMandatory = await TalentRecord.count({
    where: {
      talent_id: talent.id,
      stage_id: stageId,
      record_type: { [Op.in]: ['workflow_action', 'task'] },
      is_mandatory: true,
      approval_status: { [Op.notIn]: ['approved', 'not_required'] },
      submission_status: { [Op.ne]: 'cancelled' },
    },
    transaction,
  });

  if (pendingMandatory > 0) {
    return { advanced: false, pendingCount: pendingMandatory };
  }

  const ordered = await getOrderedWorkflowStages(talent.workflow_id, { transaction });
  const currentIdx = ordered.findIndex((item) => Number(item.stage.id) === Number(stageId));
  const currentStage = currentIdx >= 0 ? ordered[currentIdx].stage : maybeStage;

  // Execute end-of-stage rules (Keep Open Step, Send Email, Open Stage, etc.)
  const endRulesResult = currentStage
    ? await executeStageRules(talent, currentStage, 'end', { actorId, transaction })
    : { applied: [] };

  const nextItem = currentIdx >= 0 && currentIdx + 1 < ordered.length ? ordered[currentIdx + 1] : null;

  if (nextItem) {
    const nextStageAgentId = await resolveStageAgentId(nextItem.stage, talent, { transaction });
    await talent.update(
      {
        current_phase_id: nextItem.phase.id,
        current_stage_id: nextItem.stage.id,
        agent_id: nextStageAgentId ?? null,
      },
      { transaction }
    );

    await spawnStageWorkflowActions(talent, nextItem.stage, {
      phaseName: nextItem.phase.name,
      createdBy: actorId,
      transaction,
    });
    await executeStageRules(talent, nextItem.stage, 'start', { actorId, transaction });
  }

  return {
    advanced: true,
    completedStage: currentStage?.name || `Stage #${stageId}`,
    nextStage: nextItem?.stage?.name || null,
    rulesApplied: endRulesResult.applied,
  };
}

/**
 * Derive virtual journey stage objects from workflow definition + workflow_action records.
 */
async function buildDerivedJourney(talent, actionRecords = null) {
  if (!talent?.workflow_id) return [];
  const ordered = await getOrderedWorkflowStages(talent.workflow_id);
  if (!ordered.length) return [];

  const recs = actionRecords || await TalentRecord.findAll({
    where: {
      talent_id: talent.id,
      record_type: { [Op.in]: ['workflow_action', 'task'] },
    },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
  });

  const byStageId = new Map();
  for (const r of recs) {
    const sid = Number(r.stage_id);
    if (!sid) continue;
    if (!byStageId.has(sid)) byStageId.set(sid, []);
    byStageId.get(sid).push(r);
  }

  const currentStageId = talent.current_stage_id ? Number(talent.current_stage_id) : null;
  const currentIdx = currentStageId
    ? ordered.findIndex((item) => Number(item.stage.id) === currentStageId)
    : -1;

  return ordered.map(({ stage, phase }, idx) => {
    const stageRecs = byStageId.get(Number(stage.id)) || [];
    const mandatoryRecs = stageRecs.filter((r) => r.is_mandatory !== false && r.submission_status !== 'cancelled');
    const allDone =
      mandatoryRecs.length > 0 &&
      mandatoryRecs.every(
        (r) =>
          ['approved', 'not_required'].includes(r.approval_status) ||
          ['completed', 'approved'].includes(r.status)
      );

    let status = 'locked';
    if (allDone || (currentIdx > idx && currentIdx >= 0)) {
      status = 'completed';
    } else if (Number(stage.id) === currentStageId || stageRecs.length > 0) {
      status = 'in_progress';
    }

    let startDate = null;
    let completedAt = null;
    for (const r of stageRecs) {
      const dt = r.start_date || r.created_at;
      if (dt && (!startDate || new Date(dt) < new Date(startDate))) startDate = dt;
      if (r.completed_at && (!completedAt || new Date(r.completed_at) > new Date(completedAt))) {
        completedAt = r.completed_at;
      }
    }

    return {
      id: stage.id,
      stage_id: stage.id,
      workflow_id: talent.workflow_id,
      record_type: 'journey',
      is_virtual: true,
      title: stage.name,
      description: stage.description || null,
      status,
      start_date: startDate,
      completed_at: status === 'completed' ? completedAt : null,
      sort_order: idx + 1,
      metadata: {
        phase_id: phase.id,
        phase_name: phase.name,
        stage_id: stage.id,
        duration: stage.duration || null,
        progress: status === 'completed' ? 100 : 0,
        end_date: status === 'completed' && completedAt ? new Date(completedAt).toISOString().slice(0, 10) : null,
      },
    };
  });
}

/**
 * Compute dynamic progress & summary counts from tbl_talent_records + derived journey.
 */
async function summarizeTalentRecords(talent) {
  const all = await TalentRecord.findAll({
    where: { talent_id: talent.id },
    attributes: [
      'id',
      'stage_id',
      'record_type',
      'status',
      'submission_status',
      'approval_status',
      'is_mandatory',
      'metadata',
      'start_date',
      'created_at',
      'completed_at',
      'due_date',
    ],
  });

  const hiddenSourceIds = new Set();
  for (const r of all) {
    const srcId = r.metadata?.source_record_id || r.metadata?.auto_completed_from_record_id;
    if (srcId) hiddenSourceIds.add(Number(srcId));
  }

  const counts = {
    all: all.length,
    task: 0,
    workflow_action: 0,
    journey: 0,
    file: 0,
    activity: 0,
    pending_approval: 0,
  };

  let tasksPending = 0;
  let tasksCompleted = 0;
  const actionRecs = [];

  for (const r of all) {
    if (counts[r.record_type] !== undefined) {
      counts[r.record_type] += 1;
    } else {
      counts[r.record_type] = (counts[r.record_type] || 0) + 1;
    }

    if (
      !hiddenSourceIds.has(Number(r.id)) &&
      (r.submission_status === 'pending_approval' || r.submission_status === 'submitted' || r.submission_status === 'resubmitted') &&
      r.approval_status !== 'not_required'
    ) {
      counts.pending_approval += 1;
    }

    if (r.record_type === 'task' || r.record_type === 'workflow_action') {
      actionRecs.push(r);
      if (r.approval_status === 'approved' || r.approval_status === 'not_required' || r.status === 'completed' || r.status === 'approved') {
        tasksCompleted += 1;
      } else if (r.submission_status !== 'cancelled') {
        tasksPending += 1;
      }
    }
  }

  const derivedJourney = await buildDerivedJourney(talent, actionRecs);
  counts.journey = derivedJourney.length;

  let journeyCompleted = 0;
  let journeyOpen = 0;
  let earliestOpenDate = null;

  for (const j of derivedJourney) {
    if (j.status === 'completed') {
      journeyCompleted += 1;
    } else if (j.status === 'in_progress') {
      journeyOpen += 1;
      if (j.start_date && (!earliestOpenDate || new Date(j.start_date) < new Date(earliestOpenDate))) {
        earliestOpenDate = j.start_date;
      }
    }
  }

  const refDate = talent.created_at;
  const daysInWorkflow = refDate
    ? Math.max(0, Math.floor((Date.now() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const waitingDays = earliestOpenDate
    ? Math.max(0, Math.floor((Date.now() - new Date(earliestOpenDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  return {
    counts,
    progress: {
      stagesCompleted: `${journeyCompleted} of ${derivedJourney.length}`,
      journeyCompleted,
      totalJourneyStages: derivedJourney.length,
      currentlyOpen: `${journeyOpen} ${journeyOpen === 1 ? 'stage' : 'stages'}`,
      daysInWorkflow: String(daysInWorkflow),
      waitingOnTalent: waitingDays > 0 ? `${waitingDays} ${waitingDays === 1 ? 'day' : 'days'}` : '0 days',
      tasksPending,
      tasksCompleted,
      pendingApprovals: counts.pending_approval,
    },
  };
}

async function logTalentActivity(
  talentId,
  { title, description = null, activityType = 'system', tag = 'General', createdBy = null, transaction = null }
) {
  const now = new Date();
  return TalentRecord.create(
    {
      talent_id: talentId,
      record_type: 'activity',
      title,
      description,
      status: 'logged',
      submission_status: 'approved',
      approval_status: 'not_required',
      is_mandatory: false,
      priority: 'medium',
      start_date: now,
      completed_at: now,
      metadata: { activity_type: activityType, tag },
      created_by: createdBy,
      updated_by: createdBy,
    },
    { transaction }
  );
}

/**
 * Per-step lock map for a talent within a single group/option scope.
 * Returns Map<stepId, { isLocked, blockingStepId }>. Steps outside the talent's
 * selected options are not considered.
 */
function computeGroupLockMap(stepsList, recordsByStepId) {
  const groups = new Map();
  for (const s of stepsList) {
    const scope = s.option_id ? `opt:${s.option_id}` : `stage:${s.stage_id}`;
    const key = `${scope}|grp:${s.group_name ?? ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  const lockByStepId = new Map();
  for (const list of groups.values()) {
    const ordered = [...list].sort(
      (a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id)
    );
    let blocking = null;
    for (const step of ordered) {
      const rec = recordsByStepId.get(Number(step.id)) || null;
      if (blocking) {
        lockByStepId.set(Number(step.id), { isLocked: true, blockingStepId: Number(blocking.id) });
      } else {
        lockByStepId.set(Number(step.id), { isLocked: false, blockingStepId: null });
      }
      if (!blocking && !isStepRecordComplete(rec, step.type)) {
        blocking = step;
      }
    }
  }
  return lockByStepId;
}

module.exports = {
  ALLOWED_RECORD_TYPES,
  SUBMISSION_STATUSES,
  APPROVAL_STATUSES,
  stepRequiresApproval,
  isStepRecordComplete,
  deriveRecordWorkflowState,
  computeGroupLockMap,
  findImmediatePreviousStep,
  TALENT_SUBMISSION_STEP_TYPES,
  TERMINAL_TALENT_SUBMISSION_STATUSES,
  findLinkedSubmissionRecord,
  isApprovalAwaitingTalentSubmission,
  checkStepUnlockedInGroup,
  activateSiblingAgentApproval,
  executeStageRules,
  createAuditEntry,
  resolveStageAgentId,
  getOrderedWorkflowStages,
  buildDerivedJourney,
  spawnStageWorkflowActions,
  initializeTalentRecords,
  checkAndAdvanceJourneyStage,
  summarizeTalentRecords,
  logTalentActivity,
};
