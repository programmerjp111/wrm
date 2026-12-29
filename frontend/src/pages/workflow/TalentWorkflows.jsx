import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatTile from '../../components/common/StatTile';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useSocket, useWorkflowSocket } from '../../context/SocketContext';
import { talentFullName } from '../../utils/talent';

const STATUS_FILTERS = [
  { key: 'all', label: 'All Talents' },
  { key: 'not_started', label: 'Not Started' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'pending_approval', label: 'Pending Approval' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'completed', label: 'Completed' },
];

const WORKFLOW_STATUS_META = {
  not_started: { label: 'Not Started', tone: 'secondary' },
  in_progress: { label: 'In Progress', tone: 'primary' },
  pending_approval: { label: 'Pending Approval', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  completed: { label: 'Completed', tone: 'success' },
};

function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TalentWorkflows() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const { connected } = useSocket();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';

  const [talents, setTalents] = useState([]);
  const [stats, setStats] = useState({
    all: 0,
    not_started: 0,
    in_progress: 0,
    pending_approval: 0,
    rejected: 0,
    completed: 0,
  });
  const [workflows, setWorkflows] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [workflowFilter, setWorkflowFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (isAgent && user?.id) params.set('agent_id', user.id);
      if (workflowFilter) params.set('workflow_id', workflowFilter);
      if (statusFilter && statusFilter !== 'all') params.set('status_filter', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/talent-workflows?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setTalents(Array.isArray(data.talents) ? data.talents : []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      console.error('Failed to load talent workflows:', err);
    } finally {
      setLoading(false);
    }
  }, [isAgent, user?.id, workflowFilter, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    fetch('/api/workflows')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setWorkflows(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  }, []);

  useWorkflowSocket(() => {
    loadData();
  });

  return (
    <div>
      <PageHeader
        title="Talents Journey"
        description="Monitor talent workflow progress, active steps, pending approvals, and real-time submissions."
        actions={
          <div className="d-flex align-items-center gap-2">
            <span className={`badge ${connected ? 'badge-light-success' : 'badge-light-secondary'}`}>
              {connected ? 'Live Updates On' : 'Connecting…'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-light-primary"
              onClick={() => navigate('/workflow-approvals')}
            >
              Pending Approvals ({stats.pending_approval})
            </button>
          </div>
        }
      />

      <div className="row g-4 mb-6">
        <div className="col-6 col-lg-2">
          <StatTile label="All Talents" value={stats.all} tone="primary" />
        </div>
        <div className="col-6 col-lg-2">
          <StatTile label="Not Started" value={stats.not_started} tone="secondary" />
        </div>
        <div className="col-6 col-lg-2">
          <StatTile label="In Progress" value={stats.in_progress} tone="info" />
        </div>
        <div className="col-6 col-lg-2">
          <StatTile label="Pending Approval" value={stats.pending_approval} tone="warning" />
        </div>
        <div className="col-6 col-lg-2">
          <StatTile label="Rejected" value={stats.rejected} tone="danger" />
        </div>
        <div className="col-6 col-lg-2">
          <StatTile label="Completed" value={stats.completed} tone="success" />
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`btn btn-sm ${statusFilter === f.key ? 'btn-dark' : 'btn-light'}`}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
                <span className="ms-1 opacity-75">({stats[f.key] ?? 0})</span>
              </button>
            ))}
          </div>

          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select form-select-sm w-auto"
              value={workflowFilter}
              onChange={(e) => setWorkflowFilter(e.target.value)}
            >
              <option value="">All Workflows</option>
              {workflows.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ minWidth: 220 }}
              placeholder="Search talent, workflow, step…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center text-muted py-5">Loading talent workflows…</div>
          ) : talents.length === 0 ? (
            <div className="text-center text-muted py-5">No talents match the selected workflow filters.</div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-4">
                <thead>
                  <tr className="text-start text-muted fw-bold fs-7 text-uppercase">
                    <th>Talent</th>
                    <th>Assigned Workflow</th>
                    <th>Steps / Processes</th>
                    <th>Current Active Step &amp; Process</th>
                    <th>Completion</th>
                    <th>Pending Approvals</th>
                    <th>Last Activity</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {talents.map((t) => {
                    const statusMeta = WORKFLOW_STATUS_META[t.workflow_status] || WORKFLOW_STATUS_META.not_started;
                    return (
                      <tr
                        key={t.id}
                        className="cursor-pointer"
                        onClick={() => navigate(`/talents-journey/${t.ref_id}`)}
                      >
                        <td>
                          <div className="d-flex align-items-center">
                            <Avatar name={talentFullName(t)} src={t.profile_photo_url} size={36} className="me-3" />
                            <div>
                              <div className="fw-bold text-dark">{talentFullName(t)}</div>
                              <div className="text-muted fs-8">
                                {t.type}{t.division ? ` · ${t.division}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">{t.workflow?.name || 'Unassigned'}</div>
                          {t.agent && (
                            <div className="text-muted fs-8">
                              Agent: {`${t.agent.first_name || ''} ${t.agent.last_name || ''}`.trim()}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="fs-7 text-dark fw-semibold">
                            {t.completed_steps} / {t.total_steps} steps
                          </div>
                          <div className="text-muted fs-8">
                            {t.completed_processes} / {t.total_processes} processes
                          </div>
                        </td>
                        <td>
                          <div className="fs-7 text-dark fw-semibold">{t.current_step || '—'}</div>
                          <div className="text-muted fs-8">{t.current_process || '—'}</div>
                        </td>
                        <td style={{ minWidth: 130 }}>
                          <div className="d-flex align-items-center gap-2">
                            <div className="progress flex-grow-1" style={{ height: 6 }}>
                              <div
                                className={`progress-bar ${t.completion_percentage === 100 ? 'bg-success' : 'bg-primary'}`}
                                style={{ width: `${t.completion_percentage}%` }}
                              />
                            </div>
                            <span className="fs-8 fw-bold text-dark">{t.completion_percentage}%</span>
                          </div>
                        </td>
                        <td>
                          {t.pending_approvals > 0 ? (
                            <Badge tone="warning">{t.pending_approvals} pending</Badge>
                          ) : (
                            <span className="text-muted fs-8">0</span>
                          )}
                        </td>
                        <td>
                          <div className="fs-8 text-dark">{formatDateTime(t.last_activity_at)}</div>
                          {t.last_activity_title && (
                            <div className="text-muted fs-8 text-truncate" style={{ maxWidth: 160 }}>
                              {t.last_activity_title}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>
                        <td className="text-end" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => navigate(`/talents-journey/${t.ref_id}`)}
                          >
                            View Workflow
                          </button>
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
    </div>
  );
}
