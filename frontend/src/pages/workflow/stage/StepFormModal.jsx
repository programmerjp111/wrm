import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';
import { stepActors, stepKinds } from '../../../mock/workflow';

const blankForm = { title: '', kind: 'view_content', actor: 'talent', note: '' };

export default function StepFormModal({ open, mode = 'add', initial, onClose, onSubmit }) {
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(mode === 'edit' && initial
        ? { title: initial.title, kind: initial.kind, actor: initial.actor, note: initial.note || '' }
        : blankForm);
      setError('');
    }
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleKindChange(kind) {
    setForm((f) => ({ ...f, kind, actor: stepKinds[kind].defaultActor }));
  }

  async function handleSubmit() {
    if (!form.title.trim()) { setError('Step title is required.'); return; }
    setSubmitting(true);
    try {
      await onSubmit({ ...form, title: form.title.trim(), note: form.note.trim() });
      toasts.step.saved(mode === 'edit');
    } catch {
      toasts.step.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Step' : 'Add Step'}
      width={560}
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save Changes' : 'Add Step'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="mb-4">
        <label className="form-label fw-semibold">Step Title <span className="text-danger">*</span></label>
        <input
          className="form-control"
          placeholder="e.g. Upload self-tape"
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
        />
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Step Type</label>
          <select className="form-select" value={form.kind} onChange={(e) => handleKindChange(e.target.value)}>
            {Object.entries(stepKinds).map(([key, k]) => (
              <option key={key} value={key}>{k.label}</option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Who does this</label>
          <select className="form-select" value={form.actor} onChange={(e) => update('actor', e.target.value)}>
            {Object.entries(stepActors).map(([key, a]) => (
              <option key={key} value={key}>{a.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="form-label fw-semibold">Notes</label>
        <textarea
          className="form-control"
          rows={3}
          placeholder="What happens on this step, any conditions or follow-up"
          value={form.note}
          onChange={(e) => update('note', e.target.value)}
        ></textarea>
      </div>
    </Modal>
  );
}
