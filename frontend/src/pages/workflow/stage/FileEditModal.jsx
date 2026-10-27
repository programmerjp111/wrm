import { useEffect, useRef, useState } from 'react';
import Modal from '../../../components/modals/Modal';
import Icon from '../../../components/common/Icon';

export default function FileEditModal({ open, fileDoc = null, onClose, onSubmit }) {
  const [newFile, setNewFile] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setNewFile(null);
      setError('');
    }
  }, [open]);

  async function handleSubmit() {
    if (!newFile) {
      setError('Please select a file to replace.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ newFile });
      onClose();
    } catch (err) {
      console.error(err);
      setError('Failed to update file.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Update File"
      width={440}
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting || !newFile}>
            {submitting ? 'Updating…' : 'Update File'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
        </>
      }
    >
      <div>
        <div className="border border-dashed border-secondary border-opacity-50 rounded-3 p-5 text-center">
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setNewFile(file);
                setError('');
              }
            }}
          />
          {newFile ? (
            <div className="d-flex align-items-center justify-content-between bg-light rounded-2 p-3">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <Icon name="file" className="fs-3 text-primary flex-shrink-0" />
                <span className="fw-semibold fs-7 text-dark text-truncate">{newFile.name}</span>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-sm btn-light text-muted ms-2 flex-shrink-0"
                onClick={() => setNewFile(null)}
                title="Remove selected file"
              >
                <Icon name="cross" className="fs-6" />
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-3">
                <Icon name="file" className="fs-2x text-muted" />
              </div>
              <button
                type="button"
                className="btn btn-light-primary btn-sm mb-2"
                onClick={() => fileInputRef.current?.click()}
              >
                <Icon name="upload" className="fs-6 me-1" /> Choose Replacement File
              </button>
              <div className="text-muted fs-9">
                Selecting a new file will replace the current file and permanently delete the old file from storage.
              </div>
            </div>
          )}
        </div>
        {error && <div className="text-danger fs-8 mt-2 text-center">{error}</div>}
      </div>
    </Modal>
  );
}
