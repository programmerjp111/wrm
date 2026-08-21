import { useEffect, useRef, useState } from 'react';
import { toasts } from '../../utils/toasts';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import { mergeFields, emailPhases } from '../../mock/emails';
import EmailTemplateModal from './EmailTemplateModal';
import SendTestEmailModal from './SendTestEmailModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const STATUS_TONE = { active: 'success', inactive: 'secondary' };

export default function EmailTemplates() {
  const [templates, setTemplates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('active');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');

  async function load() {
    const rows = await fetch('/api/email-templates').then((r) => r.json());
    setTemplates(rows);
    if (!selected && rows.length) pick(rows[0]);
  }

  function pick(t) {
    setSelected(t);
    setTitle(t.title);
    setStatus(t.status);
    setSubject(t.subject);
    setBody(t.body || '');
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCreate(form) {
    const row = await fetch('/api/email-templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).then((r) => r.json());
    setModalOpen(false);
    await load();
    pick(row);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const row = await fetch(`/api/email-templates/${selected.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selected, title, status, subject, body }),
      }).then((r) => r.json());
      await load();
      pick(row);
      toasts.email.saved(true);
    } catch {
      toasts.email.error();
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(t) {
    setConfirm({
      message: `Delete "${t.title}"?`,
      onConfirm: async () => {
        await fetch(`/api/email-templates/${t.id}`, { method: 'DELETE' });
        const remaining = templates.filter((r) => r.id !== t.id);
        setTemplates(remaining);
        if (selected?.id === t.id) pick(remaining[0] || null);
        toasts.email.deleted();
      },
    });
  }

  return (
    <div>
      <PageHeader title="Email Templates" description="" />

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              <div className="card-title">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Search templates…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="card-toolbar ms-2">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setModalOpen(true)}>
                  + New template
                </button>
              </div>
            </div>
            <div className="card-body p-0" style={{ maxHeight: 650, overflowY: 'auto' }}>
              {templates.filter((t) => t.title.toLowerCase().includes(search.toLowerCase())).map((t) => (
                <div
                  key={t.id}
                  role="button"
                  onClick={() => pick(t)}
                  className={`p-4 border-bottom border-secondary border-opacity-25 ${selected?.id === t.id ? 'bg-light-primary' : ''}`}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="fw-semibold text-dark fs-7 flex-grow-1">{t.title}</span>
                    <div className="d-flex flex-column align-items-end gap-1">
                      <Badge tone={STATUS_TONE[t.status]}>{t.status}</Badge>
                      <button
                        type="button"
                        className="btn btn-icon btn-sm btn-light-danger"
                        style={{ width: 22, height: 22 }}
                        onClick={(e) => { e.stopPropagation(); handleDelete(t); }}
                      >
                        <i className="ki-duotone ki-trash fs-7"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
                      </button>
                    </div>
                  </div>
                  <div className="fs-8 text-muted text-truncate">{t.subject}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          {selected ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title fw-bold">{selected.title}</h3>
                <div className="card-toolbar gap-2">
                  <button type="button" className="btn btn-sm btn-light-primary" onClick={() => setTestModalOpen(true)}>Send test</button>
                  <button type="button" className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
              <div className="card-body">
                <div className="row mb-4">
                  <div className="col">
                    <label className="form-label fw-semibold">Title</label>
                    <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div className="col-auto">
                    <label className="form-label fw-semibold">Status</label>
                    <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option value="active">active</option>
                      <option value="inactive">inactive</option>
                    </select>
                  </div>
                </div>
                <label className="form-label fw-semibold">Subject</label>
                <input
                  className="form-control mb-4"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />

                <div className="d-flex align-items-center gap-2 mb-2 border rounded-2 p-2">
                  <button type="button" className="btn btn-sm btn-icon btn-light"><b>B</b></button>
                  <button type="button" className="btn btn-sm btn-icon btn-light"><i>I</i></button>
                  <button type="button" className="btn btn-sm btn-light">List</button>
                  <button type="button" className="btn btn-sm btn-light">Link</button>
                  {/* <select className="form-select form-select-sm w-auto ms-auto" onChange={(e) => { if (e.target.value !== 'Insert merge field') setBody((b) => b + e.target.value); e.target.value = 'Insert merge field'; }}>
                    <option>Insert merge field</option>
                    {mergeFields.map((f) => <option key={f}>{f}</option>)}
                  </select> */}
                </div>
                <textarea
                  className="form-control mb-4"
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="card"><div className="card-body text-muted text-center py-10">Select a template</div></div>
          )}
        </div>
      </div>

      <SendTestEmailModal
        open={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        templateId={selected?.id}
      />

      <EmailTemplateModal
        open={modalOpen}
        template={null}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />

      <ConfirmDialog
        open={!!confirm}
        message={confirm?.message}
        onConfirm={() => { confirm?.onConfirm(); setConfirm(null); }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
