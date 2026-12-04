import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import { toasts } from '../../utils/toasts';
import {
  roster, talentDetail, journey, reminderHistory, talentFiles, talentNotes, talentActivity,
} from '../../mock/talent';

const TABS = ['Overview', 'Journey', 'Files', 'Notes'];

const STATUS_TONE = { Completed: 'success', 'In progress': 'primary', Locked: 'muted' };
const FILE_STATUS_TONE = { Approved: 'success', Waiting: 'warning', 'In review': 'primary', Issued: 'muted' };

function buildFormState(dbTalent, fallback) {
  if (dbTalent) {
    return {
      full_name: dbTalent.full_name || '',
      preferred_name: dbTalent.preferred_name || '',
      dob: dbTalent.dob || '',
      email: dbTalent.email || '',
      phone: dbTalent.phone || '',
      guardian_name: dbTalent.guardian_name || '',
      address: dbTalent.address || '',
      instagram: dbTalent.instagram || '',
      emergency_contact_name: dbTalent.emergency_contact_name || '',
      height: dbTalent.height || '',
      bust: dbTalent.bust || '',
      waist: dbTalent.waist || '',
      hips: dbTalent.hips || '',
      shoe: dbTalent.shoe || '',
      dress: dbTalent.dress || '',
      hair: dbTalent.hair || '',
      eyes: dbTalent.eyes || '',
      type: dbTalent.type || 'Model',
      division: dbTalent.division || '',
      location: dbTalent.location || 'In town',
      agent_id: dbTalent.agent_id ? String(dbTalent.agent_id) : '',
      assignedAgentName: dbTalent.agent
        ? `${dbTalent.agent.first_name || ''} ${dbTalent.agent.last_name || ''}`.trim()
        : 'Unassigned',
      workflowName: dbTalent.workflow?.name || 'No workflow',
    };
  }

  const pd = Object.fromEntries(talentDetail.personalDetails);
  const ms = Object.fromEntries(talentDetail.measurements);
  return {
    full_name: fallback?.name || pd['Full name'] || '',
    preferred_name: pd['Preferred name'] || '',
    dob: pd['Date of birth'] || '',
    email: pd['Email'] || '',
    phone: pd['Phone'] || '',
    guardian_name: pd['Guardian'] || '',
    address: pd['Address'] || '',
    instagram: pd['Instagram'] || '',
    emergency_contact_name: pd['Emergency contact'] || '',
    height: ms['Height'] || '',
    bust: ms['Bust'] || '',
    waist: ms['Waist'] || '',
    hips: ms['Hips'] || '',
    shoe: ms['Shoe'] || '',
    dress: ms['Dress'] || '',
    hair: ms['Hair'] || '',
    eyes: ms['Eyes'] || '',
    type: fallback?.type || talentDetail.agency.type,
    division: fallback?.division || talentDetail.agency.division,
    location: talentDetail.agency.location,
    agent_id: '',
    assignedAgentName: fallback?.agent || talentDetail.agency.assignedAgent,
    workflowName: talentDetail.agency.workflow,
  };
}

