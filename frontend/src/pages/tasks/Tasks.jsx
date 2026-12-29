import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import AdminActionModal from '../talent/AdminActionModal';
import { useAuth } from '../../context/AuthContext';
import { useWorkflowSocket } from '../../context/SocketContext';
import { toasts } from '../../utils/toasts';

const TABS = [
  { key: 'all', label: 'All', countKey: 'pending' },
  { key: 'info_required', label: 'Info Required', countKey: 'info_required' },
  { key: 'documents', label: 'Documents', countKey: 'documents' },
  { key: 'approvals', label: 'Approvals', countKey: 'approvals' },
  { key: 'attendance', label: 'Attendance', countKey: 'attendance' },
  { key: 'agent_actions', label: 'Agent Actions', countKey: 'agent_actions' },
  { key: 'blocked', label: 'Blocked', countKey: 'blocked' },
  { key: 'rejected', label: 'Rejected', countKey: 'rejected' },
  { key: 'completed', label: 'Completed', countKey: 'completed' },
];

const CATEGORY_META = {
  info_required: { icon: 'i', tone: 'primary', label: 'Info Required' },
  documents: { icon: '↑', tone: 'warning', label: 'Upload Documents' },
  approvals: { icon: '✓', tone: 'info', label: 'Approval' },
  attendance: { icon: 'A', tone: 'secondary', label: 'Attendance' },
  agent_actions: { icon: '★', tone: 'primary', label: 'Agent Action' },
  blocked: { icon: '…', tone: 'secondary', label: 'Blocked' },
  rejected: { icon: '!', tone: 'danger', label: 'Rejected' },
  completed: { icon: '✓', tone: 'success', label: 'Completed' },
};

const STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  in_progress: { label: 'In Progress', tone: 'primary' },
  submitted: { label: 'Submitted', tone: 'info' },
  pending_approval: { label: 'Pending Approval', tone: 'warning' },
  resubmitted: { label: 'Resubmitted', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  changes_requested: { label: 'Changes Requested', tone: 'warning' },
  assigned: { label: 'Assigned', tone: 'secondary' },
};

function formatDue(dueDate) {
  if (!dueDate) return { text: 'No due date', tone: 'muted' };
  const due = new Date(dueDate);
  const now = new Date();
  const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text: `Overdue ${Math.abs(diffDays)}d`, tone: 'danger' };
  if (diffDays === 0) return { text: 'Today', tone: 'warning' };
  if (diffDays <= 7) return { text: `In ${diffDays}d`, tone: 'muted' };
  return { text: due.toLocaleDateString(), tone: 'muted' };
}

function categoryOf(task) {
  if (task.category === 'completed') return 'completed';
  if (task.category === 'rejected') return 'rejected';
  if (task.admin_action_pending && task.locked) return 'blocked';
  return task.category || 'agent_actions';
}

