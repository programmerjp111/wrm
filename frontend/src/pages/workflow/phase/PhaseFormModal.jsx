import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';

const blankForm = { name: '', descriptions: '', duration: '' };

export default function PhaseFormModal({ open, mode = 'add', initial, onClose, onSubmit }) {
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initial
        ? { name: initial.name || '', descriptions: initial.descriptions || '', duration: initial.duration ?? '' }
        : blankForm);
      setError('');
    }
  }, [open, initial]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) { setError('Phase name is required.'); return; }
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        descriptions: form.descriptions.trim(),
        duration: form.duration ? Number(form.duration) : null,
      });
      toasts.phase.saved(mode === 'edit');
    } catch {
      toasts.phase.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Phase' : 'New Phase'}
      width={480}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save Changes' : 'Create Phase'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="mb-4">
        <label className="form-label fw-semibold">Phase Name <span className="text-danger">*</span></label>
        <input
          className="form-control"
          placeholder="e.g. Phase 5 - Placement"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
        />
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Phase Details</label>
        <textarea
          className="form-control"
          rows={3}
          placeholder="What happens during this phase"
          value={form.descriptions}
          onChange={(e) => update('descriptions', e.target.value)}
        />
      </div>

      <div>
        <label className="form-label fw-semibold">Duration (Days)</label>
        <input
          type="number"
          min="0"
          className="form-control"
          placeholder="e.g. 90"
          value={form.duration}
          onChange={(e) => update('duration', e.target.value)}
        />
      </div>
    </Modal>
  );
}
