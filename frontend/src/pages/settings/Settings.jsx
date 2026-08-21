import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const TABS = ['General Settings', 'Agent Types', 'Photographer Styles'];

const TIMEZONES = Intl.supportedValuesOf('timeZone');

const blankAgency = {
  business_name: '', contact_email: '', instagram: '',
  facebook: '', address: '', timezone: 'America/Denver',
};

// ─── reusable inline row editor ──────────────────────────────────────────────
function AgentTypeRow({ row, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: row.name, description: row.description });
  const [confirmOpen, setConfirmOpen] = useState(false);

  function save() {
    onSave(row.id, form);
    setEditing(false);
  }

  if (editing) {
    return (
      <tr>
        <td>
          <input
            className="form-control form-control-sm"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </td>
        <td>
          <input
            className="form-control form-control-sm"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </td>
        <td className="text-end">
          <button className="btn btn-sm btn-primary me-2" onClick={save}>Save</button>
          <button className="btn btn-sm btn-light" onClick={() => setEditing(false)}>Cancel</button>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td className="text-dark">{row.name}</td>
      <td>{row.description}</td>
      <td className="text-end">
        <div className="d-flex gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-icon btn-light-primary"
            style={{ width: 36, height: 36 }}
            title="Edit"
            onClick={() => setEditing(true)}
          >
            <i className="ki-duotone ki-pencil fs-4"><span className="path1" /><span className="path2" /></i>
          </button>
          <ConfirmDialog
            open={confirmOpen}
            onConfirm={() => { setConfirmOpen(false); onDelete(row.id); }}
            onCancel={() => setConfirmOpen(false)}
          />
          <button
            type="button"
            className="btn btn-icon btn-light-danger"
            style={{ width: 36, height: 36 }}
            title="Delete"
            onClick={() => setConfirmOpen(true)}
          >
            <i className="ki-duotone ki-trash fs-4"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── add row form ─────────────────────────────────────────────────────────────
function AddTypeRow({ type, onAdd }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  function submit() {
    if (!form.name.trim()) return;
    onAdd({ type, ...form });
    setForm({ name: '', description: '' });
    setOpen(false);
  }

  if (!open) {
    return (
      <tr>
        <td colSpan={3}>
          <button className="btn btn-sm btn-light-primary" onClick={() => setOpen(true)}>
            + Add {type === 'divisions' ? 'Division' : type === 'duties' ? 'Duty' : 'Style'}
          </button>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td>
        <input
          autoFocus
          className="form-control form-control-sm"
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </td>
      <td>
        <input
          className="form-control form-control-sm"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        />
      </td>
      <td className="text-end">
        <button className="btn btn-sm btn-primary me-2" onClick={submit}>Add</button>
        <button className="btn btn-sm btn-light" onClick={() => setOpen(false)}>Cancel</button>
      </td>
    </tr>
  );
}

// ─── main ─────────────────────────────────────────────────────────────────────
export default function Settings() {
  const [tab, setTab] = useState(TABS[0]);

  // agency details
  const [agency, setAgency] = useState(blankAgency);
  const [agencyOriginal, setAgencyOriginal] = useState(blankAgency);
  const [agencySaving, setAgencySaving] = useState(false);
  const [agencyMsg, setAgencyMsg] = useState('');

  // agent types
  const [divisions, setDivisions] = useState([]);
  const [duties, setDuties] = useState([]);

  // photographer styles
  const [photoStyles, setPhotoStyles] = useState([]);

  // ── fetch agency details ──
  useEffect(() => {
    fetch('/api/agency-details')
      .then((r) => r.json())
      .then((data) => { setAgency(data); setAgencyOriginal(data); })
      .catch(console.error);
  }, []);

  // ── fetch photographer styles ──
  useEffect(() => {
    fetch('/api/photographer-styles')
      .then((r) => r.json()).then(setPhotoStyles).catch(console.error);
  }, []);

  // ── fetch agent types ──
  useEffect(() => {
    fetch('/api/agent-types?type=divisions')
      .then((r) => r.json()).then(setDivisions).catch(console.error);
    fetch('/api/agent-types?type=duties')
      .then((r) => r.json()).then(setDuties).catch(console.error);
  }, []);

  // ── save agency details ──
  async function saveAgency() {
    setAgencySaving(true);
    setAgencyMsg('');
    try {
      const res = await fetch('/api/agency-details', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agency),
      });
      const data = await res.json();
      setAgency(data);
      setAgencyOriginal(data);
      setAgencyMsg('Saved successfully.');
    } catch {
      setAgencyMsg('Failed to save.');
    } finally {
      setAgencySaving(false);
    }
  }

  // ── agent type CRUD ──
  async function addType(payload) {
    const res = await fetch('/api/agent-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const row = await res.json();
    if (payload.type === 'divisions') setDivisions((d) => [...d, row]);
    else setDuties((d) => [...d, row]);
  }

  async function saveType(id, payload) {
    const res = await fetch(`/api/agent-types/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const row = await res.json();
    setDivisions((d) => d.map((x) => (x.id === id ? row : x)));
    setDuties((d) => d.map((x) => (x.id === id ? row : x)));
  }

  async function deleteType(id) {
    await fetch(`/api/agent-types/${id}`, { method: 'DELETE' });
    setDivisions((d) => d.filter((x) => x.id !== id));
    setDuties((d) => d.filter((x) => x.id !== id));
  }

  // ── photographer style CRUD ──
  async function addPhotoStyle(payload) {
    const res = await fetch('/api/photographer-styles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const row = await res.json();
    setPhotoStyles((s) => [...s, row]);
  }

  async function savePhotoStyle(id, payload) {
    const res = await fetch(`/api/photographer-styles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const row = await res.json();
    setPhotoStyles((s) => s.map((x) => (x.id === id ? row : x)));
  }

  async function deletePhotoStyle(id) {
    await fetch(`/api/photographer-styles/${id}`, { method: 'DELETE' });
    setPhotoStyles((s) => s.filter((x) => x.id !== id));
  }

  return (
    <div>
      <PageHeader title="Settings" />

      <ul className="nav nav-pills mb-6">
        {TABS.map((t) => (
          <li className="nav-item" key={t}>
            <button
              type="button"
              className={`nav-link btn btn-sm ${tab === t ? 'btn-dark' : 'btn-light'} me-2`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          </li>
        ))}
      </ul>

      {/* ── General Settings ── */}
      {tab === 'General Settings' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title fw-bold">Agency details</h3>
          </div>
          <div className="card-body">
            <div className="text-muted fs-7 mb-5">
              Agency details used across the talent app, emails and documents.
            </div>
            <div className="row g-4 mb-6">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Business name</label>
                <input className="form-control" value={agency.business_name}
                  onChange={(e) => setAgency((a) => ({ ...a, business_name: e.target.value }))} />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Contact email</label>
                <input type="email" className="form-control" value={agency.contact_email}
                  onChange={(e) => setAgency((a) => ({ ...a, contact_email: e.target.value }))} />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Instagram URL</label>
                <input className="form-control" value={agency.instagram}
                  onChange={(e) => setAgency((a) => ({ ...a, instagram: e.target.value }))} />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Facebook URL</label>
                <input className="form-control" value={agency.facebook}
                  onChange={(e) => setAgency((a) => ({ ...a, facebook: e.target.value }))} />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Timezone</label>
                <select className="form-select" value={agency.timezone}
                  onChange={(e) => setAgency((a) => ({ ...a, timezone: e.target.value }))}>
                  {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold">Address</label>
                <textarea className="form-control" rows={3} value={agency.address}
                  onChange={(e) => setAgency((a) => ({ ...a, address: e.target.value }))} />
              </div>
            </div>
            {agencyMsg && (
              <div className={`alert py-2 mb-4 ${agencyMsg.includes('Failed') ? 'alert-danger' : 'alert-success'}`}>
                {agencyMsg}
              </div>
            )}
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-primary" onClick={saveAgency} disabled={agencySaving}>
                {agencySaving ? 'Saving…' : 'Save changes'}
              </button>
              <button type="button" className="btn btn-light" onClick={() => setAgency(agencyOriginal)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Photographer Styles ── */}
      {tab === 'Photographer Styles' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title fw-bold">Photographer Styles</h3>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-4">
                <thead>
                  <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                    <th>Name</th><th>Description</th><th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 fw-semibold">
                  {photoStyles.map((r) => (
                    <AgentTypeRow key={r.id} row={r} onSave={savePhotoStyle} onDelete={deletePhotoStyle} />
                  ))}
                  <AddTypeRow type="photographer-style" onAdd={(payload) => addPhotoStyle({ name: payload.name, description: payload.description })} />
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Agent Types ── */}
      {tab === 'Agent Types' && (
        <div className="d-flex flex-column gap-6">
          {[
            { label: 'Divisions', type: 'divisions', rows: divisions },
            { label: 'Duties', type: 'duties', rows: duties },
          ].map(({ label, type, rows }) => (
            <div className="card" key={type}>
              <div className="card-header">
                <h3 className="card-title fw-bold">{label}</h3>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table align-middle table-row-dashed fs-6 gy-4">
                    <thead>
                      <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                        <th>Name</th><th>Description</th><th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-gray-600 fw-semibold">
                      {rows.map((r) => (
                        <AgentTypeRow key={r.id} row={r} onSave={saveType} onDelete={deleteType} />
                      ))}
                      <AddTypeRow type={type} onAdd={addType} />
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
