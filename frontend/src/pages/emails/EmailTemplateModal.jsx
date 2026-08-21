import { useEffect, useState } from 'react';
import { toasts } from '../../utils/toasts';
import Modal from '../../components/modals/Modal';
import RichTextEditor from '../../components/common/RichTextEditor';

const blank = { title: '', subject: '', body: '', status: 'active' };

export default function EmailTemplateModal({ open, onClose, onSubmit, template = null }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(template ? {
      title: template.title || '',
      subject: template.subject || '',
      body: template.body || '',
      status: template.status || 'active',
    } : blank);
  }, [open, template]);

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit() {
    if (!form.title.trim()) { setError('Title is required.'); return; }
    if (!form.subject.trim()) { setError('Subject is required.'); return; }
    setSubmitting(true);
    try {
      await onSubmit(form);
      toasts.email.saved(!!template);
    } catch {
      toasts.email.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={template ? 'Edit Template' : 'New Template'}
      width={700}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : template ? 'Save changes' : 'Create Template'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="mb-4">
        <label className="form-label fw-semibold">Title <span className="text-danger">*</span></label>
        <input
          className="form-control"
          placeholder="e.g. Welcome + app download"
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
        />
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Subject <span className="text-danger">*</span></label>
        <input
          className="form-control"
          placeholder="e.g. Welcome to Wilhelmina, [firstName]!"
          value={form.subject}
          onChange={(e) => update('subject', e.target.value)}
        />
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Body</label>
        <RichTextEditor
          value={form.body}
          placeholder="Hi [firstName],&#10;&#10;"
          onChange={(html) => update('body', html)}
        />
      </div>

      <div>
        <label className="form-label fw-semibold">Status</label>
        <select className="form-select" value={form.status} onChange={(e) => update('status', e.target.value)}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </Modal>
  );
}
