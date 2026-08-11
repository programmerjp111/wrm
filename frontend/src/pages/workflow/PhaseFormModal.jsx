import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';

const blankForm = { name: '', details: '', days: '' };

export default function PhaseFormModal({ open, mode = 'add', initial, onClose, onSubmit }) {
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(initial ? { name: initial.name || '', details: initial.details || '', days: initial.days ?? '' } : blankForm);
      setError('');
    }
  }, [open, initial]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit() {
    if (!form.name.trim()) {
      setError('Phase name is required.');
      return;
    }
    onSubmit({
      name: form.name.trim(),
      details: form.details.trim(),
      days: form.days ? Number(form.days) : 0,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Phase' : 'New Phase'}
      width={560}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit}>
            {mode === 'edit' ? 'Save Changes' : 'Create Phase'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose}>Cancel</button>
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
        <input
          className="form-control"
          placeholder="What happens during this phase"
          value={form.details}
          onChange={(e) => update('details', e.target.value)}
        />
      </div>

      <div>
        <label className="form-label fw-semibold">Duration (Days)</label>
        <input
          type="number"
          min="0"
          className="form-control"
          placeholder="Days"
          value={form.days}
          onChange={(e) => update('days', e.target.value)}
        />
      </div>
    </Modal>
  );
}
