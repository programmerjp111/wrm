import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';
import { ruleTriggers } from '../../../mock/workflow';

const blankForm = { trigger: 'start', label: '' };

export default function RuleFormModal({ open, mode = 'add', initial, onClose, onSubmit }) {
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(mode === 'edit' && initial ? { trigger: initial.trigger, label: initial.label } : blankForm);
      setError('');
    }
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.label.trim()) { setError('Rule description is required.'); return; }
    setSubmitting(true);
    try {
      await onSubmit({ trigger: form.trigger, label: form.label.trim() });
      toasts.rule.saved(mode === 'edit');
    } catch {
      toasts.rule.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Configure Rule' : 'Add Rule'}
      width={520}
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save Changes' : 'Add Rule'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="mb-4">
        <label className="form-label fw-semibold">Trigger</label>
        <select className="form-select" value={form.trigger} onChange={(e) => update('trigger', e.target.value)}>
          {Object.entries(ruleTriggers).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="form-label fw-semibold">Description <span className="text-danger">*</span></label>
        <input
          className="form-control"
          placeholder="e.g. Send Email — NDA Ready to Start"
          value={form.label}
          onChange={(e) => update('label', e.target.value)}
        />
      </div>
    </Modal>
  );
}
