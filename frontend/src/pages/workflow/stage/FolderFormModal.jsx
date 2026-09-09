import { useEffect, useState } from 'react';
import Modal from '../../../components/modals/Modal';

export default function FolderFormModal({ open, initial = null, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!initial;

  useEffect(() => {
    if (open) {
      setName(initial ? (typeof initial === 'string' ? initial : initial.name || '') : '');
      setError('');
    }
  }, [open, initial]);

  async function handleSubmit() {
    if (!name.trim()) {
      setError('Folder name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(name.trim());
      onClose();
    } catch (err) {
      console.error(err);
      setError(`Failed to ${isEdit ? 'rename' : 'create'} folder.`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Rename Folder' : 'Create Folder'}
      width={420}
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save' : 'Create Folder'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
        </>
      }
    >
      <div>
        <label className="form-label fw-semibold">Folder Name <span className="text-danger">*</span></label>
        <input
          className={`form-control ${error ? 'is-invalid' : ''}`}
          placeholder="e.g. Stage Documents"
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
