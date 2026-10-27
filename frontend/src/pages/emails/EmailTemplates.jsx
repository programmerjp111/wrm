<<<<<<< HEAD
import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import { emails, mergeFields, emailPhases } from '../../mock/emails';

const STATUS_TONE = { Live: 'success', Edited: 'warning', New: 'primary' };

export default function EmailTemplates() {
  const defaultTemplate = emails.find((e) => e.status === 'Edited') || emails[0];
  const [selected, setSelected] = useState(defaultTemplate);

  return (
    <div>
      <PageHeader title="Email Templates" description="The triggered transactional emails that fire on workflow events." />

      <div className="row g-4">
=======
import { useEffect, useState } from 'react';
import { toasts } from '../../utils/toasts';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import EmailTemplateModal from './EmailTemplateModal';
import SendTestEmailModal from './SendTestEmailModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import RichTextEditor from '../../components/common/RichTextEditor';
import WilhelminaEmailWrapper from '../../components/email/WilhelminaEmailWrapper';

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
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' | 'preview'
  const [agency, setAgency] = useState(null);

  async function load() {
    try {
      const rows = await fetch('/api/email-templates').then((r) => r.json());
      setTemplates(rows);
      if (!selected && rows.length) pick(rows[0]);
    } catch (err) {
      console.error(err);
    }
  }

  function pick(t) {
    setSelected(t);
    setTitle(t.title);
    setStatus(t.status);
    setSubject(t.subject);
    setBody(t.body || '');
  }

  useEffect(() => {
    load();
    fetch('/api/agency-details')
      .then((r) => r.json())
      .then((data) => { if (data && !data.message) setAgency(data); })
      .catch(console.error);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
      const cleanedBody = body ? body.replace(/(<p>\s*<br\s*\/?>\s*<\/p>)+/gi, '') : '';
      const row = await fetch(`/api/email-templates/${selected.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selected, title, status, subject, body: cleanedBody }),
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
        {/* Left List */}
>>>>>>> staging
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              <div className="card-title">
<<<<<<< HEAD
                <select className="form-select form-select-solid form-select-sm">
                  {emailPhases.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="card-toolbar">
                <button type="button" className="btn btn-sm btn-primary">+ New template</button>
              </div>
            </div>
            <div className="card-body p-0">
              {emails.map((e) => (
                <div
                  key={e.name}
                  role="button"
                  onClick={() => setSelected(e)}
                  className={`p-4 border-bottom border-secondary border-opacity-25 ${selected.name === e.name ? 'bg-light-primary' : ''}`}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="fw-semibold text-dark fs-7 flex-grow-1">{e.name}</span>
                    <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
                  </div>
                  <div className="fs-9 text-muted text-uppercase mb-1">Trigger · Locked</div>
                  <div className="fs-8 text-muted text-truncate">{e.trigger}</div>
                </div>
              ))}
=======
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
              {(() => {
                const filtered = templates.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
                if (!filtered.length) return (
                  <div className="text-center text-muted py-10 fs-7">No data found.</div>
                );
                return filtered.map((t) => (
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
                ));
              })()}
>>>>>>> staging
            </div>
          </div>
        </div>

<<<<<<< HEAD
        <div className="col-lg-8">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">{selected.name}</h3>
              <div className="card-toolbar">
                <button type="button" className="btn btn-sm btn-light me-2">Send test</button>
                <button type="button" className="btn btn-sm btn-primary">Save</button>
              </div>
            </div>
            <div className="card-body">
              <label className="form-label text-muted fs-8">Trigger — fixed by the workflow, not editable</label>
              <input className="form-control form-control-solid mb-4" value={selected.trigger} disabled />

              <label className="form-label fw-semibold">Subject</label>
              <input
                className="form-control mb-4"
                defaultValue={selected.subject || `${selected.name}`}
                key={`${selected.name}-subject`}
              />

              <div className="d-flex align-items-center gap-2 mb-2 border rounded-2 p-2">
                <button type="button" className="btn btn-sm btn-icon btn-light"><b>B</b></button>
                <button type="button" className="btn btn-sm btn-icon btn-light"><i>I</i></button>
                <button type="button" className="btn btn-sm btn-light">List</button>
                <button type="button" className="btn btn-sm btn-light">Link</button>
                <select className="form-select form-select-sm w-auto ms-auto">
                  <option>Insert merge field</option>
                  {mergeFields.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
              <textarea
                className="form-control mb-4"
                rows={8}
                defaultValue={selected.body || 'Hi [firstName],\n\n'}
                key={`${selected.name}-body`}
              ></textarea>

              <div className="d-flex flex-column gap-2">
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" defaultChecked id="alsoPush" />
                  <label className="form-check-label fs-7" htmlFor="alsoPush">Also send push</label>
                </div>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" defaultChecked id="copyAgent" />
                  <label className="form-check-label fs-7" htmlFor="copyAgent">Copy assigned agent</label>
                </div>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" id="manualReminder" />
                  <label className="form-check-label fs-7" htmlFor="manualReminder">Available as a manual reminder</label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
=======
        {/* Right Pane: Editor & Branded Preview */}
        <div className="col-lg-8">
          {selected ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title fw-bold">{selected.title}</h3>
                <div className="card-toolbar gap-2">
                  <button type="button" className="btn btn-sm btn-light-primary" onClick={() => setTestModalOpen(true)}>
                    Send test
                  </button>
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

                <div className="mb-4">
                  <label className="form-label fw-semibold">Subject</label>
                  <input
                    className="form-control"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                {/* Tabs: Editor | Preview */}
                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                  <div className="nav nav-tabs border-0">
                    <button
                      type="button"
                      className={`nav-link fw-semibold px-4 py-2 border-0 ${activeTab === 'editor' ? 'active bg-primary text-white rounded' : 'text-muted'}`}
                      onClick={() => setActiveTab('editor')}
                    >
                      Editor
                    </button>
                    <button
                      type="button"
                      className={`nav-link fw-semibold px-4 py-2 border-0 ${activeTab === 'preview' ? 'active bg-primary text-white rounded' : 'text-muted'}`}
                      onClick={() => setActiveTab('preview')}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {/* EDITOR TAB */}
                {activeTab === 'editor' && (
                  <div className="mb-4">
                    <RichTextEditor key={selected?.id} value={body} onChange={setBody} height={300} />
                  </div>
                )}

                {/* PREVIEW TAB: Renders reusable WilhelminaEmailWrapper design */}
                {activeTab === 'preview' && (
                  <div className="" style={{ backgroundColor: "#E7E7E7" }}>
                    <WilhelminaEmailWrapper content={body} address={agency?.address} />
                  </div>
                )}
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
        currentSubject={subject}
        currentBody={body}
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
>>>>>>> staging
    </div>
  );
}
