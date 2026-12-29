import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import AdminActionModal from '../talent/AdminActionModal';
import { useAuth } from '../../context/AuthContext';
import { useSocket, useWorkflowSocket } from '../../context/SocketContext';
import { talentFullName } from '../../utils/talent';

const EMPTY_WORKFLOW_STATS = {
  all: 0,
  not_started: 0,
  in_progress: 0,
  pending_approval: 0,
  rejected: 0,
  completed: 0,
};

const EMPTY_APPROVAL_STATS = {
  totalAssignedTalents: 0,
  pendingApprovals: 0,
  approvedSubmissions: 0,
  rejectedSubmissions: 0,
  changesRequested: 0,
  overdueSubmissions: 0,
};

const EMPTY_ADMIN_COUNTS = {
  all: 0,
  pending: 0,
  info_required: 0,
  documents: 0,
  approvals: 0,
  attendance: 0,
  agent_actions: 0,
  blocked: 0,
  rejected: 0,
  completed: 0,
};

const OTHER_ADMIN_CATEGORIES = ['info_required', 'documents', 'attendance', 'agent_actions'];

const ADMIN_CATEGORY_META = {
  info_required: { label: 'Info required', tone: 'primary' },
  documents: { label: 'Document upload', tone: 'info' },
  attendance: { label: 'Attendance', tone: 'success' },
  agent_actions: { label: 'Agent step', tone: 'secondary' },
  approvals: { label: 'Approval', tone: 'warning' },
};

