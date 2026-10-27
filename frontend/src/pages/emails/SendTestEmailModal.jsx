import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';

export default function SendTestEmailModal({ open, onClose, templateId, currentSubject, currentBody }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmail('');
      setError('');
      setSuccess(false);
    }
  }, [open]);

  async function handleSend() {
    if (!email.trim()) { setError('Email address is required.'); return; }
    setSending(true);
    setError('');
    try {
      const res = await fetch(`/api/email-templates/${templateId || '0'}/send-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email.trim(),
          subject: currentSubject,
          body: currentBody,
        }),
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('Server error — please restart the backend.'); }
      if (!res.ok) throw new Error(data.message);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send Test Email"
      width={480}
      disableClose={sending}
      footer={
        success ? (
          <button type="button" className="btn btn-light" onClick={onClose}>Close</button>
        ) : (
          <>
            <button type="button" className="btn btn-primary px-6" onClick={handleSend} disabled={sending}>
              {sending ? 'Sending…' : 'Send'}
            </button>
            <button type="button" className="btn btn-light" onClick={onClose} disabled={sending}>Cancel</button>
          </>
        )
      }
    >
      {success ? (
        <div className="text-center py-6">
          <i className="ki-duotone ki-check-circle fs-3x text-success mb-4 d-block">
            <span className="path1" /><span className="path2" />
          </i>
          <div className="fw-semibold fs-5 text-dark mb-1">Test Email Sent Successfully!</div>
          <p className="text-muted fs-7">The test email has been dispatched with the Wilhelmina branded design.</p>
        </div>
      ) : (
        <div>
          <div>
            <label className="form-label fw-semibold">Send to <span className="text-danger">*</span></label>
            <input
              type="email"
              className={`form-control ${error ? 'is-invalid' : ''}`}
              placeholder="e.g. recipient@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
            />
            {error && <div className="invalid-feedback d-block">{error}</div>}
          </div>
        </div>
      )}
    </Modal>
  );
}