function cleanText(html) {
  if (!html) return '';
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function Tasks() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';

  const [activeTab, setActiveTab] = useState('all');
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({
    pending: 0,
    info_required: 0,
    documents: 0,
    approvals: 0,
    attendance: 0,
    agent_actions: 0,
    blocked: 0,
    rejected: 0,
    completed: 0,
  });
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [reviewRecord, setReviewRecord] = useState(null);
  const [actionRecord, setActionRecord] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ status: activeTab === 'completed' ? 'completed' : 'all' });
      if (isAgent && user?.id) params.set('agent_id', user.id);
      if (activeTab === 'blocked') params.set('status', 'blocked');
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/admin-tasks?${params.toString()}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Failed to load tasks (${res.status})`);
      }
      const data = await res.json();
      const rows = Array.isArray(data.tasks) ? data.tasks : [];
      const normalized = rows
        .filter((t) => {
          if (activeTab === 'completed') return t.category === 'completed';
          return t.category !== 'completed';
        })
        .map((t) => {
          const cat = categoryOf(t);
          return { ...t, ui_category: cat };
        });
      setAllTasks(normalized);
      if (data.counts) {
        setCounts({
          pending: data.counts.pending ?? 0,
          info_required: data.counts.info_required ?? 0,
          documents: data.counts.documents ?? 0,
          approvals: data.counts.approvals ?? 0,
          attendance: data.counts.attendance ?? 0,
          agent_actions: data.counts.agent_actions ?? 0,
          blocked: data.counts.blocked ?? 0,
          rejected: data.counts.rejected ?? 0,
          completed: data.counts.completed ?? 0,
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load tasks');
    } finally {
      setLoading(false);
    }
  }, [activeTab, isAgent, user?.id, search]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useWorkflowSocket(() => {
    loadTasks();
  });

  useEffect(() => {
    if (activeTab === 'all') {
      setTasks(allTasks.filter((t) => t.admin_action_pending && !t.locked).concat(
        allTasks.filter((t) => !(t.admin_action_pending && !t.locked))
      ));
    } else if (activeTab === 'blocked') {
      setTasks(allTasks.filter((t) => t.ui_category === 'blocked'));
    } else if (activeTab === 'rejected') {
      setTasks(allTasks.filter((t) => t.ui_category === 'rejected'));
    } else if (activeTab === 'completed') {
      setTasks(allTasks.filter((t) => t.ui_category === 'completed'));
    } else {
      setTasks(allTasks.filter((t) => t.ui_category === activeTab));
    }
  }, [allTasks, activeTab]);

  async function handleTaskSaved() {
    await loadTasks();
  }

  function openTalentWorkflow(task) {
    if (task.talent_ref) navigate(`/talents-journey/${task.talent_ref}`);
  }

  const queueItems = [
    { label: 'Pending admin actions', value: counts.pending },
    { label: 'Information required', value: counts.info_required },
    { label: 'Documents to upload', value: counts.documents },
    { label: 'Approvals waiting', value: counts.approvals },
    { label: 'Attendance to mark', value: counts.attendance },
    { label: 'Other agent actions', value: counts.agent_actions },
    { label: 'Blocked (previous step)', value: counts.blocked },
    { label: 'Rejected (with talent)', value: counts.rejected },
    { label: 'Completed', value: counts.completed },
  ];

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Everything waiting on you across your assigned talent's workflows — provide info, upload documents, review submissions, mark attendance, and complete agent steps."
        actions={
          <div className="d-flex align-items-center gap-2">
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ minWidth: 220 }}
              placeholder="Search talent, step, stage…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="button" className="btn btn-sm btn-light" onClick={loadTasks}>
              Refresh
            </button>
          </div>
        }
      />

      {error && (
        <div className="alert alert-danger d-flex align-items-center justify-content-between py-3 mb-5">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-light" onClick={loadTasks}>Retry</button>
        </div>
      )}

      <div className="d-flex flex-wrap gap-2 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm ${activeTab === tab.key ? 'btn-dark' : 'btn-light'}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
            <span className="ms-1 opacity-75">({counts[tab.countKey] ?? 0})</span>
          </button>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-body">
              {loading && (
                <div className="text-muted text-center py-8">Loading tasks…</div>
              )}
              {!loading && tasks.length === 0 && (
                <div className="text-muted text-center py-8">
                  No admin actions in this category right now.
                </div>
              )}
              {!loading && tasks.map((t) => {
                const meta = CATEGORY_META[t.ui_category] || CATEGORY_META.agent_actions;
                const due = formatDue(t.due_date);
                const statusMeta = STATUS_META[t.submission_status] || STATUS_META.pending;
                const isCompletedTask = t.ui_category === 'completed';
                const isApprovalSubmission = t.category === 'approvals';
                const canAct = !isCompletedTask && t.admin_action_required && !t.locked;

                return (
                  <div
                    key={t.record_id}
                    className="d-flex align-items-start py-3 border-bottom border-secondary border-opacity-25 gap-3"
                  >
                    <span
                      className={`symbol symbol-40px symbol-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0 bg-light-${meta.tone}`}
                    >
                      {meta.icon}
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="fw-semibold text-dark">{t.title}</span>
                        {t.talent_name && (
                          <Badge tone="info">{t.talent_name}</Badge>
                        )}
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </div>
                      <div className="text-muted fs-7 mt-1">
                        {t.workflow_name ? `${t.workflow_name} · ` : ''}
                        {t.phase_name ? `${t.phase_name} · ` : ''}
                        {t.stage_name || '—'}
                        {t.step_type ? ` · ${t.step_type.replace(/_/g, ' ')}` : ''}
                      </div>
                      {t.description && (
                        <div className="text-muted fs-8 mt-1 text-truncate" style={{ maxWidth: 520 }}>
                          {cleanText(t.description)}
                        </div>
                      )}
                      {t.locked && t.blocked_by_step && (
                        <div className="text-warning fs-8 mt-1">
                          Blocked — complete "{t.blocked_by_step.title}" first
                        </div>
                      )}
                      {t.rejection_reason && (
                        <div className="text-danger fs-8 mt-1">
                          Rejected: {t.rejection_reason}
                        </div>
                      )}
                    </div>
                    <span className={`fs-7 fw-semibold flex-shrink-0 text-${due.tone === 'muted' ? 'muted' : due.tone}`}>
                      {due.text}
                    </span>
                    <div className="d-flex flex-column gap-1 flex-shrink-0">
                      {canAct && (
                        <button
                          type="button"
                          className="btn btn-sm btn-light-primary"
                          onClick={() => {
                            if (isApprovalSubmission) {
                              setReviewRecord(t);
                            } else {
                              setActionRecord(t);
                            }
                          }}
                        >
                          {t.admin_action_label || 'Open'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-light"
                        onClick={() => setSelectedTask(t)}
                      >
                        Details
                      </button>
                      {t.talent_ref && (
                        <button
                          type="button"
                          className="btn btn-sm btn-light"
                          onClick={() => openTalentWorkflow(t)}
                        >
                          Journey
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Your Queue</h3>
            </div>
            <div className="card-body pt-2">
              {queueItems.map((q) => (
                <div key={q.label} className="d-flex justify-content-between py-2">
                  <span className="text-muted fs-7">{q.label}</span>
                  <span className="fw-bold text-dark">{q.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || 'Task Details'}
        width={560}
        footer={
          selectedTask && (
            <>
              {selectedTask.admin_action_required && !selectedTask.locked && selectedTask.category !== 'completed' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const target = selectedTask;
                    setSelectedTask(null);
                    if (selectedTask.category === 'approvals') {
                      setReviewRecord(target);
                    } else {
                      setActionRecord(target);
                    }
                  }}
                >
                  {selectedTask.admin_action_label || 'Open Action'}
                </button>
              )}
              <button type="button" className="btn btn-light" onClick={() => setSelectedTask(null)}>
                Close
              </button>
            </>
          )
        }
      >
        {selectedTask && (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex gap-2 flex-wrap">
              <Badge tone={CATEGORY_META[selectedTask.ui_category]?.tone || 'primary'}>
                {CATEGORY_META[selectedTask.ui_category]?.label || selectedTask.category}
              </Badge>
              <Badge tone="info">{String(selectedTask.step_type || '').replace(/_/g, ' ')}</Badge>
              <Badge tone={STATUS_META[selectedTask.submission_status]?.tone || 'warning'}>
                {STATUS_META[selectedTask.submission_status]?.label || selectedTask.submission_status}
              </Badge>
            </div>

            <div>
              <div className="text-muted fs-8">Talent</div>
              <div className="fw-semibold">{selectedTask.talent_name || '—'}</div>
            </div>

            <div>
              <div className="text-muted fs-8">Workflow / Stage</div>
              <div className="fw-semibold">
                {selectedTask.workflow_name ? `${selectedTask.workflow_name} · ` : ''}
                {selectedTask.phase_name ? `${selectedTask.phase_name} · ` : ''}
                {selectedTask.stage_name || '—'}
              </div>
            </div>

            {selectedTask.description && (
              <div>
                <div className="text-muted fs-8">Details</div>
                <div className="text-dark">{cleanText(selectedTask.description)}</div>
              </div>
            )}

            {selectedTask.metadata?.admin_notes && (
              <div>
                <div className="text-muted fs-8">Agent Notes</div>
                <div className="text-dark">{selectedTask.metadata.admin_notes}</div>
              </div>
            )}

            {selectedTask.rejection_reason && (
              <div>
                <div className="text-muted fs-8">Rejection Reason</div>
                <div className="text-danger">{selectedTask.rejection_reason}</div>
              </div>
            )}

            <div>
              <div className="text-muted fs-8">Due</div>
              <div className="fw-semibold">{formatDue(selectedTask.due_date).text}</div>
            </div>
          </div>
        )}
      </Modal>

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => {
          setReviewRecord(null);
          handleTaskSaved();
          toasts.success('Review saved.');
        }}
      />

      <AdminActionModal
        open={!!actionRecord}
        record={actionRecord}
        talentId={actionRecord?.talent_id}
        actionType={actionRecord?.admin_action_type}
        onClose={() => setActionRecord(null)}
        onSaved={() => {
          loadTasks();
        }}
      />
    </div>
  );
}
