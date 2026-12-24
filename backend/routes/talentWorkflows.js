const router = require('express').Router();
const { Op } = require('sequelize');
const Talent = require('../models/Talent');
const TalentRecord = require('../models/TalentRecord');
const TalentRecordAudit = require('../models/TalentRecordAudit');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const { buildWorkflowListTree } = require('../utils/workflowTree');
const { encodeTalentRef, decodeTalentRef } = require('../utils/idCrypto');

const PENDING_SUBMISSION_STATUSES = new Set(['submitted', 'pending_approval', 'resubmitted']);
const REJECTED_STATUSES = new Set(['rejected', 'changes_requested']);

function getBaseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function isProcessCompleted(rec) {
  if (!rec) return false;
  return (
    rec.approval_status === 'approved' ||
    rec.approval_status === 'not_required' ||
    rec.status === 'completed' ||
    rec.status === 'approved'
  );
}

function countWorkflowProcesses(stagesForWf, stepsByStageId, stepsByOptionId, assignedOptions = {}) {
  let totalProcesses = 0;
  for (const st of stagesForWf) {
    const options = st.options || [];
    if (options.length > 0) {
      const hasExplicit =
        Object.prototype.hasOwnProperty.call(assignedOptions, String(st.id)) ||
        Object.prototype.hasOwnProperty.call(assignedOptions, st.name);
      const assignedOpt = assignedOptions[String(st.id)] ?? assignedOptions[st.name];
      const assignedList = Array.isArray(assignedOpt)
        ? assignedOpt.map(String).filter(Boolean)
        : (assignedOpt ? [String(assignedOpt)] : []);
      let targetOpts = options;
      if (hasExplicit && Array.isArray(assignedOpt)) {
        targetOpts = options.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
      } else if (assignedList.length > 0) {
        const matched = options.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
        if (matched.length > 0) targetOpts = matched;
      }
      for (const opt of targetOpts) {
        totalProcesses += (stepsByOptionId.get(Number(opt.id)) || []).length;
      }
    } else {
      totalProcesses += (stepsByStageId.get(Number(st.id)) || []).length;
    }
  }
  return totalProcesses;
}

function computeTalentWorkflowSummary(talent, records, stagesForWf, stepsByStageId, stepsByOptionId) {
  const actionRecs = records.filter((r) => r.record_type === 'workflow_action' || r.record_type === 'task');
  const actionByStageId = new Map();
  for (const r of actionRecs) {
    const sid = Number(r.stage_id);
    if (!sid) continue;
    if (!actionByStageId.has(sid)) actionByStageId.set(sid, []);
    actionByStageId.get(sid).push(r);
  }

  const totalSteps = stagesForWf.length;
  let completedSteps = 0;
  let activeStage = null;
  const currentStageId = talent.current_stage_id ? Number(talent.current_stage_id) : null;
  const currentIdx = currentStageId ? stagesForWf.findIndex((s) => Number(s.id) === currentStageId) : -1;

  stagesForWf.forEach((st, idx) => {
    const stRecs = actionByStageId.get(Number(st.id)) || [];
    const mandatory = stRecs.filter((r) => r.is_mandatory !== false && r.submission_status !== 'cancelled');
    const isDone =
      (mandatory.length > 0 && mandatory.every(isProcessCompleted)) ||
      (currentIdx > idx && currentIdx >= 0);
    if (isDone) {
      completedSteps += 1;
    } else if (!activeStage && (Number(st.id) === currentStageId || stRecs.length > 0 || idx === 0)) {
      activeStage = st;
    }
  });

  const templateProcesses = countWorkflowProcesses(
    stagesForWf,
    stepsByStageId,
    stepsByOptionId,
    talent.assigned_options || {}
  );
  const totalProcesses = Math.max(templateProcesses, actionRecs.length);
  const completedProcesses = actionRecs.filter(isProcessCompleted).length;

  const pendingApprovals = actionRecs.filter(
    (r) => PENDING_SUBMISSION_STATUSES.has(r.submission_status) && r.approval_status !== 'not_required'
  ).length;

  const rejectedCount = actionRecs.filter(
    (r) => REJECTED_STATUSES.has(r.submission_status) || REJECTED_STATUSES.has(r.approval_status)
  ).length;

  const activeActions = activeStage
    ? (actionByStageId.get(Number(activeStage.id)) || [])
    : actionRecs;

  const currentProcessRec =
    activeActions.find((a) => !isProcessCompleted(a)) ||
    actionRecs.find((a) => !isProcessCompleted(a)) ||
    null;

  const completionPercentage =
    totalProcesses > 0
      ? Math.min(100, Math.round((completedProcesses / totalProcesses) * 100))
      : totalSteps > 0
        ? Math.min(100, Math.round((completedSteps / totalSteps) * 100))
        : 0;

  let lastActivityAt = talent.updated_at || talent.created_at || null;
  let lastActivityTitle = null;
  for (const r of records) {
    const dt = r.updated_at || r.created_at;
    if (dt && (!lastActivityAt || new Date(dt) > new Date(lastActivityAt))) {
      lastActivityAt = dt;
      lastActivityTitle = r.title;
    }
  }

  let workflowStatus = 'not_started';
  if (!talent.workflow_id || totalSteps === 0) {
    workflowStatus = 'not_started';
  } else if (
    (totalProcesses > 0 && completedProcesses >= totalProcesses && completedSteps >= totalSteps) ||
    (totalSteps > 0 && completedSteps >= totalSteps)
  ) {
    workflowStatus = 'completed';
  } else if (rejectedCount > 0) {
    workflowStatus = 'rejected';
  } else if (pendingApprovals > 0) {
    workflowStatus = 'pending_approval';
  } else {
    const hasActivity = actionRecs.some(
      (a) =>
        a.submission_status !== 'assigned' ||
        a.status === 'in_progress' ||
        a.status === 'completed'
    );
    workflowStatus = hasActivity || completedSteps > 0 ? 'in_progress' : 'not_started';
  }

  return {
    total_steps: totalSteps,
    completed_steps: completedSteps,
    total_processes: totalProcesses,
    completed_processes: completedProcesses,
    completion_percentage: completionPercentage,
    pending_approvals: pendingApprovals,
    rejected_count: rejectedCount,
    current_step: activeStage?.name || talent.current_stage?.name || null,
    current_process: currentProcessRec?.title || null,
    last_activity_at: lastActivityAt,
    last_activity_title: lastActivityTitle,
    workflow_status: workflowStatus,
  };
}

