const { Op } = require('sequelize');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const User = require('../models/User');
const Document = require('../models/Document');
const DropboxDoc = require('../models/DropboxDoc');
const EmailTemplate = require('../models/EmailTemplate');
const { ensureTasksForSteps, formatTaskSummary } = require('./taskSync');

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

function normalizeStepSettings(raw, ctx) {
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
      const dbDocId = s.selectedDbDocId ? String(s.selectedDbDocId) : null;
      const dropboxDoc = dbDocId && ctx.dropboxDocsById.has(dbDocId)
        ? ctx.dropboxDocsById.get(dbDocId)
        : null;
      return {
        ...base,
        templateName: s.templateName ?? raw.content ?? null,
        selectedDbDocId: s.selectedDbDocId || null,
        dropboxTemplateId: s.dropboxTemplateId ?? dropboxDoc?.template_id ?? null,
        dropboxDoc,
        notifyAgentOnSign: Boolean(s.notifyAgentOnSign),
        needsAgentApproval: Boolean(s.needsAgentApproval),
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };
    }

    case 'provide_access':
      return {
        ...base,
        assignValuesNow: Boolean(s.assignValuesNow),
        accessFields: Array.isArray(s.accessFields) ? s.accessFields : [],
      };

    case 'talent_confirmation':
      return {
        ...base,
        confirmationButtonText: s.confirmationButtonText ?? null,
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

    case 'view_resources':
      return {
        ...base,
        uploadFilesNow: Boolean(s.uploadFilesNow),
        selectedResourceFileName: s.selectedResourceFileName ?? raw.content ?? null,
      };

    case 'upload_files':
      return {
        ...base,
        allowedFileTypes: Array.isArray(s.allowedFileTypes) ? s.allowedFileTypes : [],
        requireAgentApproval: Boolean(s.requireAgentApproval),
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

    case 'complete_quiz':
      return {
        ...base,
        requireAgentApproval: Boolean(s.requireAgentApproval ?? s.quizApprovalNeeded),
        questions: Array.isArray(s.questions)
          ? s.questions
          : (Array.isArray(s.quizQuestions) ? s.quizQuestions : []),
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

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
        approvalConfig: buildActionConfig(s, 'approval', ctx.emailTemplatesById),
        rejectionConfig: buildActionConfig(s, 'rejection', ctx.emailTemplatesById),
      };

    case 'agent_approval':
      return {
        ...base,
        alsoAssignAgent: Boolean(s.alsoAssignAgent),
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
  return groups;
}

function formatStep(stepRow, ctx) {
  const raw = typeof stepRow.toJSON === 'function' ? stepRow.toJSON() : stepRow;
  const outcomes = parseJsonField(raw.outcomes, []);
  const conditions = parseJsonField(raw.conditions, []);
  const task = ctx.tasksByStepId ? formatTaskSummary(ctx.tasksByStepId.get(Number(raw.id))) : null;

  return {
    id: raw.id,
    group_name: raw.group_name ?? null,
    type: raw.type,
    actor: raw.actor,
    title: raw.title,
    content: raw.content ?? '',
    sort_order: raw.sort_order ?? 0,
    settings: normalizeStepSettings(raw, ctx),
    outcomes: Array.isArray(outcomes) ? outcomes : [],
    conditions: Array.isArray(conditions) ? conditions : [],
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
      where: { type: 'agent' },
      attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'],
    }),
    DropboxDoc.findAll({
      attributes: ['id', 'name', 'file_slug', 'template_id', 'edit_url', 'status'],
    }),
    EmailTemplate.findAll({
      attributes: ['id', 'title', 'subject', 'status'],
    }),
  ]);

  const agentsById = new Map(agents.map((a) => [String(a.id), a]));
  const dropboxDocsById = new Map(dropboxDocs.map((d) => [String(d.id), d.toJSON()]));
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

  let tasksByStepId = new Map();
  if (syncTasks && steps.length) {
    const syncResult = await ensureTasksForSteps({
      steps,
      stagesById,
      phasesById,
      talent_id,
      talent_name,
    });
    tasksByStepId = syncResult.tasksByStepId;
  }

  const stepCtx = { agentsById, dropboxDocsById, emailTemplatesById, tasksByStepId, baseUrl };

  const stagesByPhaseId = new Map();
  stages.forEach((st) => {
    const json = st.toJSON();
    const rawOptions = Array.isArray(json.options)
      ? [...json.options].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
      : [];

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

        const optAgent = opt.agent_id && agentsById.has(String(opt.agent_id))
          ? formatAgent(agentsById.get(String(opt.agent_id)), baseUrl)
          : null;

        return {
          id: opt.id,
          name: opt.name,
          agent: optAgent,
          groups: groupSteps(optSteps),
          resources: docsByOptionId.get(String(opt.id)) || [],
        };
      });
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
          agent: formatAgent(json.agent, baseUrl),
          groups: groupSteps(directSteps),
          resources: docsByOptionId.get(String(json.id)) || [],
        },
      ];
    }

    const formattedStage = {
      id: json.id,
      name: json.name,
      description: json.description ?? null,
      duration: json.duration ?? null,
      sort_order: json.sort_order ?? 0,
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
