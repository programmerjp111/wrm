import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatTile from '../../components/common/StatTile';
import Badge from '../../components/common/Badge';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import AdminActionModal from '../talent/AdminActionModal';
import { useAuth } from '../../context/AuthContext';
import { useWorkflowSocket } from '../../context/SocketContext';
import { talentFullName } from '../../utils/talent';

const STATUS_TONE = {
  assigned: 'secondary',
  in_progress: 'primary',
  submitted: 'info',
  pending_approval: 'warning',
  resubmitted: 'warning',
  approved: 'success',
  rejected: 'danger',
  changes_requested: 'warning',
  cancelled: 'muted',
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function WorkflowApprovals() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';

  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    totalAssignedTalents: 0,
    pendingApprovals: 0,
    approvedSubmissions: 0,
    rejectedSubmissions: 0,
    changesRequested: 0,
    overdueSubmissions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [talents, setTalents] = useState([]);
  const [workflows, setWorkflows] = useState([]);

  const [filters, setFilters] = useState({
    talent_id: '',
    workflow_id: '',
    submission_status: 'pending_review',
    date_from: '',
    date_to: '',
    search: '',
  });
  const [reviewRecord, setReviewRecord] = useState(null);
  const [adminActionRecord, setAdminActionRecord] = useState(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (isAgent && user?.id) params.set('agent_id', user.id);
      if (filters.talent_id) params.set('talent_id', filters.talent_id);
      if (filters.workflow_id) params.set('workflow_id', filters.workflow_id);
      if (filters.submission_status && filters.submission_status !== 'all') {
        params.set('submission_status', filters.submission_status);
      }
      if (filters.date_from) params.set('date_from', filters.date_from);
      if (filters.date_to) params.set('date_to', filters.date_to);
      if (filters.search.trim()) params.set('search', filters.search.trim());

      const res = await fetch(`/api/workflow-approvals?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      console.error('Failed to load workflow approvals:', err);
    } finally {
      setLoading(false);
    }
  }, [isAgent, user?.id, filters]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  useWorkflowSocket(() => {
    loadApprovals();
  });

  useEffect(() => {
    const talentsPromise =
      isAgent && user?.id
        ? fetch(`/api/talent-workflows?agent_id=${user.id}`)
            .then((r) => (r.ok ? r.json() : { talents: [] }))
            .then((d) => (Array.isArray(d?.talents) ? d.talents : []))
            .catch(() => [])
        : fetch('/api/talents')
            .then((r) => (r.ok ? r.json() : []))
            .then((rows) => (Array.isArray(rows) ? rows : []))
            .catch(() => []);

    Promise.all([
      talentsPromise,
      fetch('/api/workflows').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([tList, wRows]) => {
      setTalents(tList);
      setWorkflows(Array.isArray(wRows) ? wRows : []);
    });
  }, [isAgent, user?.id]);

  return (
    <div>
      <PageHeader
        title="Workflow Approvals"
        description="Review talent workflow submissions, approve completions, request changes, or reject with remarks."
      />

      <div className="row g-4 mb-6">
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Assigned Talents" value={stats.totalAssignedTalents} tone="primary" />
        </div>
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Pending Review" value={stats.pendingApprovals} tone="warning" />
        </div>
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Approved" value={stats.approvedSubmissions} tone="success" />
        </div>
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Rejected" value={stats.rejectedSubmissions} tone="danger" />
        </div>
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Changes Req." value={stats.changesRequested} tone="info" />
        </div>
        <div className="col-sm-6 col-lg-2">
          <StatTile label="Overdue" value={stats.overdueSubmissions} tone="danger" />
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-2">
              <select
                className="form-select form-select-sm"
                value={filters.talent_id}
                onChange={(e) => setFilters((f) => ({ ...f, talent_id: e.target.value }))}
              >
                <option value="">All talents</option>
                {talents.map((t) => (
                  <option key={t.id} value={t.id}>{talentFullName(t)}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select
                className="form-select form-select-sm"
                value={filters.workflow_id}
                onChange={(e) => setFilters((f) => ({ ...f, workflow_id: e.target.value }))}
              >
                <option value="">All workflows</option>
                {workflows.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select
                className="form-select form-select-sm"
                value={filters.submission_status}
                onChange={(e) => setFilters((f) => ({ ...f, submission_status: e.target.value }))}
              >
                <option value="all">All statuses</option>
                <option value="pending_review">Pending Review</option>
                <option value="agent_action">Agent Actions</option>
                <option value="waiting">Waiting</option>
                <option value="assigned">Assigned</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="resubmitted">Resubmitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="changes_requested">Changes Requested</option>
              </select>
            </div>
            <div className="col-md-2">
              <input
                type="date"
                className="form-control form-control-sm"
                value={filters.date_from}
                onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <input
                type="date"
                className="form-control form-control-sm"
                value={filters.date_to}
                onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <input
                className="form-control form-control-sm"
                placeholder="Search action…"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center text-muted py-5">Loading submissions…</div>
          ) : submissions.length === 0 ? (
            <div className="text-center text-muted py-5">No workflow submissions match the current filters.</div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-4">
                <thead>
                  <tr className="text-start text-muted fw-bold fs-7 text-uppercase">
                    <th>Talent</th>
                    <th>Workflow / Stage</th>
                    <th>Task / Action</th>
                    <th>Submitted</th>
                    <th>Submission Status</th>
                    <th>Approval Status</th>
                    <th>Agent</th>
                    <th className="text-end">Review</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => {
                    const stageOrAssignee = s.stage?.agent || s.assignee || s.talent?.agent;
                    const agentName = stageOrAssignee
                      ? `${stageOrAssignee.first_name || ''} ${stageOrAssignee.last_name || ''}`.trim() || stageOrAssignee.email
                      : 'Unassigned';

                    const isAttendanceStep = s.step_type === 'mark_attendance' || s.step?.type === 'mark_attendance';
                    const isAssignAgentStep = s.step_type === 'assign_agent' || s.step?.type === 'assign_agent';
                    const isAgentApprovalStep = s.step_type === 'agent_approval' || s.step?.type === 'agent_approval';
                    const isAgentOwnedStep = s.is_admin_step && (isAttendanceStep || isAssignAgentStep || isAgentApprovalStep || s.step_actor === 'agent');
                    const isReviewAction = s.admin_action_type
                      ? s.admin_action_type === 'review_approval'
                      : (isAgentApprovalStep
                        || (!isAgentOwnedStep && ['submitted', 'pending_approval', 'resubmitted'].includes(s.submission_status)));
                    const adminActionable = s.admin_actionable !== undefined
                      ? s.admin_actionable
                      : (s.admin_action_required !== undefined
                        ? s.admin_action_required
                        : (isReviewAction
                          || (isAgentOwnedStep && s.approval_status !== 'approved' && s.status !== 'completed')));
                    const actionLabel = s.admin_action_label
                      || (isAttendanceStep
                        ? 'Mark Attendance'
                        : isAssignAgentStep
                          ? 'Assign / Complete'
                          : isReviewAction
                            ? 'Review & Approve'
                            : 'Open');

                    return (
                      <tr key={s.id}>
                        <td>
                          <span
                            className="fw-semibold text-primary cursor-pointer"
                            role="button"
                            onClick={() => s.talent?.workflow_ref && navigate(`/talents-journey/${s.talent.workflow_ref}`)}
                          >
                            {s.talent ? talentFullName(s.talent, '—') : '—'}
                          </span>
                        </td>
                        <td>
                          <div className="text-dark fs-7">{s.workflow?.name || s.talent?.workflow?.name || '—'}</div>
                          <div className="text-muted fs-8">{s.stage?.name || s.metadata?.stage_name || ''}</div>
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">{s.title}</div>
                          {(s.step?.group_name || s.metadata?.group_name) && (
                            <div className="text-muted fs-8">{s.step?.group_name || s.metadata?.group_name}</div>
                          )}
                          {s.locked && s.blocked_by_step && (
                            <div className="text-warning fs-8">
                              Blocked — complete "{s.blocked_by_step.title}" first
                            </div>
                          )}
                        </td>
                        <td>{formatDate(s.submitted_at)}</td>
                        <td>
                          <Badge tone={STATUS_TONE[s.submission_status] || 'secondary'}>
                            {s.submission_status?.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td>
                          <Badge tone={STATUS_TONE[s.approval_status] || 'secondary'}>
                            {s.approval_status?.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td>{agentName}</td>
                        <td className="text-end">
                          {adminActionable ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-light-primary"
                              onClick={() => {
                                if (isReviewAction) {
                                  setReviewRecord(s);
                                } else {
                                  setAdminActionRecord(s);
                                }
                              }}
                            >
                              {actionLabel}
                            </button>
                          ) : (
                            <span className="text-muted fs-8">
                              {s.approval_status === 'approved' || s.status === 'completed'
                                ? 'Completed'
                                : s.locked && s.blocked_by_step
                                  ? `Blocked — complete "${s.blocked_by_step.title}" first`
                                  : s.waiting_on === 'talent'
                                    ? 'Waiting for Talent'
                                    : isAgentOwnedStep
                                      ? 'Waiting for Talent Submission'
                                      : 'Reviewed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => loadApprovals()}
      />

      <AdminActionModal
        open={!!adminActionRecord}
        record={adminActionRecord}
        talentId={adminActionRecord?.talent_id || adminActionRecord?.talent?.id}
        actionType={adminActionRecord?.admin_action_type}
        onClose={() => setAdminActionRecord(null)}
        onSaved={() => loadApprovals()}
      />
    </div>
  );
}