// GET /api/talent-workflows
router.get('/', async (req, res) => {
  try {
    const { agent_id, workflow_id, status_filter = 'all', search = '' } = req.query;

    const talentWhere = {};
    if (workflow_id) talentWhere.workflow_id = Number(workflow_id);
    if (agent_id) {
      const aid = Number(agent_id);
      const [agentStages, agentRecs] = await Promise.all([
        Stage.findAll({ where: { agent_id: aid }, attributes: ['phase_id'] }),
        TalentRecord.findAll({ where: { assigned_to: aid }, attributes: ['talent_id'] }),
      ]);
      const phaseIds = [...new Set(agentStages.map((s) => s.phase_id).filter(Boolean))];
      const agentPhases = phaseIds.length
        ? await Phase.findAll({ where: { id: phaseIds }, attributes: ['workflow_id'] })
        : [];
      const agentWorkflowIds = [...new Set(agentPhases.map((p) => p.workflow_id).filter(Boolean))];
      const agentRecordTalentIds = [...new Set(agentRecs.map((r) => r.talent_id).filter(Boolean))];

      const orConds = [{ agent_id: aid }];
      if (agentWorkflowIds.length > 0) orConds.push({ workflow_id: { [Op.in]: agentWorkflowIds } });
      if (agentRecordTalentIds.length > 0) orConds.push({ id: { [Op.in]: agentRecordTalentIds } });
      talentWhere[Op.or] = orConds;
    }

    const talents = await Talent.findAll({
      where: talentWhere,
      include: [
        { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'] },
        { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
        { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
        { model: Stage, as: 'current_stage', attributes: ['id', 'name', 'sort_order'] },
      ],
      order: [['updated_at', 'DESC'], ['id', 'DESC']],
    });

    const talentIds = talents.map((t) => t.id);
    const workflowIds = [...new Set(talents.map((t) => t.workflow_id).filter(Boolean))];

    const [allRecords, phases] = await Promise.all([
      talentIds.length
        ? TalentRecord.findAll({
            where: {
              talent_id: talentIds,
              record_type: { [Op.in]: ['workflow_action', 'task', 'activity'] },
            },
            order: [['sort_order', 'ASC'], ['id', 'ASC']],
          })
        : [],
      workflowIds.length
        ? Phase.findAll({ where: { workflow_id: workflowIds }, order: [['sort_order', 'ASC'], ['id', 'ASC']] })
        : [],
    ]);

    const phaseIds = phases.map((p) => p.id);
    const phasesById = new Map(phases.map((p) => [Number(p.id), p]));

    const parentStages = phaseIds.length
      ? await Stage.findAll({
          where: { phase_id: phaseIds, parent_id: null },
          include: [{ model: Stage, as: 'options' }],
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        })
      : [];

    const allStageIds = [];
    const stagesByWorkflowId = new Map();
    for (const st of parentStages) {
      allStageIds.push(st.id);
      (st.options || []).forEach((o) => allStageIds.push(o.id));
      const phase = phasesById.get(Number(st.phase_id));
      const wfId = phase?.workflow_id;
      if (wfId) {
        if (!stagesByWorkflowId.has(Number(wfId))) stagesByWorkflowId.set(Number(wfId), []);
        stagesByWorkflowId.get(Number(wfId)).push(st);
      }
    }

    const steps = allStageIds.length
      ? await Step.findAll({
          where: { [Op.or]: [{ stage_id: allStageIds }, { option_id: allStageIds }] },
          attributes: ['id', 'stage_id', 'option_id'],
        })
      : [];

    const stepsByStageId = new Map();
    const stepsByOptionId = new Map();
    for (const s of steps) {
      if (s.option_id) {
        if (!stepsByOptionId.has(Number(s.option_id))) stepsByOptionId.set(Number(s.option_id), []);
        stepsByOptionId.get(Number(s.option_id)).push(s);
      } else {
        if (!stepsByStageId.has(Number(s.stage_id))) stepsByStageId.set(Number(s.stage_id), []);
        stepsByStageId.get(Number(s.stage_id)).push(s);
      }
    }

    const recordsByTalentId = new Map();
    for (const r of allRecords) {
      if (!recordsByTalentId.has(Number(r.talent_id))) recordsByTalentId.set(Number(r.talent_id), []);
      recordsByTalentId.get(Number(r.talent_id)).push(r);
    }

    const stats = {
      all: talents.length,
      not_started: 0,
      in_progress: 0,
      pending_approval: 0,
      rejected: 0,
      completed: 0,
    };

    const baseUrl = getBaseUrl(req);
    const rows = talents.map((t) => {
      const json = t.toJSON();
      const recs = recordsByTalentId.get(Number(t.id)) || [];
      const wfStages = t.workflow_id ? (stagesByWorkflowId.get(Number(t.workflow_id)) || []) : [];
      const summary = computeTalentWorkflowSummary(json, recs, wfStages, stepsByStageId, stepsByOptionId);

      if (stats[summary.workflow_status] !== undefined) {
        stats[summary.workflow_status] += 1;
      }

      const profilePhotoUrl = json.profile_photo
        ? (/^https?:\/\//i.test(json.profile_photo) ? json.profile_photo : `${baseUrl}/storage/${json.profile_photo}`)
        : null;

      return {
        id: json.id,
        ref_id: encodeTalentRef(json.id),
        full_name: json.full_name,
        first_name: json.first_name,
        last_name: json.last_name,
        email: json.email,
        type: json.type,
        division: json.division,
        location: json.location,
        profile_photo_url: profilePhotoUrl,
        agent: json.agent || null,
        workflow: json.workflow || null,
        current_phase: json.current_phase || null,
        current_stage: json.current_stage || null,
        ...summary,
      };
    });

    const q = String(search || '').trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (status_filter && status_filter !== 'all' && row.workflow_status !== status_filter) {
        return false;
      }
      if (q) {
        const haystack = [
          row.full_name,
          row.email,
          row.workflow?.name,
          row.current_step,
          row.current_process,
          row.agent ? `${row.agent.first_name} ${row.agent.last_name}` : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    res.json({ talents: filtered, stats });
  } catch (err) {
    console.error('GET /api/talent-workflows error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/talent-workflows/:talentRef
router.get('/:talentRef', async (req, res) => {
  try {
    const talentId = decodeTalentRef(req.params.talentRef);
    if (!talentId) {
      return res.status(400).json({ message: 'Invalid workflow reference.' });
    }

    const talent = await Talent.findByPk(talentId, {
      include: [
        { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'] },
        { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'description', 'status'] },
        { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
        { model: Stage, as: 'current_stage', attributes: ['id', 'name', 'sort_order'] },
      ],
    });
    if (!talent) {
      return res.status(404).json({ message: 'Talent not found.' });
    }

    const baseUrl = getBaseUrl(req);
    const [records, audits, tree] = await Promise.all([
      TalentRecord.findAll({
        where: { talent_id: talent.id },
        include: [
          { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
        ],
        order: [['sort_order', 'ASC'], ['created_at', 'DESC'], ['id', 'ASC']],
      }),
      TalentRecordAudit.findAll({
        where: { talent_id: talent.id },
        order: [['created_at', 'DESC'], ['id', 'DESC']],
        limit: 100,
      }),
      talent.workflow_id
        ? buildWorkflowListTree({
            workflow_id: talent.workflow_id,
            status: 'all',
            baseUrl,
            talent_id: talent.id,
            talent_name: [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim() || talent.full_name,
            syncTasks: false,
          })
        : Promise.resolve([]),
    ]);

    const auditsByRecordId = new Map();
    for (const a of audits) {
      const json = a.toJSON();
      if (!auditsByRecordId.has(Number(json.record_id))) auditsByRecordId.set(Number(json.record_id), []);
      auditsByRecordId.get(Number(json.record_id)).push(json);
    }

    const workflowTree = tree[0] || null;
    let totalSteps = 0;
    let completedSteps = 0;
    let totalProcesses = 0;
    let completedProcesses = 0;
    let pendingApprovals = 0;
    let rejectedCount = 0;
    let currentStepName = null;
    let currentProcessName = null;

    if (workflowTree) {
      for (const phase of workflowTree.phases || []) {
        for (const stage of phase.stages || []) {
          totalSteps += 1;
          if (stage.journey_status === 'completed' || stage.journey_status === 'approved') {
            completedSteps += 1;
          } else if (!currentStepName && stage.journey_status !== 'locked') {
            currentStepName = stage.name;
          }

          const stageSteps = [];
          for (const opt of stage.options || []) {
            for (const grp of opt.groups || []) {
              for (const step of grp.steps || []) {
                stageSteps.push(step);
              }
            }
          }
          const stageHasAgentApproval = stageSteps.some(
            (s) => s.type === 'agent_approval' || s.type === 'mark_attendance'
          );

          for (const step of stageSteps) {
            totalProcesses += 1;
            const rec = step.record;
            if (rec) {
              step.record = {
                ...rec,
                audits: auditsByRecordId.get(Number(rec.id)) || [],
              };
              if (isProcessCompleted(rec)) {
                completedProcesses += 1;
              } else {
                if (!currentProcessName && stage.journey_status !== 'locked') {
                  currentProcessName = step.title;
                }
                const isDelegated =
                  stageHasAgentApproval && step.type !== 'agent_approval' && step.type !== 'mark_attendance';
                if (!isDelegated && PENDING_SUBMISSION_STATUSES.has(rec.submission_status) && rec.approval_status !== 'not_required') {
                  pendingApprovals += 1;
                }
                if (REJECTED_STATUSES.has(rec.submission_status) || REJECTED_STATUSES.has(rec.approval_status)) {
                  rejectedCount += 1;
                }
              }
            } else if (!currentProcessName && stage.journey_status !== 'locked') {
              currentProcessName = step.title;
            }
          }
        }
      }
    }

    const completionPercentage =
      totalProcesses > 0
        ? Math.min(100, Math.round((completedProcesses / totalProcesses) * 100))
        : totalSteps > 0
          ? Math.min(100, Math.round((completedSteps / totalSteps) * 100))
          : 0;

    let workflowStatus = 'not_started';
    if (!talent.workflow_id || totalSteps === 0) {
      workflowStatus = 'not_started';
    } else if (
      (totalProcesses > 0 && completedProcesses >= totalProcesses && completedSteps >= totalSteps) ||
      (totalSteps > 0 && completedSteps >= totalSteps)
    ) {
      workflowStatus = 'completed';
    } else if (rejectedCount > 0) {
      workflowStatus = 'rejected';
    } else if (pendingApprovals > 0) {
      workflowStatus = 'pending_approval';
    } else if (completedProcesses > 0 || completedSteps > 0 || records.some((r) => r.record_type === 'workflow_action' && r.submission_status !== 'assigned')) {
      workflowStatus = 'in_progress';
    }

    const activities = [
      ...records
        .filter((r) => r.record_type === 'activity')
        .map((r) => ({
          id: `act-${r.id}`,
          type: 'activity',
          title: r.title,
          description: r.description,
          tag: r.metadata?.tag || 'Activity',
          actor_name: null,
          created_at: r.created_at,
        })),
      ...audits.map((a) => ({
        id: `audit-${a.id}`,
        type: 'audit',
        title: `${a.action.replace(/_/g, ' ')}`,
        description: a.comment,
        tag: a.actor_type,
        actor_name: a.actor_name || a.actor_type,
        record_id: a.record_id,
        previous_submission_status: a.previous_submission_status,
        new_submission_status: a.new_submission_status,
        created_at: a.created_at,
      })),
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const talentJson = talent.toJSON();
    delete talentJson.password;
    talentJson.ref_id = encodeTalentRef(talentJson.id);
    talentJson.profile_photo_url = talentJson.profile_photo
      ? (/^https?:\/\//i.test(talentJson.profile_photo) ? talentJson.profile_photo : `${baseUrl}/storage/${talentJson.profile_photo}`)
      : null;

    res.json({
      talent: talentJson,
      summary: {
        total_steps: totalSteps,
        completed_steps: completedSteps,
        total_processes: totalProcesses,
        completed_processes: completedProcesses,
        completion_percentage: completionPercentage,
        pending_approvals: pendingApprovals,
        rejected_count: rejectedCount,
        current_step: currentStepName || talentJson.current_stage?.name || null,
        current_process: currentProcessName,
        workflow_status: workflowStatus,
      },
      workflow: workflowTree,
      activities: activities.slice(0, 100),
    });
  } catch (err) {
    console.error('GET /api/talent-workflows/:talentId error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
