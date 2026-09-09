import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';

export default function GroupFormModal({ open, initial, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(typeof initial === 'string' ? initial : initial?.name ?? '');
      setError('');
    }
  }, [open, initial]);

  async function handleSubmit() {
    if (!name.trim()) {
      setError('Group name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(name.trim());
      toasts.group.saved(!!initial);
      onClose();
    } catch (err) {
      console.error(err);
      toasts.group.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Rename Group' : 'Add Group'}
      width={420}
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : initial ? 'Save' : 'Add Group'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
        </>
      }
    >
      <div>
        <label className="form-label fw-semibold">Group Name <span className="text-danger">*</span></label>
        <input
          className={`form-control ${error ? 'is-invalid' : ''}`}
          placeholder="e.g. Document Signing"
          value={name}
          autoFocus
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => e.key === 'Enter' && !submitting && handleSubmit()}
        />
        {error && <div className="invalid-feedback">{error}</div>}
      </div>
    </Modal>
  );
}
