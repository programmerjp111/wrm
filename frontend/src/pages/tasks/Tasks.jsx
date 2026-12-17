import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import { stepKinds, stepActors } from '../../mock/workflow';
import { reminderStages, unreadMessages } from '../../mock/tasks';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'talent_action', label: 'Talent Actions' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'uploads', label: 'Uploads' },
  { key: 'payments', label: 'Payments' },
];

const CATEGORY_STYLE = {
  talent_action: { icon: '★', tone: 'primary' },
  approvals: { icon: '✓', tone: 'info' },
  attendance: { icon: 'A', tone: 'secondary' },
  uploads: { icon: '↑', tone: 'warning' },
  payments: { icon: '$', tone: 'success' },
};

const STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  in_progress: { label: 'In Progress', tone: 'primary' },
  completed: { label: 'Completed', tone: 'success' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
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

export default function Tasks() {
  const [activeTab, setActiveTab] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    talent_action: 0,
    approvals: 0,
    attendance: 0,
    uploads: 0,
    payments: 0,
    pending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [reviewRecord, setReviewRecord] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.set('category', activeTab);
      if (actorFilter !== 'all') params.set('actor', actorFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/tasks${qs}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Failed to load tasks (${res.status})`);
      }
      const data = await res.json();
      setTasks(data.tasks || []);
      if (data.counts) setCounts(data.counts);
    } catch (err) {
      setError(err.message || 'Unable to load tasks');
    } finally {
      setLoading(false);
    }
  }, [activeTab, actorFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function handleGenerateFromSteps() {
    setGenerating(true);
    setError('');
    try {
      const res = await fetch('/api/tasks/generate-from-steps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Failed to generate tasks from steps');
      }
      await loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to generate tasks from steps');
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(task, nextStatus) {
    setUpdatingId(task.id);
    setError('');
    try {
      const res = await fetch(`/api/tasks/${task.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Failed to update task');
      }
      const updated = await res.json();
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (selectedTask?.id === updated.id) setSelectedTask(updated);
      await loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to update task');
    } finally {
      setUpdatingId(null);
    }
  }

  const queueItems = [
    { label: 'Talent Actions', value: counts.talent_action ?? 0 },
    { label: 'Approvals', value: counts.approvals ?? 0 },
    { label: 'Attendance to mark', value: counts.attendance ?? 0 },
    { label: 'Uploads to review', value: counts.uploads ?? 0 },
    { label: 'Payments', value: counts.payments ?? 0 },
  ];

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Only your assigned talent · talent actions & agent tasks generated from workflow steps"
        actions={
          <div className="d-flex align-items-center gap-2">
            <select
              className="form-select form-select-solid form-select-sm w-auto"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
            >
              <option value="all">All actors</option>
              <option value="talent">Talent actions</option>
              <option value="agent">Agent actions</option>
            </select>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleGenerateFromSteps}
              disabled={generating}
            >
              {generating ? 'Syncing...' : 'Sync from Steps'}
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

      <ul className="nav nav-pills mb-6">
        {TABS.map((tab) => (
          <li className="nav-item" key={tab.key}>
            <button
              type="button"
              className={`nav-link btn btn-sm ${activeTab === tab.key ? 'btn-dark' : 'btn-light'} me-2`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label} {counts[tab.key] ?? 0}
            </button>
          </li>
        ))}
      </ul>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-body">
              {loading && (
                <div className="text-muted text-center py-8">Loading tasks...</div>
              )}
              {!loading && tasks.length === 0 && (
                <div className="text-muted text-center py-8">
                  No tasks in this category. Click <strong>Sync from Steps</strong> to generate tasks from workflow steps.
                </div>
              )}
              {!loading && tasks.map((t) => {
                const style = CATEGORY_STYLE[t.category] || CATEGORY_STYLE.talent_action;
                const due = formatDue(t.due_date);
                const statusMeta = STATUS_META[t.status] || STATUS_META.pending;
                const actorMeta = stepActors[t.actor];
                const stepKindMeta = stepKinds[t.step_type];
                const isDone = ['completed', 'approved', 'rejected'].includes(t.status);
                const nextStatus = t.category === 'approvals' ? 'approved' : 'completed';

                return (
                  <div
                    key={t.id}
                    className="d-flex align-items-center py-3 border-bottom border-secondary border-opacity-25 gap-3"
                  >
                    <span
                      className={`symbol symbol-40px symbol-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0 bg-light-${style.tone}`}
                    >
                      {style.icon}
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="fw-semibold text-dark">{t.title}</span>
                        {t.talent_name && <Badge tone="info">{t.talent_name}</Badge>}
                        {actorMeta && <Badge tone={actorMeta.tone}>{actorMeta.label}</Badge>}
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </div>
                      <div className="text-muted fs-7 mt-1">
                        {t.stage?.name ? `${t.stage.name} · ` : ''}
                        {stepKindMeta?.label || t.step_type}
                        {t.description ? ` — ${t.description}` : ''}
                      </div>
                    </div>
                    <span className={`fs-7 fw-semibold flex-shrink-0 text-${due.tone === 'muted' ? 'muted' : due.tone}`}>
                      {due.text}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-light flex-shrink-0"
                      onClick={() => setSelectedTask(t)}
                    >
                      Open
                    </button>
                    {!isDone && (
                      t.step_type === 'agent_approval' ? (
                        ['submitted', 'pending_approval', 'resubmitted'].includes(t.submission_status) ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary flex-shrink-0"
                            onClick={() => setReviewRecord(t)}
                          >
                            Ready to Approve
                          </button>
                        ) : (
                          <Badge tone="secondary">Waiting for Talent Submission</Badge>
                        )
                      ) : t.talent_id ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-light-primary flex-shrink-0"
                          onClick={() => setReviewRecord(t)}
                        >
                          Review
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-light-primary flex-shrink-0"
                          disabled={updatingId === t.id}
                          onClick={() => handleStatusChange(t, nextStatus)}
                        >
                          {updatingId === t.id ? '...' : (t.action_label || 'Complete')}
                        </button>
                      )
                    )}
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

          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Send a Reminder</h3>
            </div>
            <div className="card-body pt-2">
              <select className="form-select form-select-solid mb-4">
                {reminderStages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button type="button" className="btn btn-primary w-100">Send reminder</button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Unread Talent Messages</h3>
            </div>
            <div className="card-body pt-2">
              {unreadMessages.map((m) => (
                <div key={m.name} className="mb-3">
                  <div className="fw-semibold text-dark fs-7">{m.name}</div>
                  <div className="text-muted fs-8">{m.text}</div>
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
              {selectedTask.status !== 'approved' && selectedTask.category === 'approvals' && (
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={updatingId === selectedTask.id}
                  onClick={() => handleStatusChange(selectedTask, 'approved')}
                >
                  Approve
                </button>
              )}
              {selectedTask.status !== 'completed' && selectedTask.category !== 'approvals' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={updatingId === selectedTask.id}
                  onClick={() => handleStatusChange(selectedTask, 'completed')}
                >
                  Mark Completed
                </button>
              )}
              {selectedTask.status !== 'rejected' && selectedTask.category === 'approvals' && (
                <button
                  type="button"
                  className="btn btn-light-danger"
                  disabled={updatingId === selectedTask.id}
                  onClick={() => handleStatusChange(selectedTask, 'rejected')}
                >
                  Reject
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
              <Badge tone={stepActors[selectedTask.actor]?.tone || 'primary'}>
                {stepActors[selectedTask.actor]?.label || selectedTask.actor}
              </Badge>
              <Badge tone="info">
                {stepKinds[selectedTask.step_type]?.label || selectedTask.step_type}
              </Badge>
              <Badge tone={STATUS_META[selectedTask.status]?.tone || 'warning'}>
                {STATUS_META[selectedTask.status]?.label || selectedTask.status}
              </Badge>
            </div>

            {selectedTask.talent_name && (
              <div>
                <div className="text-muted fs-8">Talent</div>
                <div className="fw-semibold">{selectedTask.talent_name}</div>
              </div>
            )}

            <div>
              <div className="text-muted fs-8">Workflow / Stage</div>
              <div className="fw-semibold">
                {selectedTask.workflow?.name ? `${selectedTask.workflow.name} · ` : ''}
                {selectedTask.phase?.name ? `${selectedTask.phase.name} · ` : ''}
                {selectedTask.stage?.name || `Stage #${selectedTask.stage_id}`}
              </div>
            </div>

            {selectedTask.description && (
              <div>
                <div className="text-muted fs-8">Details</div>
                <div className="text-dark">{selectedTask.description}</div>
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
        onReviewed={() => loadTasks()}
      />
    </div>
  );
}