export default function TalentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Overview');
  const [noteBody, setNoteBody] = useState('');
  const [notes, setNotes] = useState(talentNotes);
  const [dbTalent, setDbTalent] = useState(null);
  const [agents, setAgents] = useState([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fallback = roster.find((r) => r.id === id) || roster[0];
  const [form, setForm] = useState(() => buildFormState(null, fallback));

  useEffect(() => {
    fetch('/api/agents')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => { if (Array.isArray(rows)) setAgents(rows); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setEditing(false);
    if (!id || Number.isNaN(Number(id))) {
      setDbTalent(null);
      setForm(buildFormState(null, roster.find((r) => r.id === id) || roster[0]));
      return;
    }
    fetch(`/api/talents/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setDbTalent(data);
          setForm(buildFormState(data, fallback));
        }
      })
      .catch(() => {});
  }, [id]);

  function updateField(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleStartEdit() {
    setTab('Overview');
    setEditing(true);
  }

  function handleCancelEdit() {
    setForm(buildFormState(dbTalent, fallback));
    setEditing(false);
  }

  async function handleSaveProfile() {
    if (!dbTalent) {
      setEditing(false);
      return;
    }
    if (!form.full_name.trim()) {
      toasts.talent.error('Full name is required.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          preferred_name: form.preferred_name.trim() || null,
          dob: form.dob || null,
          phone: form.phone || null,
          guardian_name: form.guardian_name || null,
          address: form.address || null,
          instagram: form.instagram || null,
          emergency_contact_name: form.emergency_contact_name || null,
          height: form.height || null,
          bust: form.bust || null,
          waist: form.waist || null,
          hips: form.hips || null,
          shoe: form.shoe || null,
          dress: form.dress || null,
          hair: form.hair || null,
          eyes: form.eyes || null,
          division: form.division || null,
          location: form.location || 'In town',
          agent_id: form.agent_id ? Number(form.agent_id) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to update talent profile.');

      setDbTalent(data);
      setForm(buildFormState(data, fallback));
      setEditing(false);
      toasts.talent.saved(true, data.full_name);
    } catch (err) {
      toasts.talent.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleAddNote() {
    if (!noteBody.trim()) return;
    setNotes((n) => [
      { author: 'Holly Hyatt', tag: 'General', pinned: false, when: 'Just now', body: noteBody.trim() },
      ...n,
    ]);
    setNoteBody('');
  }

  const displayName = dbTalent ? dbTalent.full_name : fallback.name;
  const displayType = dbTalent ? dbTalent.type : fallback.type;
  const displayDivision = dbTalent ? (dbTalent.division || '—') : fallback.division;
  const displayWorkflow = dbTalent ? (dbTalent.workflow?.name || 'No workflow') : talentDetail.workflow;
  const displaySigned = dbTalent
    ? (dbTalent.signed_at ? `Signed ${dbTalent.signed_at}` : `Status: ${dbTalent.status || 'invited'}`)
    : talentDetail.signed;

  const personalFields = [
    { key: 'full_name', label: 'Full name', type: 'text' },
    { key: 'preferred_name', label: 'Preferred name', type: 'text' },
    { key: 'dob', label: 'Date of birth', type: dbTalent ? 'date' : 'text' },
    { key: 'email', label: 'Email', type: 'email', locked: true },
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'guardian_name', label: 'Guardian', type: 'text' },
    { key: 'address', label: 'Address', type: 'text' },
    { key: 'instagram', label: 'Instagram', type: 'text' },
    { key: 'emergency_contact_name', label: 'Emergency contact', type: 'text' },
  ];

  const measurementFields = [
    { key: 'height', label: 'Height' },
    { key: 'bust', label: 'Bust' },
    { key: 'waist', label: 'Waist' },
    { key: 'hips', label: 'Hips' },
    { key: 'shoe', label: 'Shoe' },
    { key: 'dress', label: 'Dress' },
    { key: 'hair', label: 'Hair' },
    { key: 'eyes', label: 'Eyes' },
  ];

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-4">
        <span className="fs-7 text-primary fw-semibold" role="button" onClick={() => navigate('/talent')}>
          ← Talents
        </span>
      </div>

      <div className="card mb-6">
        <div className="card-body d-flex align-items-center flex-wrap gap-4">
          <Avatar name={displayName} size={60} />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="fw-bold m-0">{displayName}</h2>
              <Badge tone="primary">{displayType}</Badge>
              <Badge tone="info">{displayDivision}</Badge>
              <Badge tone="success">{displayWorkflow}</Badge>
            </div>
            <div className="text-muted fs-7 mt-1">{displaySigned}</div>
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-light">Send reminder</button>
            <button type="button" className="btn btn-sm btn-light">Message</button>
          </div>
        </div>
      </div>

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

      {tab === 'Overview' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h3 className="card-title fw-bold mb-0">Personal Details</h3>
                <div className="d-flex gap-2">
                  {editing ? (
                    <>
                      <button type="button" className="btn btn-sm btn-light" onClick={handleCancelEdit} disabled={saving}>
                        Cancel
                      </button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveProfile} disabled={saving}>
                        {saving ? 'Saving…' : 'Save changes'}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-sm btn-light-primary" onClick={handleStartEdit}>
                      Edit profile
                    </button>
                  )}
                </div>
              </div>
              <div className="card-body">
                <div className="row g-4">
                  {personalFields.map((f) => (
                    <div className="col-md-4" key={f.key}>
                      <label className="form-label text-muted fs-8 mb-1">{f.label}</label>
                      <input
                        type={f.type}
                        className="form-control form-control-sm"
                        value={form[f.key] || ''}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        disabled={!editing || !!f.locked}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Measurements</h3></div>
              <div className="card-body">
                <div className="row g-4">
                  {measurementFields.map((f) => (
                    <div className="col-md-3" key={f.key}>
                      <label className="form-label text-muted fs-8 mb-1">{f.label}</label>
                      <input
                        className="form-control form-control-sm"
                        value={form[f.key] || ''}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        disabled={!editing}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card mb-4">
              <div className="card-header"><h3 className="card-title fw-bold">Agency</h3></div>
              <div className="card-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Type</label>
                  <select className="form-select form-select-sm" value={form.type} disabled>
                    <option value="Model">Model</option>
                    <option value="Talent">Talent</option>
                    <option value="Both">Both</option>
                  </select>
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Division</label>
                  <input
                    className="form-control form-control-sm"
                    value={form.division}
                    onChange={(e) => updateField('division', e.target.value)}
                    disabled={!editing}
                  />
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Location</label>
                  <select
                    className="form-select form-select-sm"
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    disabled={!editing}
                  >
                    <option value="In town">In town</option>
                    <option value="Out of town">Out of town</option>
                  </select>
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Assigned agent</label>
                  {dbTalent ? (
                    <select
                      className="form-select form-select-sm"
                      value={form.agent_id}
                      onChange={(e) => updateField('agent_id', e.target.value)}
                      disabled={!editing}
                    >
                      <option value="">Unassigned</option>
                      {agents.map((a) => (
                        <option key={a.id} value={String(a.id)}>
                          {`${a.first_name || ''} ${a.last_name || ''}`.trim() || a.email}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="form-control form-control-sm"
                      value={form.assignedAgentName}
                      disabled
                    />
                  )}
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Workflow</label>
                  <input className="form-control form-control-sm" value={form.workflowName} disabled />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Progress</h3></div>
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Stages completed</span>
                  <span className="fw-bold">{talentDetail.progress.stagesCompleted}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Currently open</span>
                  <span className="fw-bold">{talentDetail.progress.currentlyOpen}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Days in workflow</span>
                  <span className="fw-bold">{talentDetail.progress.daysInWorkflow}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Waiting on talent</span>
                  <span className="fw-bold text-warning">{talentDetail.progress.waitingOnTalent}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'Journey' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title fw-bold">Current Journey</h3>
                  <div className="text-muted fs-7">
                    {displayWorkflow} · the talent sees exactly these steps in this order
                  </div>
                </div>
              </div>
              <div className="card-body">
                {journey.map((stage) => (
                  <div key={stage.name} className="mb-4 pb-4 border-bottom border-secondary border-opacity-25">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className="fw-semibold text-dark">{stage.name}</span>
                      <Badge tone={STATUS_TONE[stage.status]}>{stage.status}</Badge>
                      <span className="text-muted fs-8 ms-auto">{stage.when}</span>
                    </div>
                    {stage.steps.map((s, i) => (
                      <div key={i} className="fs-7 text-muted ms-4">— {s.label}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card mb-4">
              <div className="card-header"><h3 className="card-title fw-bold">Send a Reminder</h3></div>
              <div className="card-body d-flex flex-column gap-3">
                <select className="form-select form-select-sm">
                  <option>Self-Tape Workshop upload reminder</option>
                  <option>Development homework reminder</option>
                </select>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-primary flex-grow-1">Send email</button>
                  <button type="button" className="btn btn-sm btn-light flex-grow-1">Send push</button>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Reminder History</h3></div>
              <div className="card-body">
                {reminderHistory.map((r) => (
                  <div key={r.title} className="mb-3">
                    <div className="fw-semibold text-dark fs-7">{r.title}</div>
                    <div className="text-muted fs-8">{r.when} · {r.by}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'Files' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <select className="form-select form-select-solid">
                <option>All types</option><option>Signed documents</option><option>Images</option><option>Video</option>
              </select>
            </div>
            <div className="card-toolbar">
              <button type="button" className="btn btn-sm btn-light-primary">Download ZIP</button>
            </div>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-4">
                <thead>
                  <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                    <th>File</th><th>Type</th><th>From step</th><th>Uploaded</th><th>Status</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 fw-semibold">
                  {talentFiles.map((f) => (
                    <tr key={f.name}>
                      <td className="text-dark">{f.name}</td>
                      <td>{f.type}</td>
                      <td>{f.fromStep}</td>
                      <td>{f.uploaded}</td>
                      <td><Badge tone={FILE_STATUS_TONE[f.status]}>{f.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'Notes' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-body">
                <textarea
                  className="form-control mb-3"
                  rows={3}
                  placeholder="Add a note about this talent…"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                ></textarea>
                <div className="d-flex align-items-center gap-3">
                  <select className="form-select form-select-sm w-auto">
                    <option>General</option><option>Development</option><option>Testing</option>
                    <option>Behaviour</option><option>Payment</option>
                  </select>
                  <div className="form-check">
                    <input className="form-check-input" type="checkbox" id="pinNote" />
                    <label className="form-check-label fs-7" htmlFor="pinNote">Pin to the top</label>
                  </div>
                  <button type="button" className="btn btn-sm btn-primary ms-auto" onClick={handleAddNote}>
                    Add note
                  </button>
                </div>
              </div>
            </div>

            {notes.map((n, i) => (
              <div className="card mb-3" key={i}>
                <div className="card-body">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <span className="fw-semibold text-dark">{n.author}</span>
                    <Badge tone="secondary">{n.tag}</Badge>
                    {n.pinned && <Badge tone="warning">Pinned</Badge>}
                    <span className="text-muted fs-8 ms-auto">{n.when}</span>
                  </div>
                  <div className="fs-7 text-gray-700">{n.body}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="col-lg-4">
            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Activity</h3></div>
              <div className="card-body">
                {talentActivity.map((a, i) => (
                  <div key={i} className="d-flex flex-column mb-3">
                    <span className="fs-7 text-dark">{a.text}</span>
                    <span className="fs-9 text-muted">{a.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
