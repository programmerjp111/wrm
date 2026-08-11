import { useState } from 'react';
import Modal from './Modal';

const initialForm = { current: '', next: '', confirm: '' };

export default function ChangePasswordModal({ open, onClose }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit() {
    if (!form.current || !form.next || !form.confirm) {
      setError('All fields are required.');
      return;
    }
    if (form.next !== form.confirm) {
      setError('New password and confirmation do not match.');
      return;
    }
    setError('');
    setForm(initialForm);
    onClose();
  }

  function handleClose() {
    setForm(initialForm);
    setError('');
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Change Password"
      width={480}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={handleClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit}>Update password</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="d-flex flex-column gap-4">
        <div>
          <label className="form-label fw-semibold">Current password</label>
          <input
            type="password"
            className="form-control"
            value={form.current}
            onChange={(e) => update('current', e.target.value)}
          />
        </div>
        <div>
          <label className="form-label fw-semibold">New password</label>
          <input
            type="password"
            className="form-control"
            value={form.next}
            onChange={(e) => update('next', e.target.value)}
          />
        </div>
        <div>
          <label className="form-label fw-semibold">Confirm new password</label>
          <input
            type="password"
            className="form-control"
            value={form.confirm}
            onChange={(e) => update('confirm', e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
