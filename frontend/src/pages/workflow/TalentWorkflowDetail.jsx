import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import AdminActionModal from '../talent/AdminActionModal';
import { useSocket, useWorkflowSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { toasts } from '../../utils/toasts';
import { talentFullName } from '../../utils/talent';

const STAGE_STATUS_TONE = {
  completed: 'success',
  approved: 'success',
  in_progress: 'primary',
  pending: 'warning',
  locked: 'muted',
};

const PROCESS_STATUS_TONE = {
  assigned: 'secondary',
  in_progress: 'primary',
  submitted: 'info',
  pending_approval: 'warning',
  resubmitted: 'warning',
  approved: 'success',
  rejected: 'danger',
  changes_requested: 'warning',
  completed: 'success',
};

const WORKFLOW_STATUS_META = {
  not_started: { label: 'Not Started', tone: 'secondary' },
  in_progress: { label: 'In Progress', tone: 'primary' },
  pending_approval: { label: 'Pending Approval', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  completed: { label: 'Completed', tone: 'success' },
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function TalentWorkflowDetail() {
  const { talentRef } = useParams();
  const navigate = useNavigate();
  const { connected } = useSocket();
  const { auth } = useAuth();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [reviewRecord, setReviewRecord] = useState(null);
  const [adminActionRecord, setAdminActionRecord] = useState(null);
  const [expandedAudits, setExpandedAudits] = useState({});
  const [collapsedSteps, setCollapsedSteps] = useState({});
  const [syncing, setSyncing] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!talentRef) return;
    try {
      const res = await fetch(`/api/talent-workflows/${encodeURIComponent(talentRef)}`);
      if (!res.ok) throw new Error('Failed to load talent workflow');
      const json = await res.json();
      setData(json);
      setCollapsedSteps((prev) => {
        const next = { ...prev };
        for (const phase of json?.workflow?.phases || []) {
          for (const st of phase.stages || []) {
            if (next[st.id] === undefined) {
              next[st.id] = st.journey_status !== 'in_progress';
            }
          }
        }
        return next;
      });
    } catch (err) {
      console.error('Error loading talent workflow detail:', err);
    } finally {
      setLoading(false);
    }
  }, [talentRef]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useWorkflowSocket((_event, payload) => {
    const activeTalentId = data?.talent?.id;
    if (!payload?.talent_id || (activeTalentId && Number(payload.talent_id) === Number(activeTalentId))) {
      loadDetail();
    }
  });

  async function handleSyncWorkflow() {
    if (!data?.talent?.id) return;
    setSyncing(true);
    try {
      const res = await fetch(`/api/talents/${data.talent.id}/records/sync-journey`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to sync workflow');
      toasts.success('Workflow synchronized.');
      await loadDetail();
    } catch (err) {
      toasts.error(err.message);
    } finally {
      setSyncing(false);
    }
  }

  function toggleStep(stageId) {
    setCollapsedSteps((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  }

  function toggleAudits(recordId) {
    setExpandedAudits((prev) => ({ ...prev, [recordId]: !prev[recordId] }));
  }

  if (loading) {
    return <div className="text-center text-muted py-5">Loading talent workflow…</div>;
  }

  if (!data?.talent) {
    return (
      <div className="card">
        <div className="card-body text-center py-5">
          <div className="text-muted mb-3">Talent workflow not found.</div>
          <button type="button" className="btn btn-sm btn-light" onClick={() => navigate('/talents-journey')}>
            Back to Talents Journey
          </button>
        </div>
      </div>
    );
  }

  const { talent, summary, workflow, activities = [] } = data;
  const wfStatusMeta = WORKFLOW_STATUS_META[summary.workflow_status] || WORKFLOW_STATUS_META.not_started;
  const displayName = talentFullName(talent);

  return (
    <div>
      <PageHeader
        title={`${displayName} — Journey`}
        description={workflow ? `${workflow.name} · ${summary.completed_processes} of ${summary.total_processes} processes completed` : 'No workflow assigned'}
        actions={
          <div className="d-flex align-items-center gap-2">
            <span className={`badge ${connected ? 'badge-light-success' : 'badge-light-secondary'}`}>
              {connected ? 'Live' : 'Offline'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={() => navigate('/talents-journey')}
            >
              All Talents Journey
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light-primary"
              onClick={() => navigate(`/talent/${talentRef || talent.id}`)}
            >
              Talent Profile
            </button>
          </div>
        }
      />

      {/* Summary Banner */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-4">
            <div className="d-flex align-items-center gap-3">
              <Avatar name={displayName} src={talent.profile_photo_url} size={52} />
              <div>
                <div className="d-flex align-items-center gap-2">
                  <h4 className="fw-bold mb-0 text-dark">{displayName}</h4>
                  <Badge tone={wfStatusMeta.tone}>{wfStatusMeta.label}</Badge>
                </div>
                <div className="text-muted fs-7">
                  {talent.email} · {talent.type}{talent.division ? ` · ${talent.division}` : ''}
                </div>
                {talent.agent && (
                  <div className="text-muted fs-8">
                    Assigned Agent: {`${talent.agent.first_name || ''} ${talent.agent.last_name || ''}`.trim()}
                  </div>
                )}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-6">
              <div>
                <div className="text-muted fs-8">Steps</div>
                <div className="fw-bold fs-5 text-dark">{summary.completed_steps} / {summary.total_steps}</div>
              </div>
              <div>
                <div className="text-muted fs-8">Processes</div>
                <div className="fw-bold fs-5 text-dark">{summary.completed_processes} / {summary.total_processes}</div>
              </div>
              <div>
                <div className="text-muted fs-8">Pending Approvals</div>
                <div className="fw-bold fs-5 text-warning">{summary.pending_approvals}</div>
              </div>
              <div style={{ minWidth: 160 }}>
                <div className="d-flex justify-content-between fs-8 mb-1">
                  <span className="text-muted">Overall Progress</span>
                  <span className="fw-bold text-dark">{summary.completion_percentage}%</span>
                </div>
                <div className="progress" style={{ height: 8 }}>
                  <div
                    className={`progress-bar ${summary.completion_percentage === 100 ? 'bg-success' : 'bg-primary'}`}
                    style={{ width: `${summary.completion_percentage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-6">
        {/* Main Workflow -> Phase -> Step -> Process Timeline */}
        <div className="col-lg-8">
          {!workflow ? (
            <div className="card">
              <div className="card-body text-center py-5 text-muted">
                No workflow is assigned to this talent yet.
              </div>
            </div>
          ) : (workflow.phases || []).length === 0 ? (
            <div className="card">
              <div className="card-body text-center py-5 text-muted">
                The assigned workflow has no phases configured.
              </div>
            </div>
          ) : (
            <div className="d-flex flex-column gap-5">
              {workflow.phases.map((phase, pIdx) => {
                const stages = phase.stages || [];
                const completedStages = stages.filter((s) => s.journey_status === 'completed' || s.journey_status === 'approved').length;
                const phasePct = stages.length > 0 ? Math.round((completedStages / stages.length) * 100) : 0;

                return (
                  <div key={phase.id} className="card">
                    <div className="card-header d-flex align-items-center justify-content-between flex-wrap gap-3">
                      <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-dark text-white">Phase {pIdx + 1}</span>
                        <h4 className="card-title fw-bold mb-0">{phase.name}</h4>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <span className="text-muted fs-8">{completedStages} / {stages.length} steps</span>
                        <div className="progress" style={{ width: 100, height: 6 }}>
                          <div className="progress-bar bg-success" style={{ width: `${phasePct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="card-body d-flex flex-column gap-4">
                      {stages.length === 0 ? (
                        <div className="text-muted fs-7">No steps in this phase.</div>
                      ) : (
                        stages.map((stage, sIdx) => {
                          const stageTone = STAGE_STATUS_TONE[stage.journey_status] || 'secondary';
                          const allProcesses = [];
                          (stage.options || []).forEach((opt) => {
                            (opt.groups || []).forEach((grp) => {
                              (grp.steps || []).forEach((proc) => {
                                allProcesses.push({
                                  ...proc,
                                  optionName: opt.name,
                                  optionAgent: opt.agent || stage.agent || null,
                                  groupName: grp.name,
                                });
                              });
                            });
                          });

                          const stageSubmissionSource =
                            allProcesses.find(
                              (p) =>
                                ['sign_document', 'upload_files', 'complete_quiz', 'talent_confirmation'].includes(p.type) &&
                                p.record &&
                                (p.record.file_name || (p.record.submission_data && Object.keys(p.record.submission_data).length > 0))
                            )?.record || null;

                          const groupedSections = [];
                          const groupMap = new Map();
                          allProcesses.forEach((proc) => {
                            const gKey = proc.groupName || '__UNGROUPED__';
                            if (!groupMap.has(gKey)) {
                              const entry = { name: proc.groupName || null, items: [] };
                              groupMap.set(gKey, entry);
                              groupedSections.push(entry);
                            }
                            groupMap.get(gKey).items.push(proc);
                          });

                          const isCollapsed = Boolean(collapsedSteps[stage.id]);
                          return (
                            <div key={stage.id} className="border rounded-3 overflow-hidden">
                              <div
                                className="px-4 py-3 bg-light border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2 cursor-pointer"
                                role="button"
                                onClick={() => toggleStep(stage.id)}
                              >
                                <div className="d-flex align-items-center gap-2">
                                  <span className="badge bg-white text-dark border">Step {sIdx + 1}</span>
                                  <span className="fw-bold text-dark">{stage.name}</span>
                                  <Badge tone={stageTone}>
                                    {(stage.journey_status || 'locked').replace('_', ' ')}
                                  </Badge>
                                  {stage.agent?.name && (
                                    <span className="badge badge-light-primary fs-8">
                                      Agent: {stage.agent.name}
                                    </span>
                                  )}
                                  <span className="text-muted fs-8">({allProcesses.length})</span>
                                </div>
                                <div className="d-flex align-items-center gap-3">
                                  <span className="text-muted fs-8">
                                    {stage.start_date ? `Started ${formatDate(stage.start_date)}` : 'Locked'}
                                    {stage.completed_at ? ` · Completed ${formatDate(stage.completed_at)}` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    className="btn btn-icon btn-sm btn-white border"
                                    title={isCollapsed ? 'Expand' : 'Collapse'}
                                    aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleStep(stage.id);
                                    }}
                                  >
                                    <svg
                                      width="14"
                                      height="14"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      style={{
                                        transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                                        transition: 'transform 0.15s ease',
                                      }}
                                    >
                                      <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                  </button>
                                </div>
                              </div>

                              {!isCollapsed && (
                              <div className="p-3 d-flex flex-column gap-4">
                                {allProcesses.length === 0 ? (
                                  <div className="text-muted fs-8 px-2">No processes configured for this step.</div>
                                ) : (
                                  groupedSections.map((grp, grpIdx) => {
                                    const completedInGroup = grp.items.filter(
                                      (p) =>
                                        p.record?.approval_status === 'approved' ||
                                        p.record?.approval_status === 'not_required' ||
                                        p.record?.status === 'completed'
                                    ).length;

                                    return (
                                      <div
                                        key={grp.name || `group-${grpIdx}`}
                                        className={grp.name ? 'border rounded-3 bg-light bg-opacity-50 p-3 d-flex flex-column gap-3' : 'd-flex flex-column gap-3'}
                                      >
                                        {grp.name && (
                                          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 border-bottom">
                                            <div className="fw-bold text-dark fs-7">{grp.name}</div>
                                            <span className="badge bg-white text-muted border fs-8">
                                              {completedInGroup} / {grp.items.length} completed
                                            </span>
                                          </div>
                                        )}

                                        {grp.items.map((proc, procIdx) => {
                                          const rec = proc.record;
                                          const isAgentProc = proc.actor === 'agent' || proc.type === 'agent_approval';
                                          const isMarkAttendance = proc.type === 'mark_attendance';
                                          const isAssignAgent = proc.type === 'assign_agent';
                                          const isProvideAccess = proc.type === 'provide_access';
                                          const isAgentApproval = proc.type === 'agent_approval';
                                          const isViewResources = proc.type === 'view_resources';
                                          const isCompletableAgentStep = isAgentProc && !isMarkAttendance && !isAssignAgent && !isAgentApproval;
                                          const requiresApproval = rec
                                            ? rec.approval_status !== 'not_required'
                                            : Boolean(proc.settings?.needsAgentApproval ?? proc.settings?.requireAgentApproval ?? !['view_content', 'provide_access', 'view_resources', 'calendly', 'vimeo'].includes(proc.type));

                                          const procStatus = rec?.submission_status || (stage.journey_status === 'locked' ? 'locked' : 'assigned');
                                          const procTone = PROCESS_STATUS_TONE[procStatus] || 'secondary';
                                          const accessFields =
                                            (Array.isArray(rec?.submission_data?.accessFields) && rec.submission_data.accessFields) ||
                                            (Array.isArray(proc.settings?.accessFields) && proc.settings.accessFields) ||
                                            [];
                                          const hasProvidedAccessValues = accessFields.some((f) => String(f?.value || '').trim() !== '');
                                          const adminAttachments = Array.isArray(rec?.metadata?.attachments)
                                            ? rec.metadata.attachments
                                            : (Array.isArray(rec?.admin_files) ? rec.admin_files : []);
                                          const isStepCompleteInGroup = (item) => {
                                            const r = item?.record;
                                            if (!r) return false;
                                            if (r.approval_status === 'approved' || r.status === 'completed') return true;
                                            if (['calendly', 'view_content', 'provide_access', 'view_resources', 'vimeo'].includes(item.type)) {
                                              return r.submission_status === 'submitted' || r.submission_status === 'approved';
                                            }
                                            // Submission whose approval is delegated to the immediately following agent_approval step
                                            const itemIdxInGroup = grp.items.findIndex((other) => other.id === item.id);
                                            const nextItemInGroup = itemIdxInGroup >= 0 ? grp.items[itemIdxInGroup + 1] : null;
                                            if (
                                              ['sign_document', 'upload_files', 'complete_quiz', 'talent_confirmation'].includes(item.type)
                                              && ['submitted', 'pending_approval', 'resubmitted'].includes(r.submission_status)
                                              && nextItemInGroup?.type === 'agent_approval'
                                            ) {
                                              return true;
                                            }
                                            return false;
                                          };
                                          const isLockedInGroup =
                                            procIdx > 0 && grp.items.slice(0, procIdx).some((prev) => !isStepCompleteInGroup(prev));
                                          const isOpen = Boolean(
                                            rec &&
                                            rec.approval_status !== 'approved' &&
                                            rec.status !== 'completed' &&
                                            stage.journey_status === 'in_progress'
                                          );
                                          const isAdminActionable = isOpen && !isLockedInGroup;

                                          const needsAdminInfo =
                                            isProvideAccess &&
                                            !proc.settings?.assignValuesNow &&
                                            !hasProvidedAccessValues &&
                                            !rec?.metadata?.access_provided_at;
                                          const canProvideAccess = isAdminActionable && rec && isProvideAccess;
                                          const needsAdminUpload =
                                            isViewResources &&
                                            proc.settings?.uploadFilesNow !== true &&
                                            adminAttachments.length === 0 &&
                                            !rec?.metadata?.admin_uploaded_at;
                                          const canUploadResource = isAdminActionable && rec && isViewResources && proc.actor !== 'agent';
                                          const canMarkAttendance = isAdminActionable && rec && isMarkAttendance;
                                          const canAssignAgent = isAdminActionable && rec && isAssignAgent;
                                          const canCompleteAgentStep = isAdminActionable && rec && isCompletableAgentStep;
                                          const canActOnAgentApproval = isAdminActionable && rec && isAgentApproval;
                                          const effectiveAgent = proc.optionAgent || stage.agent || null;
                                          const effectiveAgentId =
                                            effectiveAgent?.id || stage.agent_id || rec?.assigned_to || talent?.agent_id || null;
                                          const isAssignedReviewer =
                                            !isAgent || !effectiveAgentId || Number(effectiveAgentId) === Number(user?.id);
                                          const procIdxInGroup = grp.items.findIndex((other) => other.id === proc.id);
                                          const nextProcInGroup = procIdxInGroup >= 0 ? grp.items[procIdxInGroup + 1] : null;
                                          const isDelegatedToStageApproval =
                                            !isAgentApproval && !isMarkAttendance && !isAssignAgent
                                            && nextProcInGroup?.type === 'agent_approval';
                                          const canReview =
                                            !isLockedInGroup &&
                                            !isDelegatedToStageApproval &&
                                            rec &&
                                            requiresApproval &&
                                            ['submitted', 'pending_approval', 'resubmitted'].includes(rec.submission_status);
                                          const showLockedLabel =
                                            isLockedInGroup &&
                                            rec &&
                                            stage.journey_status === 'in_progress' &&
                                            rec.approval_status !== 'approved' &&
                                            rec.status !== 'completed';
                                          const waitingForTalent =
                                            !isLockedInGroup &&
                                            rec &&
                                            !isAgentProc &&
                                            !canReview &&
                                            !canProvideAccess &&
                                            !canUploadResource &&
                                            rec.approval_status !== 'approved' &&
                                            rec.status !== 'completed' &&
                                            !(
                                              isDelegatedToStageApproval
                                              && ['submitted', 'pending_approval', 'resubmitted'].includes(rec.submission_status)
                                            );
                                          const canViewOnly =
                                            rec &&
                                            !requiresApproval &&
                                            !isDelegatedToStageApproval &&
                                            (rec.file_name || (rec.submission_data && Object.keys(rec.submission_data).length > 0));
                                          const audits = rec?.audits || [];

                                          return (
                                            <div key={proc.id} className="p-3 rounded border bg-white">
                                              <div className="d-flex align-items-start justify-content-between flex-wrap gap-3">
                                                <div>
                                                  <div className="d-flex align-items-center gap-2 flex-wrap">
                                                    <span className="text-muted fs-8 fw-bold">{procIdx + 1}.</span>
                                                    <span className="fw-semibold text-dark">{proc.title}</span>
                                                    <span className="badge badge-light fs-8 text-capitalize">{proc.type.replace(/_/g, ' ')}</span>
                                                    <Badge tone={procTone}>{procStatus.replace(/_/g, ' ')}</Badge>
                                                    {rec?.approval_status === 'not_required' && (
                                                      <Badge tone="secondary">Auto-completed</Badge>
                                                    )}
                                                  </div>

                                                  <div className="text-muted fs-8 mt-1">
                                                    {isAgentProc ? 'Agent Action' : 'Talent Action'}
                                                    {rec?.submitted_at ? ` · Submitted ${formatDateTime(rec.submitted_at)}` : ''}
                                                    {rec?.reviewed_at ? ` · Reviewed ${formatDateTime(rec.reviewed_at)}` : ''}
                                                  </div>

                                                  {(canMarkAttendance || canAssignAgent || canCompleteAgentStep || canActOnAgentApproval || canReview) && (
                                                    <div className="mt-2 px-2 py-1 rounded bg-light-primary text-primary fs-8">
                                                      {canMarkAttendance
                                                        ? (proc.settings?.adminPrompt || 'Agent action required: Mark talent as Attended to unlock the next step/stage.')
                                                        : canAssignAgent
                                                          ? 'Agent action required: Assign the workshop agent / session details and mark complete.'
                                                          : canActOnAgentApproval
                                                            ? (proc.settings?.adminPrompt || 'Agent approval required: Review and approve or reject.')
                                                            : canCompleteAgentStep
                                                              ? 'Agent action required: Complete this step to unlock the next step/stage.'
                                                              : (proc.settings?.adminPrompt || 'Talent submission requires agent review and approval. Approving will unlock the next step/stage.')}
                                                    </div>
                                                  )}
                                                  {needsAdminInfo && (
                                                    <div className="mt-2 px-2 py-1 rounded bg-light-warning text-warning fs-8">
                                                      Waiting for agency: provide the details below before the talent can continue.
                                                    </div>
                                                  )}
                                                  {needsAdminUpload && (
                                                    <div className="mt-2 px-2 py-1 rounded bg-light-warning text-warning fs-8">
                                                      Waiting for agency: upload the required document(s) for this talent.
                                                    </div>
                                                  )}
                                                  {!requiresApproval && !isAgentProc && !needsAdminInfo && !needsAdminUpload && (
                                                    <div className="mt-2 text-muted fs-8">
                                                      {proc.settings?.adminPrompt || 'Talent-only submission (no agent approval required).'}
                                                    </div>
                                                  )}

                                                  {isProvideAccess && accessFields.filter((f) => !/^contact$/i.test(String(f?.name || '').trim())).length > 0 && (
                                                    <div className="mt-2 p-2 px-3 rounded bg-light fs-8 d-flex flex-wrap gap-3">
                                                      {accessFields
                                                        .filter((f) => !/^contact$/i.test(String(f?.name || '').trim()))
                                                        .map((f, idx) => {
                                                        const isDateTime = /date.*time|datetime/i.test(f.name || '');
                                                        const displayVal = f.value
                                                          ? (isDateTime && !Number.isNaN(new Date(f.value).getTime()) ? formatDateTime(f.value) : f.value)
                                                          : '—';
                                                        return (
                                                          <div key={f.id || idx}>
                                                            <span className="text-muted">{f.name}: </span>
                                                            <span className="fw-semibold text-dark">{displayVal}</span>
                                                          </div>
                                                        );
                                                      })}
                                                    </div>
                                                  )}

                                                  {adminAttachments.length > 0 && (
                                                    <div className="mt-2 p-2 px-3 rounded bg-light fs-8 d-flex flex-direction-column gap-2">
                                                      <div className="text-muted fw-semibold">Documents Shared With Talent:</div>
                                                      {adminAttachments.map((f, idx) => (
                                                        <div key={f.id || idx} className="d-flex align-items-center justify-content-between gap-2">
                                                          <span className="text-dark">{f.name || f.file_name || 'Document'}</span>
                                                          {(f.url || f.file_url) && (
                                                            <a
                                                              href={f.url || f.file_url}
                                                              target="_blank"
                                                              rel="noreferrer"
                                                              className="btn btn-sm btn-light"
                                                            >
                                                              View
                                                            </a>
                                                          )}
                                                        </div>
                                                      ))}
                                                    </div>
                                                  )}

                                                  {rec?.file_name && (
                                                    <div className="mt-2 fs-8">
                                                      <span className="text-muted">Submitted File: </span>
                                                      <a
                                                        href={`/api/talents/${talent.id}/records/${rec.id}/download`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="fw-semibold text-primary"
                                                      >
                                                        {rec.file_name}
                                                      </a>
                                                    </div>
                                                  )}

                                                  {rec?.rejection_reason && (rec.submission_status === 'rejected' || rec.approval_status === 'rejected') && (
                                                    <div className="mt-2 p-2 rounded bg-light-danger text-danger fs-8">
                                                      <strong>Rejection Reason:</strong> {rec.rejection_reason}
                                                    </div>
                                                  )}
                                                  {rec?.reviewer_notes && rec.submission_status === 'changes_requested' && (
                                                    <div className="mt-2 p-2 rounded bg-light-warning text-warning fs-8">
                                                      <strong>Changes Requested:</strong> {rec.reviewer_notes}
                                                    </div>
                                                  )}
                                                  {rec?.metadata?.admin_notes && rec?.submission_status === 'approved' && (
                                                    <div className="mt-2 p-2 rounded bg-light fs-8">
                                                      <strong>Agent Notes:</strong> {rec.metadata.admin_notes}
                                                    </div>
                                                  )}
                                                </div>

                                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                                  {audits.length > 0 && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light"
                                                      onClick={() => toggleAudits(rec.id)}
                                                    >
                                                      History ({audits.length})
                                                    </button>
                                                  )}
                                                  {canProvideAccess && isAssignedReviewer && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light-primary"
                                                      onClick={() =>
                                                        setAdminActionRecord({
                                                          ...rec,
                                                          title: proc.title,
                                                          description: proc.settings?.description || proc.content || null,
                                                          step_type: rec.step_type || proc.type,
                                                          step: { ...(rec.step || {}), type: proc.type, actor: proc.actor, settings: proc.settings || {} },
                                                          settings: proc.settings || {},
                                                          talent,
                                                        })
                                                      }
                                                    >
                                                      {hasProvidedAccessValues ? 'Edit Information' : 'Provide Information'}
                                                    </button>
                                                  )}
                                                  {canUploadResource && isAssignedReviewer && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light-primary"
                                                      onClick={() =>
                                                        setAdminActionRecord({
                                                          ...rec,
                                                          title: proc.title,
                                                          description: proc.settings?.description || proc.content || null,
                                                          step_type: rec.step_type || proc.type,
                                                          step: { ...(rec.step || {}), type: proc.type, actor: proc.actor, settings: proc.settings || {} },
                                                          settings: proc.settings || {},
                                                          talent,
                                                        })
                                                      }
                                                    >
                                                      Upload Document
                                                    </button>
                                                  )}
                                                  {(canMarkAttendance || canAssignAgent || canCompleteAgentStep || canActOnAgentApproval) && isAssignedReviewer && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light-primary"
                                                      onClick={() => {
                                                        if (isAgentApproval) {
                                                          setReviewRecord({
                                                            ...rec,
                                                            title: proc.title,
                                                            description: proc.settings?.description || proc.content || null,
                                                            step_type2: rec.step_type || proc.type,
                                                            talent,
                                                            source_record: stageSubmissionSource,
                                                          });
                                                          return;
                                                        }
                                                        setAdminActionRecord({
                                                          ...rec,
                                                          title: proc.title,
                                                          description: proc.settings?.description || proc.content || null,
                                                          step_type: rec.step_type || proc.type,
                                                          step: { ...(rec.step || {}), type: proc.type, actor: proc.actor, settings: proc.settings || {} },
                                                          settings: proc.settings || {},
                                                          talent,
                                                        });
                                                      }}
                                                    >
                                                      {canMarkAttendance
                                                        ? 'Mark Attendance'
                                                        : canAssignAgent
                                                          ? 'Assign / Complete'
                                                          : isAgentApproval
                                                            ? 'Review & Approve'
                                                            : isViewResources
                                                              ? 'Upload / Mark Complete'
                                                              : 'Mark Complete'}
                                                    </button>
                                                  )}
                                                  {canReview && isAssignedReviewer && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light-primary"
                                                      onClick={() =>
                                                        setReviewRecord({
                                                          ...rec,
                                                          title: proc.title,
                                                          description: proc.settings?.description || proc.content || null,
                                                          step_type: rec.step_type || proc.type,
                                                          talent,
                                                          source_record: isAgentApproval ? stageSubmissionSource : undefined,
                                                        })
                                                      }
                                                    >
                                                      Review & Approve
                                                    </button>
                                                  )}
                                                  {((canMarkAttendance || canAssignAgent || canCompleteAgentStep || canActOnAgentApproval || canReview) && !isAssignedReviewer) && (
                                                    <span className="badge badge-light fs-8 text-muted">
                                                      Assigned to {effectiveAgent?.name || 'Stage Agent'}
                                                    </span>
                                                  )}
                                                  {showLockedLabel && (
                                                    <span className="text-muted fs-8">Locked — Waiting for previous step</span>
                                                  )}
                                                  {waitingForTalent && (
                                                    <span className="text-muted fs-8">Waiting for Talent</span>
                                                  )}
                                                  {canViewOnly && (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-light"
                                                      onClick={() => setReviewRecord({
                                                        ...rec,
                                                        title: proc.title,
                                                        description: proc.settings?.description || proc.content || null,
                                                        talent,
                                                      })}
                                                    >
                                                      View Submission
                                                    </button>
                                                  )}
                                                </div>
                                              </div>

                                              {rec && expandedAudits[rec.id] && audits.length > 0 && (
                                                <div className="mt-3 pt-2 border-top d-flex flex-column gap-2">
                                                  {audits.map((a) => (
                                                    <div key={a.id} className="p-2 rounded bg-light fs-8 d-flex justify-content-between gap-2">
                                                      <div>
                                                        <span className="fw-semibold text-capitalize">{a.action.replace(/_/g, ' ')}</span>
                                                        {a.comment && <span className="text-muted"> — {a.comment}</span>}
                                                      </div>
                                                      <span className="text-muted text-nowrap">
                                                        {a.actor_name || a.actor_type} · {formatDateTime(a.created_at)}
                                                      </span>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {workflow && (workflow.phases || []).length > 0 && summary.total_steps === 0 && (
            <div className="mt-3">
              <button
                type="button"
                className="btn btn-sm btn-light-primary"
                onClick={handleSyncWorkflow}
                disabled={syncing}
              >
                {syncing ? 'Syncing…' : 'Sync Workflow Journey'}
              </button>
            </div>
          )}
        </div>

        {/* Workflow Activity History */}
        <div className="col-lg-4">
          <div className="card">
            <div className="card-header">
              <h4 className="card-title fw-bold mb-0">Journey Activity History</h4>
            </div>
            <div className="card-body">
              {activities.length === 0 ? (
                <div className="text-muted fs-7 text-center py-4">No workflow activity recorded yet.</div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {activities.map((act) => (
                    <div key={act.id} className="pb-3 border-bottom border-secondary border-opacity-10">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <span className="fw-semibold text-dark fs-7 text-capitalize">{act.title}</span>
                        <span className="badge badge-light fs-8">{act.tag}</span>
                      </div>
                      {act.description && (
                        <div className="text-muted fs-8 mt-1">{act.description}</div>
                      )}
                      <div className="text-muted fs-8 mt-1">
                        {act.actor_name ? `${act.actor_name} · ` : ''}{formatDateTime(act.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => loadDetail()}
      />

      <AdminActionModal
        open={!!adminActionRecord}
        record={adminActionRecord}
        talentId={data?.talent?.id}
        onClose={() => setAdminActionRecord(null)}
        onSaved={() => loadDetail()}
      />
    </div>
  );
}