const WORKFLOW_STATUS_META = {
  not_started: { label: 'Not started', tone: 'secondary' },
  in_progress: { label: 'In progress', tone: 'primary' },
  pending_approval: { label: 'Pending approval', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  completed: { label: 'Completed', tone: 'success' },
};

const APPROVAL_STATUS_TONE = {
  assigned: 'secondary',
  in_progress: 'primary',
  submitted: 'info',
  pending_approval: 'warning',
  resubmitted: 'warning',
  approved: 'success',
  rejected: 'danger',
  changes_requested: 'warning',
};

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dueInfo(dueDate) {
  if (!dueDate) return null;
  const d = new Date(dueDate);
  if (Number.isNaN(d.getTime())) return null;
  const dayDiff = Math.round((startOfDay(d).getTime() - startOfDay(new Date()).getTime()) / 86400000);
  if (dayDiff < 0) return { text: `Overdue ${Math.abs(dayDiff)}d`, tone: 'danger' };
  if (dayDiff === 0) return { text: 'Due today', tone: 'warning' };
  if (dayDiff === 1) return { text: 'Due tomorrow', tone: 'warning' };
  if (dayDiff <= 3) return { text: `Due in ${dayDiff}d`, tone: 'warning' };
  return { text: `Due ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, tone: 'secondary' };
}

function timeAgo(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function KpiCard({ label, value, sub, icon, tone, onClick, footer }) {
  return (
    <div
      className={`card card-flush h-100 ${onClick ? 'cursor-pointer' : ''}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      style={onClick ? { cursor: 'pointer' } : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-start justify-content-between mb-4">
          <div
            className={`d-flex align-items-center justify-content-center rounded-3 bg-light-${tone}`}
            style={{ width: 44, height: 44 }}
          >
            <Icon name={icon} className={`fs-2x text-${tone}`} />
          </div>
          {footer}
        </div>
        <div className="fs-2hx fw-bold text-dark lh-1 mb-2">{value}</div>
        <div className="fs-6 fw-semibold text-gray-700 mb-1">{label}</div>
        <div className="fs-8 text-muted mt-auto">{sub}</div>
      </div>
    </div>
  );
}

function EmptyState({ icon = 'check-circle', title, description }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center py-8 px-4">
      <div className="d-flex align-items-center justify-content-center rounded-circle bg-light-success mb-3" style={{ width: 48, height: 48 }}>
        <Icon name={icon} className="fs-2x text-success" />
      </div>
      <div className="fw-semibold text-dark mb-1">{title}</div>
      {description && <div className="text-muted fs-8" style={{ maxWidth: 360 }}>{description}</div>}
    </div>
  );
}

function BarRow({ label, count, percent, tone, caption }) {
  return (
    <div className="mb-3">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="fs-7 fw-semibold text-gray-700">{label}</span>
        <span className="fs-7 fw-bold text-dark">
          {count}
          {caption ? <span className="text-muted fw-normal ms-1">{caption}</span> : null}
        </span>
      </div>
      <div className="progress" style={{ height: 6 }}>
        <div
          className={`progress-bar bg-${tone}`}
          role="progressbar"
          aria-label={`${label}: ${count}`}
          aria-valuenow={count}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const { connected } = useSocket();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failures, setFailures] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [workflowData, setWorkflowData] = useState({ stats: EMPTY_WORKFLOW_STATS, talents: [] });
  const [approvalData, setApprovalData] = useState({ stats: EMPTY_APPROVAL_STATS, submissions: [] });
  const [adminData, setAdminData] = useState({ counts: EMPTY_ADMIN_COUNTS, tasks: [] });
  const [unreadMessages, setUnreadMessages] = useState(0);

  const [reviewRecord, setReviewRecord] = useState(null);
  const [adminActionRecord, setAdminActionRecord] = useState(null);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setRefreshing(true);

    const scope = isAgent && user?.id ? `agent_id=${encodeURIComponent(user.id)}` : '';
    const withScope = (path) => {
      if (!scope) return path;
      return `${path}${path.includes('?') ? '&' : '?'}${scope}`;
    };

    const [wfRes, apprRes, adminRes, unreadRes] = await Promise.allSettled([
      getJson(withScope('/api/talent-workflows')),
      getJson(withScope('/api/workflow-approvals?submission_status=pending_review&limit=8')),
      getJson(withScope('/api/admin-tasks?status=all&limit=500')),
      user?.id
        ? getJson(`/api/messages/unread-count/${encodeURIComponent(user.id)}?receiver_type=${encodeURIComponent(user.type || 'agent')}`)
        : Promise.resolve({ count: 0 }),
    ]);

    const nextFailures = [];

    if (wfRes.status === 'fulfilled') {
      const data = wfRes.value || {};
      setWorkflowData({
        stats: { ...EMPTY_WORKFLOW_STATS, ...(data.stats || {}) },
        talents: Array.isArray(data.talents) ? data.talents : [],
      });
    } else {
      nextFailures.push('talent workflows');
    }

    if (apprRes.status === 'fulfilled') {
      const data = apprRes.value || {};
      setApprovalData({
        stats: { ...EMPTY_APPROVAL_STATS, ...(data.stats || {}) },
        submissions: Array.isArray(data.submissions) ? data.submissions : [],
      });
    } else {
      nextFailures.push('workflow approvals');
    }

    if (adminRes.status === 'fulfilled') {
      const data = adminRes.value || {};
      setAdminData({
        counts: { ...EMPTY_ADMIN_COUNTS, ...(data.counts || {}) },
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
      });
    } else {
      nextFailures.push('admin tasks');
    }

    if (unreadRes.status === 'fulfilled') {
      setUnreadMessages(Number(unreadRes.value?.count) || 0);
    }

    setFailures(nextFailures);
    setLastUpdated(new Date());
    setLoaded(true);
    setLoading(false);
    setRefreshing(false);
  }, [isAgent, user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const reloadTimer = useRef(null);
  const scheduleReload = useCallback(() => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => loadDashboard({ silent: true }), 800);
  }, [loadDashboard]);

  useEffect(() => () => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
  }, []);

  useWorkflowSocket(scheduleReload);

  const wfStats = workflowData.stats;
  const approvalStats = approvalData.stats;
  const adminCounts = adminData.counts;

  const derived = useMemo(() => {
    const now = Date.now();

    const pendingApprovals = approvalData.submissions.filter((item) => (
      item.admin_actionable === true
      || (item.admin_actionable === undefined && !item.locked && Boolean(item.admin_action_type))
    ));

    const pendingAdminTasks = adminData.tasks.filter((task) => (
      task.admin_action_pending
      && !task.locked
      && OTHER_ADMIN_CATEGORIES.includes(task.category)
    ));

    const otherAdminCount = OTHER_ADMIN_CATEGORIES.reduce(
      (sum, key) => sum + (Number(adminCounts[key]) || 0),
      0,
    );

    const overdueAdminCount = pendingAdminTasks.filter(
      (task) => task.due_date && new Date(task.due_date).getTime() < now,
    ).length;

    const activeTalentCount = (Number(wfStats.in_progress) || 0) + (Number(wfStats.pending_approval) || 0);
    const totalTalents = Number(wfStats.all) || 0;
    const completionRate = totalTalents > 0
      ? Math.round(((Number(wfStats.completed) || 0) / totalTalents) * 100)
      : 0;

    const talents = workflowData.talents;
    const avgCompletion = talents.length > 0
      ? Math.round(
          talents.reduce((sum, t) => sum + (Number(t.completion_percentage) || 0), 0) / talents.length,
        )
      : 0;

    const stalledTalents = talents
      .filter((t) => t.workflow_status !== 'completed')
      .map((t) => {
        const last = t.last_activity_at ? new Date(t.last_activity_at).getTime() : null;
        const idleDays = last ? Math.floor((now - last) / 86400000) : null;
        return { ...t, idleDays };
      })
      .filter((t) => t.idleDays !== null && t.idleDays >= 7)
      .sort((a, b) => b.idleDays - a.idleDays)
      .slice(0, 5);

    const workflowStatusRows = [
      { key: 'in_progress', ...WORKFLOW_STATUS_META.in_progress, count: Number(wfStats.in_progress) || 0 },
      { key: 'pending_approval', ...WORKFLOW_STATUS_META.pending_approval, count: Number(wfStats.pending_approval) || 0 },
      { key: 'not_started', ...WORKFLOW_STATUS_META.not_started, count: Number(wfStats.not_started) || 0 },
      { key: 'rejected', ...WORKFLOW_STATUS_META.rejected, count: Number(wfStats.rejected) || 0 },
      { key: 'completed', ...WORKFLOW_STATUS_META.completed, count: Number(wfStats.completed) || 0 },
    ];

    const adminCategoryRows = [
      { key: 'approvals', label: 'Approvals', count: Number(adminCounts.approvals) || 0, tone: 'warning' },
      { key: 'info_required', label: 'Info required', count: Number(adminCounts.info_required) || 0, tone: 'primary' },
      { key: 'documents', label: 'Documents to upload', count: Number(adminCounts.documents) || 0, tone: 'primary' },
      { key: 'attendance', label: 'Attendance', count: Number(adminCounts.attendance) || 0, tone: 'primary' },
      { key: 'agent_actions', label: 'Agent steps', count: Number(adminCounts.agent_actions) || 0, tone: 'primary' },
    ];

    const recentActivity = adminData.tasks
      .filter((task) => task.category === 'completed' || task.category === 'rejected')
      .map((task) => ({
        ...task,
        activityAt: task.completed_at || task.reviewed_at || task.updated_at,
      }))
      .filter((task) => task.activityAt)
      .sort((a, b) => new Date(b.activityAt).getTime() - new Date(a.activityAt).getTime())
      .slice(0, 6);

    return {
      pendingApprovals,
      pendingAdminTasks,
      otherAdminCount,
      overdueAdminCount,
      activeTalentCount,
      totalTalents,
      completionRate,
      avgCompletion,
      stalledTalents,
      workflowStatusRows,
      adminCategoryRows,
      recentActivity,
    };
  }, [approvalData.submissions, adminData.tasks, adminCounts, wfStats, workflowData.talents]);

  const pendingApprovalCount = Number(approvalStats.pendingApprovals) || 0;
  const attentionCount = pendingApprovalCount + derived.otherAdminCount;
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const maxAdminCount = Math.max(1, ...derived.adminCategoryRows.map((row) => row.count));

  const headerDescription = loaded
    ? `${dateLabel} · ${attentionCount > 0
        ? `${attentionCount} ${attentionCount === 1 ? 'item needs' : 'items need'} your attention`
        : 'You are all caught up'} across ${derived.totalTalents} talent`
    : `${dateLabel} · Loading your workspace…`;

  return (
    <div>
      <PageHeader
        title={`${greeting()}, ${user?.first_name || 'there'}`}
        description={headerDescription}
        actions={
          <>
            <span className={`badge badge-light-${connected ? 'success' : 'secondary'} fw-semibold py-2 px-3`}>
              <span className={`bullet bullet-dot bg-${connected ? 'success' : 'secondary'} me-1`} />
              {connected ? 'Live' : 'Offline'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={() => loadDashboard({ silent: true })}
              disabled={refreshing}
              title={lastUpdated ? `Last updated ${timeAgo(lastUpdated)}` : 'Refresh dashboard'}
            >
              {refreshing && <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />}
              Refresh
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light-primary"
              onClick={() => navigate('/messages')}
            >
              <Icon name="message-text-2" className="fs-5 me-1" />
              Messages
              {unreadMessages > 0 && (
                <span className="badge badge-light-danger ms-2">{unreadMessages > 99 ? '99+' : unreadMessages}</span>
              )}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => navigate('/workflow-approvals')}
            >
              Review Approvals{pendingApprovalCount > 0 ? ` (${pendingApprovalCount})` : ''}
            </button>
          </>
        }
      />

      {failures.length > 0 && (
        <div className="alert alert-warning d-flex align-items-center justify-content-between flex-wrap gap-2 py-3">
          <div className="fs-7">
            Some dashboard data could not be loaded ({failures.join(', ')}). Showing the latest available information.
          </div>
          <button type="button" className="btn btn-sm btn-light-warning" onClick={() => loadDashboard({ silent: true })}>
            Retry
          </button>
        </div>
      )}

      {loading && !loaded ? (
        <div className="card">
          <div className="card-body d-flex flex-column align-items-center justify-content-center py-10 text-muted">
            <span className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
            <div className="fs-6 fw-semibold">Loading dashboard…</div>
          </div>
        </div>
      ) : (
        <>
          <div className="row g-4 mb-6">
            <div className="col-sm-6 col-xl-3">
              <KpiCard
                label="Pending approvals"
                value={pendingApprovalCount}
                tone={Number(approvalStats.overdueSubmissions) > 0 ? 'danger' : 'warning'}
                icon="check-circle"
                onClick={() => navigate('/workflow-approvals')}
                sub={Number(approvalStats.overdueSubmissions) > 0
                  ? `${approvalStats.overdueSubmissions} overdue · ${approvalStats.changesRequested || 0} changes requested`
                  : `${approvalStats.approvedSubmissions || 0} approved · ${approvalStats.changesRequested || 0} changes requested`}
                footer={(
                  <span className="badge badge-light-primary fw-semibold">
                    {approvalStats.totalAssignedTalents || 0} talent
                  </span>
                )}
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <KpiCard
                label="Admin actions"
                value={derived.otherAdminCount}
                tone={derived.overdueAdminCount > 0 ? 'danger' : 'primary'}
                icon="check-square"
                onClick={() => navigate('/tasks')}
                sub={`${adminCounts.info_required || 0} info · ${adminCounts.documents || 0} docs · ${(adminCounts.attendance || 0) + (adminCounts.agent_actions || 0)} field`}
                footer={adminCounts.blocked > 0 ? (
                  <span className="badge badge-light-danger fw-semibold">{adminCounts.blocked} blocked</span>
                ) : (
                  <span className="badge badge-light-success fw-semibold">On track</span>
                )}
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <KpiCard
                label="Active talent"
                value={derived.activeTalentCount}
                tone="info"
                icon="people"
                onClick={() => navigate('/talents-journey')}
                sub={`${derived.totalTalents} total · ${wfStats.not_started || 0} not started`}
                footer={(
                  <span className="badge badge-light-info fw-semibold">{derived.avgCompletion}% avg progress</span>
                )}
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <KpiCard
                label="Completed workflows"
                value={wfStats.completed || 0}
                tone="success"
                icon="chart-simple"
                onClick={() => navigate('/talents-journey')}
                sub={`${derived.completionRate}% completion rate · ${wfStats.rejected || 0} rejected`}
                footer={(
                  <span className="badge badge-light-success fw-semibold">{derived.completionRate}%</span>
                )}
              />
            </div>
          </div>

          <div className="row g-4">
            <div className="col-xl-8">
              <div className="card mb-4">
                <div className="card-header">
                  <div>
                    <h3 className="card-title fw-bold mb-0">Pending Approvals</h3>
                    <div className="text-muted fs-8 mt-1">
                      Talent submissions and workflow steps waiting for your review
                    </div>
                  </div>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/workflow-approvals')}
                    >
                      View all approvals
                    </button>
                  </div>
                </div>
                <div className="card-body pt-2">
                  <div className="d-flex flex-wrap gap-3 pb-4 mb-2 border-bottom border-secondary border-opacity-25">
                    <div className="px-3 py-2 rounded bg-light-warning">
                      <div className="fs-8 text-muted fw-semibold">Pending</div>
                      <div className="fs-5 fw-bold text-warning">{approvalStats.pendingApprovals || 0}</div>
                    </div>
                    <div className="px-3 py-2 rounded bg-light-danger">
                      <div className="fs-8 text-muted fw-semibold">Overdue</div>
                      <div className="fs-5 fw-bold text-danger">{approvalStats.overdueSubmissions || 0}</div>
                    </div>
                    <div className="px-3 py-2 rounded bg-light-success">
                      <div className="fs-8 text-muted fw-semibold">Approved</div>
                      <div className="fs-5 fw-bold text-success">{approvalStats.approvedSubmissions || 0}</div>
                    </div>
                    <div className="px-3 py-2 rounded bg-light-danger">
                      <div className="fs-8 text-muted fw-semibold">Rejected</div>
                      <div className="fs-5 fw-bold text-danger">{approvalStats.rejectedSubmissions || 0}</div>
                    </div>
                    <div className="px-3 py-2 rounded bg-light-info">
                      <div className="fs-8 text-muted fw-semibold">Changes requested</div>
                      <div className="fs-5 fw-bold text-info">{approvalStats.changesRequested || 0}</div>
                    </div>
                  </div>

                  {derived.pendingApprovals.length === 0 ? (
                    <EmptyState
                      title="No pending approvals"
                      description="New talent submissions and workflow approvals will appear here as they arrive."
                    />
                  ) : (
                    derived.pendingApprovals.map((item) => {
                      const isReviewAction = !item.admin_action_type || item.admin_action_type === 'review_approval';
                      const due = dueInfo(item.due_date);
                      const statusTone = APPROVAL_STATUS_TONE[item.submission_status] || 'secondary';
                      return (
                        <div
                          key={item.id}
                          className="d-flex align-items-center gap-3 py-3 border-bottom border-secondary border-opacity-25"
                        >
                          <Avatar name={talentFullName(item.talent, 'Talent')} src={item.talent?.profile_photo_url} size={38} />
                          <div className="flex-grow-1 min-w-0">
                            <div className="fw-semibold text-dark text-truncate">{item.title || 'Workflow step'}</div>
                            <div className="text-muted fs-8 text-truncate">
                              {talentFullName(item.talent, 'Talent')} · {item.workflow?.name || item.talent?.workflow?.name || 'Workflow'}
                              {item.stage?.name ? ` · ${item.stage.name}` : ''}
                            </div>
                          </div>
                          <div className="d-none d-md-flex flex-column align-items-end gap-1">
                            <Badge tone={statusTone}>{String(item.submission_status || 'pending').replace(/_/g, ' ')}</Badge>
                            {due && <span className={`fs-8 fw-semibold text-${due.tone}`}>{due.text}</span>}
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => {
                              if (isReviewAction) {
                                setReviewRecord(item);
                              } else {
                                setAdminActionRecord(item);
                              }
                            }}
                          >
                            {isReviewAction ? 'Review' : (item.admin_action_label || 'Open')}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="card mb-4">
                <div className="card-header">
                  <div>
                    <h3 className="card-title fw-bold mb-0">Pending Admin Actions</h3>
                    <div className="text-muted fs-8 mt-1">
                      Information, documents, attendance and agent steps waiting on the admin team
                    </div>
                  </div>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/tasks')}
                    >
                      View all tasks
                    </button>
                  </div>
                </div>
                <div className="card-body pt-2">
                  {derived.pendingAdminTasks.length === 0 ? (
                    <EmptyState
                      title="No admin actions waiting"
                      description="All admin-required workflow steps are currently clear."
                    />
                  ) : (
                    derived.pendingAdminTasks.slice(0, 6).map((item) => {
                      const due = dueInfo(item.due_date);
                      const cat = ADMIN_CATEGORY_META[item.category] || { label: item.category || 'Task', tone: 'secondary' };
                      return (
                        <div
                          key={item.record_id || item.id}
                          className="d-flex align-items-center gap-3 py-3 border-bottom border-secondary border-opacity-25"
                        >
                          <Avatar name={item.talent_name || talentFullName(item.talent, 'Talent')} src={item.talent?.profile_photo_url} size={38} />
                          <div className="flex-grow-1 min-w-0">
                            <div className="fw-semibold text-dark text-truncate">{item.title || 'Workflow step'}</div>
                            <div className="text-muted fs-8 text-truncate">
                              {item.talent_name || talentFullName(item.talent, 'Talent')}
                              {item.stage_name ? ` · ${item.stage_name}` : ''}
                              {item.workflow_name ? ` · ${item.workflow_name}` : ''}
                            </div>
                          </div>
                          <div className="d-none d-md-flex flex-column align-items-end gap-1">
                            <Badge tone={cat.tone}>{cat.label}</Badge>
                            {due && <span className={`fs-8 fw-semibold text-${due.tone}`}>{due.text}</span>}
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => setAdminActionRecord(item)}
                          >
                            {item.admin_action_label || 'Open'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title fw-bold mb-0">Talent Needing Follow-up</h3>
                    <div className="text-muted fs-8 mt-1">
                      Active talent with no workflow activity for 7 or more days
                    </div>
                  </div>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/talents-journey')}
                    >
                      View journeys
                    </button>
                  </div>
                </div>
                <div className="card-body pt-2">
                  {derived.stalledTalents.length === 0 ? (
                    <EmptyState
                      title="No stalled talent"
                      description="Every active talent has recent workflow activity."
                    />
                  ) : (
                    derived.stalledTalents.map((talent) => {
                      const statusMeta = WORKFLOW_STATUS_META[talent.workflow_status] || WORKFLOW_STATUS_META.not_started;
                      return (
                        <div
                          key={talent.id}
                          className="d-flex align-items-center gap-3 py-3 border-bottom border-secondary border-opacity-25"
                          style={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/talents-journey/${talent.ref_id || talent.id}`)}
                        >
                          <Avatar name={talentFullName(talent)} src={talent.profile_photo_url} size={38} />
                          <div className="flex-grow-1 min-w-0">
                            <div className="fw-semibold text-dark text-truncate">{talentFullName(talent)}</div>
                            <div className="text-muted fs-8 text-truncate">
                              {talent.current_step || 'Workflow'}
                              {talent.current_process ? ` · ${talent.current_process}` : ''}
                            </div>
                          </div>
                          <div className="d-none d-sm-block" style={{ width: 120 }}>
                            <div className="progress" style={{ height: 6 }}>
                              <div
                                className={`progress-bar ${talent.completion_percentage === 100 ? 'bg-success' : 'bg-primary'}`}
                                style={{ width: `${Number(talent.completion_percentage) || 0}%` }}
                              />
                            </div>
                            <div className="fs-9 text-muted mt-1 text-end">
                              {Number(talent.completion_percentage) || 0}%
                            </div>
                          </div>
                          <div className="text-end">
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                            <div className="fs-8 fw-semibold text-danger mt-1">{talent.idleDays}d idle</div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/talents-journey/${talent.ref_id || talent.id}`);
                            }}
                          >
                            View
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="col-xl-4">
              <div className="card mb-4">
                <div className="card-header">
                  <div>
                    <h3 className="card-title fw-bold mb-0">Workflow Health</h3>
                    <div className="text-muted fs-8 mt-1">{derived.totalTalents} talent in scope</div>
                  </div>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/talents-journey')}
                    >
                      View
                    </button>
                  </div>
                </div>
                <div className="card-body pt-3">
                  <div className="d-flex align-items-end justify-content-between mb-2">
                    <div>
                      <div className="fs-8 text-muted fw-semibold text-uppercase">Average completion</div>
                      <div className="fs-2hx fw-bold text-dark lh-1">{derived.avgCompletion}%</div>
                    </div>
                    <Badge tone={derived.avgCompletion >= 70 ? 'success' : derived.avgCompletion >= 40 ? 'warning' : 'danger'}>
                      {derived.avgCompletion >= 70 ? 'Healthy' : derived.avgCompletion >= 40 ? 'In progress' : 'Needs focus'}
                    </Badge>
                  </div>
                  <div className="progress mb-5" style={{ height: 8 }}>
                    <div
                      className={`progress-bar ${derived.avgCompletion >= 70 ? 'bg-success' : 'bg-primary'}`}
                      role="progressbar"
                      aria-label="Average workflow completion"
                      aria-valuenow={derived.avgCompletion}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      style={{ width: `${derived.avgCompletion}%` }}
                    />
                  </div>

                  {derived.workflowStatusRows.map((row) => {
                    const percent = derived.totalTalents > 0
                      ? Math.round((row.count / derived.totalTalents) * 100)
                      : 0;
                    return (
                      <BarRow
                        key={row.key}
                        label={row.label}
                        count={row.count}
                        percent={percent}
                        tone={row.tone}
                        caption={`(${percent}%)`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="card mb-4">
                <div className="card-header">
                  <div>
                    <h3 className="card-title fw-bold mb-0">Admin Work Queue</h3>
                    <div className="text-muted fs-8 mt-1">Open items by category</div>
                  </div>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/tasks')}
                    >
                      View
                    </button>
                  </div>
                </div>
                <div className="card-body pt-3">
                  {derived.adminCategoryRows.map((row) => {
                    const percent = row.count > 0 ? Math.max(6, Math.round((row.count / maxAdminCount) * 100)) : 0;
                    return (
                      <BarRow
                        key={row.key}
                        label={row.label}
                        count={row.count}
                        percent={percent}
                        tone={row.tone}
                      />
                    );
                  })}
                  <div className="d-flex flex-wrap gap-3 pt-3 mt-2 border-top border-secondary border-opacity-25 fs-8 text-muted">
                    <span><strong className="text-dark">{adminCounts.completed || 0}</strong> completed</span>
                    <span><strong className="text-danger">{adminCounts.rejected || 0}</strong> rejected</span>
                    <span><strong className="text-warning">{adminCounts.blocked || 0}</strong> blocked</span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title fw-bold mb-0">Recent Activity</h3>
                  <div className="card-toolbar">
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => navigate('/tasks')}
                    >
                      View tasks
                    </button>
                  </div>
                </div>
                <div className="card-body pt-2">
                  {derived.recentActivity.length === 0 ? (
                    <div className="text-muted fs-8 py-4 text-center">No recent review activity yet.</div>
                  ) : (
                    derived.recentActivity.map((item) => (
                      <div key={item.record_id || item.id} className="d-flex gap-3 py-3 border-bottom border-secondary border-opacity-25">
                        <span
                          className={`mt-1 rounded-circle ${item.category === 'rejected' ? 'bg-danger' : 'bg-success'}`}
                          style={{ width: 8, height: 8, flexShrink: 0 }}
                        />
                        <div className="flex-grow-1 min-w-0">
                          <div className="fs-8 fw-semibold text-dark text-truncate">
                            {item.talent_name || talentFullName(item.talent, 'Talent')}
                          </div>
                          <div className="fs-8 text-muted text-truncate">{item.title || 'Workflow step'}</div>
                          <div className="fs-9 text-muted mt-1">
                            {item.category === 'rejected' ? 'Rejected' : 'Completed'}
                            {item.stage_name ? ` · ${item.stage_name}` : ''}
                            {' · '}
                            {timeAgo(item.activityAt)}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => loadDashboard({ silent: true })}
      />

      <AdminActionModal
        open={!!adminActionRecord}
        record={adminActionRecord}
        talentId={adminActionRecord?.talent_id || adminActionRecord?.talent?.id}
        actionType={adminActionRecord?.admin_action_type}
        onClose={() => setAdminActionRecord(null)}
        onSaved={() => loadDashboard({ silent: true })}
      />
    </div>
  );
}
