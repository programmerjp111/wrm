import { useEffect, useState } from 'react';
import { toasts } from '../../utils/toasts';
import Modal from '../../components/modals/Modal';

const blank = { name: '', description: '', status: 'default' };

export default function WorkflowFormDrawer({ open, onClose, onSubmit, workflow = null }) {
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [submitting, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(workflow ? { name: workflow.name, description: workflow.description || '', status: workflow.status } : blank);
  }, [open, workflow]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) { setErrors({ name: 'Name is required.' }); return; }
    setSaving(true);
    try {
      await onSubmit(form);
      toasts.workflow.saved(!!workflow);
    } catch {
      toasts.workflow.error();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={workflow ? 'Edit Workflow' : 'New Workflow'}
      width={480}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : workflow ? 'Save changes' : 'Add Workflow'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      <div className="mb-5">
        <label className="form-label fw-semibold">Name <span className="text-danger">*</span></label>
        <input
          className={`form-control ${errors.name ? 'is-invalid' : ''}`}
          placeholder="e.g. New Faces development v1.5"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
        />
        {errors.name && <div className="invalid-feedback">{errors.name}</div>}
      </div>

      <div className="mb-5">
        <label className="form-label fw-semibold">Description</label>
        <textarea
          className="form-control"
          rows={4}
          placeholder="Optional description"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      <div>
        <label className="form-label fw-semibold">Status</label>
        <select
          className="form-select"
          value={form.status}
          onChange={(e) => update('status', e.target.value)}
        >
          <option value="default">Draft</option>
          <option value="published">Published</option>
        </select>
      </div>
    </Modal>
  );
}
