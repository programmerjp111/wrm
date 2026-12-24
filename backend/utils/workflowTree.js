const { Op } = require('sequelize');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const User = require('../models/User');
const Document = require('../models/Document');
const DropboxDoc = require('../models/DropboxDoc');
const EmailTemplate = require('../models/EmailTemplate');
const Talent = require('../models/Talent');
const TalentRecord = require('../models/TalentRecord');
const { ensureTasksForSteps, formatTaskSummary } = require('./taskSync');
const { buildDerivedJourney, spawnStageWorkflowActions, isStepRecordComplete } = require('./talentRecordService');

function parseJsonField(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function formatAgent(agent, baseUrl) {
  if (!agent) return null;
  const raw = typeof agent.toJSON === 'function' ? agent.toJSON() : agent;
  const profile_photo_url = raw.profile_photo
    ? (baseUrl ? `${baseUrl}/storage/${raw.profile_photo}` : `/storage/${raw.profile_photo}`)
    : null;
  return {
    id: raw.id,
    first_name: raw.first_name,
    last_name: raw.last_name,
    email: raw.email || null,
    profile_photo_url,
  };
}

function formatDropboxDoc(doc, baseUrl) {
  if (!doc) return null;
  const raw = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
  let document_url = null;
  if (raw.document) {
    if (/^https?:\/\//i.test(raw.document)) {
      document_url = raw.document;
    } else if (raw.document.startsWith('/')) {
      document_url = baseUrl ? `${baseUrl}${raw.document}` : raw.document;
    } else {
      document_url = baseUrl
        ? `${baseUrl}/storage/uploads/${raw.document}`
        : `/storage/uploads/${raw.document}`;
    }
  }
  return {
    id: raw.id,
    name: raw.name,
    file_slug: raw.file_slug || null,
    document: raw.document || null,
    document_url,
    template_id: raw.template_id || null,
    edit_url: raw.edit_url || null,
    expires_at: raw.expires_at || null,
    status: raw.status || null,
  };
}

function formatDocument(doc, baseUrl) {
  const raw = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
  const file_url = raw.file_path
    ? (baseUrl ? `${baseUrl}/storage/app/public/documents/${raw.file_path}` : `/storage/app/public/documents/${raw.file_path}`)
    : null;
  return {
    id: raw.id,
    parent_id: raw.parent_id ?? null,
    option_id: raw.option_id ?? null,
    name: raw.name,
    type: raw.type,
    file_path: raw.file_path || null,
    file_url,
    size: raw.size || null,
    mime_type: raw.mime_type || null,
  };
}

function buildActionConfig(s, prefix, emailTemplatesById) {
  const nestedKey = `${prefix}Config`;
  const nested = s[nestedKey] && typeof s[nestedKey] === 'object' ? s[nestedKey] : {};

  const sendEmail = nested.sendEmail !== undefined
    ? Boolean(nested.sendEmail)
    : Boolean(s[`${prefix}SendEmail`]);
  const emailTemplateId = nested.emailTemplateId ?? s[`${prefix}EmailTemplateId`] ?? null;
  const emailTemplate = emailTemplateId && emailTemplatesById.has(String(emailTemplateId))
    ? emailTemplatesById.get(String(emailTemplateId))
    : null;

  const sendNotification = nested.sendNotification !== undefined
    ? Boolean(nested.sendNotification)
    : Boolean(s[`${prefix}SendNotification`]);
  const notificationTitle = nested.notificationTitle ?? s[`${prefix}NotificationTitle`] ?? null;
  const notificationDescription = nested.notificationDescription ?? s[`${prefix}NotificationDescription`] ?? null;

  return {
    sendEmail,
    emailTemplateId: emailTemplateId || null,
    emailTemplate,
    sendNotification,
    notificationTitle,
    notificationDescription,
  };
}

function normalizeStepSettings(raw, ctx, recordRow = null) {
  const s = parseJsonField(raw.settings, {});
  const base = {
    stepName: s.stepName ?? raw.title,
    description: s.description ?? s.stepDescription ?? null,
  };

  switch (raw.type) {
    case 'view_content':
      return {
        ...base,
        htmlContent: s.htmlContent ?? raw.content ?? '',
      };

    case 'sign_document': {
      const resolvedTemplateName = s.templateName ?? raw.content ?? null;
      const dbDocId = s.selectedDbDocId ? String(s.selectedDbDocId) : null;
      const rawTmplId = s.dropboxTemplateId ? String(s.dropboxTemplateId) : null;
      const nameKey = resolvedTemplateName ? String(resolvedTemplateName).trim().toLowerCase() : null;

      const dropboxDoc =
        (dbDocId && ctx.dropboxDocsById.get(dbDocId)) ||
        (rawTmplId && ctx.dropboxDocsByTemplateId?.get(rawTmplId)) ||
        (nameKey && ctx.dropboxDocsByName?.get(nameKey)) ||
        null;

      const requiresApproval = Boolean(s.needsAgentApproval);
      return {
        ...base,
        templateName: resolvedTemplateName ?? dropboxDoc?.name ?? null,
        selectedDbDocId: s.selectedDbDocId || dropboxDoc?.id || null,
        dropboxTemplateId: s.dropboxTemplateId ?? dropboxDoc?.template_id ?? null,
        documentUrl: dropboxDoc?.document_url ?? null,
        dropboxDoc,
        template: dropboxDoc,
        signUrlSocketEvent: 'dropbox:sign-url',
        signUrlEndpoint: '/api/dropbox-sign/sign-url',
        notifyAgentOnSign: Boolean(s.notifyAgentOnSign),
        needsAgentApproval: requiresApproval,
        requiresApproval,
        appPrompt: requiresApproval
          ? 'Please sign and submit this document. Your agent will review and approve it once submitted.'
          : 'Please sign and submit this document. No agent approval is required — your agent can view it once submitted.',
        adminPrompt: requiresApproval
          ? 'Talent submission requires agent review and approval.'
          : 'Talent-only submission (view only — no agent approval required).',
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };
    }

    case 'provide_access': {
      const baseFields = Array.isArray(s.accessFields) ? s.accessFields : [];
      const recSub = parseJsonField(recordRow?.submission_data, {});
      const recMeta = parseJsonField(recordRow?.metadata, {});
      const overrideFields = Array.isArray(recSub?.accessFields)
        ? recSub.accessFields
        : (Array.isArray(recMeta?.accessFields) ? recMeta.accessFields : null);
      const providedByAdmin = Boolean(recMeta?.access_provided_at || s.assignValuesNow);
      const emptyTemplate = !s.assignValuesNow && baseFields.every((f) => !String(f?.value || '').trim());
      return {
        ...base,
        assignValuesNow: Boolean(s.assignValuesNow || overrideFields),
        accessFields: overrideFields || baseFields,
        waitingForAdmin: Boolean(emptyTemplate && !recMeta?.access_provided_at),
        accessProvidedAt: recMeta?.access_provided_at || null,
        accessProvidedBy: recMeta?.access_provided_by_name || null,
        accessProvided: providedByAdmin,
        appPrompt: providedByAdmin
          ? 'Your agency has provided these details. Review them to continue.'
          : 'Waiting for your agency to provide these details.',
      };
    }

    case 'talent_confirmation':
      return {
        ...base,
        confirmationButtonText: s.confirmationButtonText ?? null,
        requiresApproval: true,
        appPrompt: 'Please confirm to submit. Your agent will review and approve it before the next step unlocks.',
        adminPrompt: 'Talent submission requires agent review and approval. Approving will unlock the next step/stage.',
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

    case 'calendly':
    case 'vimeo':
      return {
        ...base,
        addLinkNow: s.addLinkNow !== undefined ? Boolean(s.addLinkNow) : Boolean(s.url || raw.content),
        url: s.url ?? raw.content ?? '',
        allowCannotAttend: Boolean(s.allowCannotAttend),
      };

    case 'view_resources': {
      const recMeta = parseJsonField(recordRow?.metadata, {});
      const attachments = Array.isArray(recMeta?.attachments) ? recMeta.attachments : [];
      const requiresAdminUpload = !s.uploadFilesNow;
      const uploaded = Boolean(recMeta?.admin_uploaded_at) || attachments.length > 0;
      return {
        ...base,
        uploadFilesNow: Boolean(s.uploadFilesNow),
        selectedResourceFileName: s.selectedResourceFileName ?? raw.content ?? null,
        attachments,
        attachmentsUploadedAt: recMeta?.admin_uploaded_at || null,
        attachmentsUploadedBy: recMeta?.admin_uploaded_by_name || null,
        waitingForAdmin: Boolean(requiresAdminUpload && !uploaded && raw.actor !== 'agent'),
        appPrompt: requiresAdminUpload && !uploaded
          ? 'Waiting for your agency to upload your files.'
          : null,
      };
    }

    case 'upload_files': {
      const requiresApproval = Boolean(s.requireAgentApproval);
      return {
        ...base,
        allowedFileTypes: Array.isArray(s.allowedFileTypes) ? s.allowedFileTypes : [],
        requireAgentApproval: requiresApproval,
        requiresApproval,
        appPrompt: requiresApproval
          ? 'Please upload and submit the required file(s). Your agent will review and approve them before the next step unlocks.'
          : 'Please upload and submit the required file(s). No agent approval is required — your agent can view them once submitted.',
        adminPrompt: requiresApproval
          ? 'Talent submission requires agent review and approval. Approving will unlock the next step/stage.'
          : 'Talent-only submission (no agent approval required).',
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };
    }

    case 'complete_quiz': {
      const requiresApproval = Boolean(s.requireAgentApproval ?? s.quizApprovalNeeded);
      return {
        ...base,
        requireAgentApproval: requiresApproval,
        requiresApproval,
        appPrompt: requiresApproval
          ? 'Please complete and submit the quiz. Your agent will review and approve it before the next step unlocks.'
          : 'Please complete and submit the quiz. No agent approval is required.',
        adminPrompt: requiresApproval
          ? 'Talent submission requires agent review and approval. Approving will unlock the next step/stage.'
          : 'Talent-only submission (no agent approval required).',
        questions: Array.isArray(s.questions)
          ? s.questions
          : (Array.isArray(s.quizQuestions) ? s.quizQuestions : []),
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };
    }

    case 'assign_agent': {
      const assignedId = s.assignedAgentId ? String(s.assignedAgentId) : null;
      const assignedAgent = assignedId && ctx.agentsById.has(assignedId)
        ? formatAgent(ctx.agentsById.get(assignedId), ctx.baseUrl)
        : null;
      return {
        ...base,
        assignAgentNow: Boolean(s.assignAgentNow),
        assignedAgentId: s.assignedAgentId || null,
        assignedAgent,
      };
    }

    case 'mark_attendance':
      return {
        ...base,
        requiresApproval: true,
        appPrompt: 'Waiting for your agent to mark attendance. The next step will unlock once you are marked as Attended.',
        adminPrompt: 'Agent action required: Mark talent as Attended to unlock the next step/stage.',
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

    case 'agent_approval':
      return {
        ...base,
        alsoAssignAgent: Boolean(s.alsoAssignAgent),
        requiresApproval: true,
        appPrompt: 'Waiting for your agent to review and approve before the next step unlocks.',
        adminPrompt: 'Talent submission requires agent review and approval. Approving will unlock the next step/stage.',
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

    default:
      return { ...base, ...s };
  }
}

function groupSteps(stepsList) {
  if (!stepsList || stepsList.length === 0) return [];
  const map = new Map();
  stepsList.forEach((step) => {
    const key = step.group_name || '__DEFAULT__';
    if (!map.has(key)) {
      map.set(key, { name: step.group_name || null, steps: [] });
    }
    const { group_name, ...rest } = step;
    map.get(key).steps.push(rest);
  });
  const groups = Array.from(map.values());
  groups.sort((a, b) => {
    if (a.name === null && b.name !== null) return -1;
    if (a.name !== null && b.name === null) return 1;
    return 0;
  });
  for (const grp of groups) {
    grp.steps.sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));
    let allPrevComplete = true;
    for (let idx = 0; idx < grp.steps.length; idx += 1) {
      const st = grp.steps[idx];
      const isLocked = idx > 0 && !allPrevComplete;
      st.is_locked = isLocked;
      if (st.record) {
        st.record.is_locked = isLocked;
        st.record.can_talent_submit = Boolean(st.record.can_talent_submit && !isLocked);
      }
      if (!isStepRecordComplete(st.record, st.type)) {
        allPrevComplete = false;
      }
    }
  }
  return groups;
}

function formatStepRecord(record, baseUrl, stepMeta = null) {
  if (!record) return null;
  const raw = typeof record.toJSON === 'function' ? record.toJSON() : record;
  let fileUrl = raw.metadata?.url || null;
  if (raw.file_path) {
    if (/^https?:\/\//i.test(raw.file_path)) {
      fileUrl = raw.file_path;
    } else {
      fileUrl = baseUrl
        ? `${baseUrl}/storage/app/public/talents/${raw.talent_id}/${raw.file_path}`
        : `/storage/app/public/talents/${raw.talent_id}/${raw.file_path}`;
    }
  }
  const keepOpenAfterComplete = Boolean(raw.metadata?.keep_open_after_complete || raw.metadata?.keep_open);
  const isAgentStep = raw.step_type === 'agent_approval' || stepMeta?.actor === 'agent';
  const actor = isAgentStep ? 'agent' : 'talent';
  const isSubmittedOrApproved =
    raw.approval_status === 'approved' ||
    ['submitted', 'pending_approval', 'resubmitted', 'approved'].includes(raw.submission_status);
  const canTalentSubmit = !isAgentStep && !isSubmittedOrApproved;
  const isReadOnly =
    isAgentStep ||
    (keepOpenAfterComplete && (raw.status === 'completed' || raw.approval_status === 'approved'));

  return {
    id: raw.id,
    record_type: raw.record_type,
    step_type: raw.step_type ?? stepMeta?.type ?? null,
    actor,
    can_talent_submit: canTalentSubmit,
    is_locked: false,
    is_read_only: isReadOnly,
    status: raw.status,
    submission_status: raw.submission_status,
    approval_status: raw.approval_status,
    is_mandatory: Boolean(raw.is_mandatory),
    due_date: raw.due_date ?? null,
    submitted_at: raw.submitted_at ?? null,
    reviewed_at: raw.reviewed_at ?? null,
    completed_at: raw.completed_at ?? null,
    rejection_reason: raw.rejection_reason ?? null,
    reviewer_notes: raw.reviewer_notes ?? null,
    submission_data: raw.submission_data ?? null,
    file_name: raw.file_name ?? null,
    file_url: fileUrl,
    keep_open_after_complete: keepOpenAfterComplete,
    agent_file_id: raw.metadata?.agent_file_id ?? null,
    agent_file_name: raw.metadata?.agent_file_name ?? null,
    agent_file_url: raw.metadata?.agent_file_url ?? null,
    agent_document_category: raw.metadata?.agent_document_category ?? null,
    admin_files: Array.isArray(raw.metadata?.attachments)
      ? raw.metadata.attachments.map((f) => ({
          id: f.id || null,
          name: f.name || f.file_name || f.original_name || 'Document',
          url: f.url || f.file_url || null,
          category: f.category || null,
          uploaded_at: f.uploaded_at || null,
        }))
      : [],
    access_provided_at: raw.metadata?.access_provided_at ?? null,
    access_provided_by_name: raw.metadata?.access_provided_by_name ?? null,
    admin_action_completed_at: raw.metadata?.admin_action_completed_at ?? null,
    admin_action_completed_by_name: raw.metadata?.admin_action_completed_by_name ?? null,
  };
}

function formatStep(stepRow, ctx) {
  const raw = typeof stepRow.toJSON === 'function' ? stepRow.toJSON() : stepRow;
  const outcomes = parseJsonField(raw.outcomes, []);
  const conditions = parseJsonField(raw.conditions, []);
  const recordRow = ctx.recordsByStepId ? ctx.recordsByStepId.get(Number(raw.id)) : null;
  const task = recordRow
    ? formatTaskSummary(recordRow)
    : (ctx.tasksByStepId ? formatTaskSummary(ctx.tasksByStepId.get(Number(raw.id))) : null);
  const settings = normalizeStepSettings(raw, ctx, recordRow);
  const recMeta = parseJsonField(recordRow?.metadata, {});
  const recSub = parseJsonField(recordRow?.submission_data, {});
  const waitingForAdmin = raw.actor !== 'agent' && (
    (raw.type === 'provide_access' && !(settings.assignValuesNow || recMeta.access_provided_at) && !Array.isArray(recSub.accessFields))
    || (raw.type === 'view_resources' && settings.waitingForAdmin === true)
  );

  const record = formatStepRecord(recordRow, ctx.baseUrl, raw);
  if (record) {
    record.waiting_for_admin = Boolean(waitingForAdmin && record.submission_status === 'assigned');
    if (record.waiting_for_admin) record.can_talent_submit = false;
    if (recordRow) {
      record.access_provided_at = recMeta.access_provided_at || null;
      record.admin_files = Array.isArray(recMeta.attachments) ? recMeta.attachments : [];
    }
  }

  return {
    id: raw.id,
    group_name: raw.group_name ?? null,
    type: raw.type,
    actor: raw.actor,
    title: raw.title,
    content: raw.content ?? '',
    sort_order: raw.sort_order ?? 0,
    settings,
    outcomes: Array.isArray(outcomes) ? outcomes : [],
    conditions: Array.isArray(conditions) ? conditions : [],
    record,
    task,
  };
}

/**
 * Builds the dynamic hierarchical workflow tree:
 * workflow -> phases -> stages -> options -> groups -> steps + resources
 */
async function buildWorkflowListTree({
  workflow_id,
  status = 'published',
  baseUrl = '',
  talent_id = null,
  talent_name = null,
  syncTasks = true,
} = {}) {
  const workflowWhere = {};
  if (workflow_id) workflowWhere.id = Number(workflow_id);
  if (status && status !== 'all') workflowWhere.status = status;

  const workflows = await Workflow.findAll({
    where: workflowWhere,
    order: [['id', 'ASC']],
  });

  if (workflows.length === 0) return [];

  const workflowIds = workflows.map((w) => w.id);
  const phases = await Phase.findAll({
    where: { workflow_id: workflowIds },
    order: [['sort_order', 'ASC'], ['id', 'ASC']],
  });

  const phaseIds = phases.map((p) => p.id);
  const stages = phaseIds.length
    ? await Stage.findAll({
        where: { phase_id: phaseIds, parent_id: null },
        include: [
          { model: Stage, as: 'options' },
          { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'] },
        ],
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
      })
    : [];

  const allStageIds = [];
  stages.forEach((st) => {
    allStageIds.push(st.id);
    (st.options || []).forEach((opt) => allStageIds.push(opt.id));
  });

  const [steps, documents, agents, dropboxDocs, emailTemplates] = await Promise.all([
    allStageIds.length
      ? Step.findAll({
          where: {
            [Op.or]: [
              { stage_id: allStageIds },
              { option_id: allStageIds },
            ],
          },
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        })
      : [],
    allStageIds.length
      ? Document.findAll({
          where: { option_id: allStageIds.map(String) },
          order: [['type', 'ASC'], ['name', 'ASC']],
        })
      : [],
    User.findAll({
      where: { type: { [Op.in]: ['agent', 'admin'] } },
      attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'],
    }),
    DropboxDoc.findAll({
      attributes: ['id', 'name', 'file_slug', 'document', 'template_id', 'edit_url', 'expires_at', 'status'],
    }),
    EmailTemplate.findAll({
      attributes: ['id', 'title', 'subject', 'status'],
    }),
  ]);

  const agentsById = new Map(agents.map((a) => [String(a.id), a]));
  const dropboxDocsById = new Map();
  const dropboxDocsByTemplateId = new Map();
  const dropboxDocsByName = new Map();
  for (const d of dropboxDocs) {
    const formattedDoc = formatDropboxDoc(d, baseUrl);
    dropboxDocsById.set(String(formattedDoc.id), formattedDoc);
    if (formattedDoc.template_id) {
      dropboxDocsByTemplateId.set(String(formattedDoc.template_id), formattedDoc);
    }
    if (formattedDoc.name) {
      dropboxDocsByName.set(String(formattedDoc.name).trim().toLowerCase(), formattedDoc);
    }
    if (formattedDoc.file_slug) {
      dropboxDocsByName.set(String(formattedDoc.file_slug).trim().toLowerCase(), formattedDoc);
    }
    if (formattedDoc.document) {
      dropboxDocsByName.set(String(formattedDoc.document).trim().toLowerCase(), formattedDoc);
    }
  }
  const emailTemplatesById = new Map(emailTemplates.map((t) => [String(t.id), t.toJSON()]));

  const docsByOptionId = new Map();
  documents.forEach((doc) => {
    const key = String(doc.option_id || '');
    if (!docsByOptionId.has(key)) docsByOptionId.set(key, []);
    docsByOptionId.get(key).push(formatDocument(doc, baseUrl));
  });

  const phasesById = new Map(phases.map((p) => [Number(p.id), p]));
  const stagesById = new Map();
  stages.forEach((st) => {
    stagesById.set(Number(st.id), st);
    (st.options || []).forEach((opt) => {
      stagesById.set(Number(opt.id), opt);
    });
  });

  let talentRow = null;
  const journeyByStageId = new Map();
  const recordsByStepId = new Map();

  if (talent_id) {
    talentRow = await Talent.findByPk(Number(talent_id));
    if (talentRow) {
      let tRecords = await TalentRecord.findAll({
        where: {
          talent_id: talentRow.id,
          record_type: { [Op.in]: ['workflow_action', 'task'] },
        },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
      });

      // Ensure active stage (and any started stage) has workflow_action records for all its steps
      const activeStageIds = new Set();
      if (talentRow.current_stage_id) activeStageIds.add(Number(talentRow.current_stage_id));
      for (const r of tRecords) {
        if (r.stage_id) activeStageIds.add(Number(r.stage_id));
      }
      let spawnedAny = false;
      for (const sid of activeStageIds) {
        const newlySpawned = await spawnStageWorkflowActions(talentRow, sid);
        if (newlySpawned.length > 0) spawnedAny = true;
      }
      if (spawnedAny) {
        tRecords = await TalentRecord.findAll({
          where: {
            talent_id: talentRow.id,
            record_type: { [Op.in]: ['workflow_action', 'task'] },
          },
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        });
      }

      for (const r of tRecords) {
        if (r.step_id && !recordsByStepId.has(Number(r.step_id))) {
          recordsByStepId.set(Number(r.step_id), r);
        }
      }
      const derivedJourney = await buildDerivedJourney(talentRow, tRecords);
      for (const j of derivedJourney) {
        if (j.stage_id && !journeyByStageId.has(Number(j.stage_id))) {
          journeyByStageId.set(Number(j.stage_id), j);
        }
      }
    }
  }

  let tasksByStepId = new Map();
  if (syncTasks && !talentRow && steps.length) {
    const syncResult = await ensureTasksForSteps({
      steps,
      stagesById,
      phasesById,
      talent_id,
      talent_name,
    });
    tasksByStepId = syncResult.tasksByStepId;
  }

  const stepCtx = {
    agentsById,
    dropboxDocsById,
    dropboxDocsByTemplateId,
    dropboxDocsByName,
    emailTemplatesById,
    tasksByStepId,
    recordsByStepId,
    baseUrl,
  };

  const assignedOptions = parseJsonField(talentRow?.assigned_options, {});

  const stagesByPhaseId = new Map();
  stages.forEach((st) => {
    const json = st.toJSON();
    let rawOptions = Array.isArray(json.options)
      ? [...json.options].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
      : [];

    const hadChildOptions = rawOptions.length > 0;
    if (talentRow && hadChildOptions) {
      const hasExplicit =
        Object.prototype.hasOwnProperty.call(assignedOptions, String(json.id)) ||
        Object.prototype.hasOwnProperty.call(assignedOptions, json.name);
      const assignedOpt = assignedOptions[String(json.id)] ?? assignedOptions[json.name];
      const assignedList = Array.isArray(assignedOpt)
        ? assignedOpt.map(String).filter(Boolean)
        : (assignedOpt ? [String(assignedOpt)] : []);
      if (hasExplicit && Array.isArray(assignedOpt)) {
        rawOptions = rawOptions.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
      } else if (assignedList.length > 0) {
        const matched = rawOptions.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
        if (matched.length > 0) rawOptions = matched;
      }
    }

    let options;
    if (rawOptions.length > 0) {
      options = rawOptions.map((opt) => {
        const seen = new Set();
        const optSteps = steps
          .filter((s) => {
            const match = Number(s.option_id) === Number(opt.id) || (Number(s.stage_id) === Number(opt.id) && !s.option_id);
            if (!match || seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
          })
          .map((s) => formatStep(s, stepCtx));

        const stageAgent = formatAgent(json.agent, baseUrl);
        const optAgent = opt.agent_id && agentsById.has(String(opt.agent_id))
          ? formatAgent(agentsById.get(String(opt.agent_id)), baseUrl)
          : stageAgent;

        return {
          id: opt.id,
          name: opt.name,
          agent_id: opt.agent_id ?? json.agent_id ?? null,
          agent: optAgent,
          groups: groupSteps(optSteps),
          resources: docsByOptionId.get(String(opt.id)) || [],
        };
      });
    } else if (hadChildOptions) {
      options = [];
    } else {
      const seen = new Set();
      const directSteps = steps
        .filter((s) => {
          const match = Number(s.stage_id) === Number(json.id) && !s.option_id;
          if (!match || seen.has(s.id)) return false;
          seen.add(s.id);
          return true;
        })
        .map((s) => formatStep(s, stepCtx));

      options = [
        {
          id: json.id,
          name: 'Default',
          agent_id: json.agent_id ?? null,
          agent: formatAgent(json.agent, baseUrl),
          groups: groupSteps(directSteps),
          resources: docsByOptionId.get(String(json.id)) || [],
        },
      ];
    }

    const journeyRec = journeyByStageId.get(Number(json.id)) || null;
    const formattedStage = {
      id: json.id,
      name: json.name,
      description: json.description ?? null,
      duration: json.duration ?? null,
      sort_order: json.sort_order ?? 0,
      journey_record_id: journeyRec?.id ?? null,
      journey_status: journeyRec?.status ?? (talentRow ? 'locked' : null),
      start_date: journeyRec?.start_date ?? null,
      completed_at: journeyRec?.completed_at ?? null,
      agent_id: json.agent_id ?? null,
      agent: formatAgent(json.agent, baseUrl),
      rules: parseJsonField(json.rules, []),
      options,
    };

    if (!stagesByPhaseId.has(json.phase_id)) stagesByPhaseId.set(json.phase_id, []);
    stagesByPhaseId.get(json.phase_id).push(formattedStage);
  });

  const phasesByWorkflowId = new Map();
  phases.forEach((p) => {
    const raw = p.toJSON();
    const formattedPhase = {
      id: raw.id,
      name: raw.name,
      descriptions: raw.descriptions ?? null,
      duration: raw.duration ?? null,
      sort_order: raw.sort_order ?? 0,
      stages: stagesByPhaseId.get(raw.id) || [],
    };
    if (!phasesByWorkflowId.has(raw.workflow_id)) phasesByWorkflowId.set(raw.workflow_id, []);
    phasesByWorkflowId.get(raw.workflow_id).push(formattedPhase);
  });

  return workflows.map((w) => {
    const raw = w.toJSON();
    return {
      id: raw.id,
      name: raw.name,
      description: raw.description ?? null,
      status: raw.status,
      phases: phasesByWorkflowId.get(raw.id) || [],
    };
  });
}

module.exports = {
  buildWorkflowListTree,
};
