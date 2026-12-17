import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import { toasts } from '../../utils/toasts';

const TYPE_LABELS = {
  task: 'Task',
  journey: 'Journey Step',
  file: 'File / Document',
  activity: 'Activity',
};

function toInputDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function buildInitial(recordType, initial) {
  const meta = initial?.metadata || {};
  return {
    record_type: initial?.record_type || recordType || 'task',
    title: initial?.title || '',
    description: initial?.description || '',
    status:
      initial?.status ||
      (recordType === 'activity' ? 'logged' : recordType === 'file' ? 'uploaded' : 'pending'),
    priority: initial?.priority || 'medium',
    assigned_to: initial?.assigned_to ? String(initial.assigned_to) : '',
    due_date: toInputDate(initial?.due_date),
    start_date: toInputDate(initial?.start_date),
    completed_at: toInputDate(initial?.completed_at),
    sort_order: initial?.sort_order ?? 0,
    phase_name: meta.phase_name || '',
    end_date: toInputDate(meta.end_date),
    progress: meta.progress ?? 0,
    activity_type: meta.activity_type || 'note',
    tag: meta.tag || 'General',
    file_type: initial?.file_type || '',
    file_path: initial?.file_path || '',
  };
}

export default function TalentRecordModal({
  open,
  mode = 'add',
  recordType = 'task',
  initial = null,
  talentId,
  agents = [],
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => buildInitial(recordType, initial));
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(buildInitial(recordType, initial));
    setSelectedFile(null);
    setError('');
  }, [open, recordType, initial]);

  const activeType = form.record_type || recordType;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (error) setError('');
  }

  async function handleSubmit() {
    if (!talentId) return;
    const cleanTitle = form.title.trim();
    if (!cleanTitle && !(activeType === 'file' && selectedFile)) {
      setError('Title is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const metadata = {};
      if (activeType === 'journey') {
        metadata.phase_name = form.phase_name || null;
        metadata.end_date = form.end_date || null;
        metadata.progress = Number(form.progress) || 0;
      } else if (activeType === 'activity') {
        metadata.activity_type = form.activity_type || 'note';
        metadata.tag = form.tag || 'General';
      }

      let res;
      if (mode === 'add' && activeType === 'file' && selectedFile) {
        const fd = new FormData();
        fd.append('record_type', 'file');
        fd.append('title', cleanTitle || selectedFile.name);
        if (form.description) fd.append('description', form.description);
        fd.append('status', form.status || 'uploaded');
        if (form.file_type) fd.append('file_type', form.file_type);
        fd.append('metadata', JSON.stringify(metadata));
        fd.append('file', selectedFile);

        res = await fetch(`/api/talents/${talentId}/records`, {
          method: 'POST',
          body: fd,
        });
      } else {
        const url =
          mode === 'edit' && initial?.id
            ? `/api/talents/${talentId}/records/${initial.id}`
            : `/api/talents/${talentId}/records`;

        res = await fetch(url, {
          method: mode === 'edit' && initial?.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            record_type: activeType,
            title: cleanTitle,
            description: form.description || null,
            status: form.status,
            priority: form.priority,
            assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
            due_date: form.due_date || null,
            start_date: form.start_date || null,
            completed_at: form.completed_at || null,
            sort_order: Number(form.sort_order) || 0,
            file_type: form.file_type || null,
            file_path: form.file_path || null,
            metadata,
          }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to save record.');

      toasts.success(`${TYPE_LABELS[activeType] || 'Record'} ${mode === 'edit' ? 'updated' : 'created'}.`);
      if (onSaved) onSaved(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save record.');
      toasts.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${mode === 'edit' ? 'Edit' : 'Add'} ${TYPE_LABELS[activeType] || 'Record'}`}
      width={620}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : mode === 'edit' ? 'Save changes' : `Add ${TYPE_LABELS[activeType] || 'record'}`}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-2 px-3 mb-3 fs-7">{error}</div>}

      <div className="d-flex flex-column gap-4">
        {mode === 'add' && (
          <div>
            <label className="form-label fw-semibold">Record Type</label>
            <select
              className="form-select"
              value={activeType}
              onChange={(e) => setForm(buildInitial(e.target.value, null))}
            >
              <option value="task">Task</option>
              <option value="journey">Talent Journey</option>
              <option value="file">File / Document</option>
              <option value="activity">Activity</option>
            </select>
          </div>
        )}

        {activeType === 'file' && mode === 'add' && (
          <div>
            <label className="form-label fw-semibold">Upload File</label>
            <input
              type="file"
              className="form-control"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setSelectedFile(file);
                if (file && !form.title) {
                  update('title', file.name);
                }
              }}
            />
            <div className="form-text">Upload a document, image, or video (max 50 MB), or provide a URL below.</div>
          </div>
        )}

        <div>
          <label className="form-label fw-semibold">Title</label>
          <input
            className="form-control"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder={
              activeType === 'task'
                ? 'e.g. Follow up on NDA signature'
                : activeType === 'journey'
                  ? 'e.g. Welcome Seminar'
                  : activeType === 'file'
                    ? 'e.g. Signed NDA.pdf'
                    : 'e.g. Called talent regarding workshop'
            }
          />
        </div>

        <div>
          <label className="form-label fw-semibold">Description</label>
          <textarea
            className="form-control"
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Optional details…"
          />
        </div>

        {activeType === 'task' && (
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Assigned To</label>
              <select
                className="form-select"
                value={form.assigned_to}
                onChange={(e) => update('assigned_to', e.target.value)}
              >
                <option value="">Unassigned</option>
                {agents.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {`${a.first_name || ''} ${a.last_name || ''}`.trim() || a.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Priority</label>
              <select className="form-select" value={form.priority} onChange={(e) => update('priority', e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Due Date</label>
              <input
                type="date"
                className="form-control"
                value={form.due_date}
                onChange={(e) => update('due_date', e.target.value)}
              />
            </div>
          </div>
        )}

        {activeType === 'journey' && (
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Phase Name</label>
              <input
                className="form-control"
                value={form.phase_name}
                onChange={(e) => update('phase_name', e.target.value)}
                placeholder="e.g. Phase 1 - Onboarding"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="locked">Locked</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Start Date</label>
              <input
                type="date"
                className="form-control"
                value={form.start_date}
                onChange={(e) => update('start_date', e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">End Date</label>
              <input
                type="date"
                className="form-control"
                value={form.end_date}
                onChange={(e) => update('end_date', e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">Progress %</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-control"
                value={form.progress}
                onChange={(e) => update('progress', e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">Order</label>
              <input
                type="number"
                className="form-control"
                value={form.sort_order}
                onChange={(e) => update('sort_order', e.target.value)}
              />
            </div>
          </div>
        )}

        {activeType === 'file' && (
          <div className="row g-3">
            {!selectedFile && (
              <div className="col-12">
                <label className="form-label fw-semibold">File URL / Path (optional)</label>
                <input
                  className="form-control"
                  value={form.file_path}
                  onChange={(e) => update('file_path', e.target.value)}
                  placeholder="https://..."
                />
              </div>
            )}
            <div className="col-md-6">
              <label className="form-label fw-semibold">File Type</label>
              <input
                className="form-control"
                value={form.file_type}
                onChange={(e) => update('file_type', e.target.value)}
                placeholder="e.g. PDF, Image, Video"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="uploaded">Uploaded</option>
                <option value="in_review">In Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="waiting">Waiting</option>
              </select>
            </div>
          </div>
        )}

        {activeType === 'activity' && (
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label fw-semibold">Activity Type</label>
              <select
                className="form-select"
                value={form.activity_type}
                onChange={(e) => update('activity_type', e.target.value)}
              >
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="reminder">Reminder</option>
                <option value="meeting">Meeting</option>
                <option value="system">System</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Tag</label>
              <select className="form-select" value={form.tag} onChange={(e) => update('tag', e.target.value)}>
                <option value="General">General</option>
                <option value="Development">Development</option>
                <option value="Testing">Testing</option>
                <option value="Behaviour">Behaviour</option>
                <option value="Payment">Payment</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Activity Date</label>
              <input
                type="date"
                className="form-control"
                value={form.start_date}
                onChange={(e) => update('start_date', e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
