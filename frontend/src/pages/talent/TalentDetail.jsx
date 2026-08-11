import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import {
  roster, talentDetail, journey, reminderHistory, talentFiles, talentNotes, talentActivity,
} from '../../mock/talent';

const TABS = ['Overview', 'Journey', 'Files', 'Notes'];

const STATUS_TONE = { Completed: 'success', 'In progress': 'primary', Locked: 'muted' };
const FILE_STATUS_TONE = { Approved: 'success', Waiting: 'warning', 'In review': 'primary', Issued: 'muted' };

export default function TalentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Overview');
  const [noteBody, setNoteBody] = useState('');
  const [notes, setNotes] = useState(talentNotes);

  const person = roster.find((r) => r.id === id) || roster[0];

  function handleAddNote() {
    if (!noteBody.trim()) return;
    setNotes((n) => [
      { author: 'Holly Hyatt', tag: 'General', pinned: false, when: 'Just now', body: noteBody.trim() },
      ...n,
    ]);
    setNoteBody('');
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-4">
        <span className="fs-7 text-primary fw-semibold" role="button" onClick={() => navigate('/talent')}>
          ← Talents
        </span>
      </div>

      <div className="card mb-6">
        <div className="card-body d-flex align-items-center flex-wrap gap-4">
          <Avatar name={person.name} size={60} />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="fw-bold m-0">{person.name}</h2>
              <Badge tone="primary">{person.type}</Badge>
              <Badge tone="info">{person.division}</Badge>
              <Badge tone="success">{talentDetail.workflow}</Badge>
            </div>
            <div className="text-muted fs-7 mt-1">{talentDetail.signed}</div>
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-light">Send reminder</button>
            <button type="button" className="btn btn-sm btn-light">Message</button>
            <button type="button" className="btn btn-sm btn-light-primary">Edit profile</button>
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
              <div className="card-header"><h3 className="card-title fw-bold">Personal Details</h3></div>
              <div className="card-body">
                <div className="row g-4">
                  {talentDetail.personalDetails.map(([label, value]) => (
                    <div className="col-md-4" key={label}>
                      <label className="form-label text-muted fs-8 mb-1">{label}</label>
                      <input className="form-control form-control-sm" defaultValue={value} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Measurements</h3></div>
              <div className="card-body">
                <div className="row g-4">
                  {talentDetail.measurements.map(([label, value]) => (
                    <div className="col-md-3" key={label}>
                      <label className="form-label text-muted fs-8 mb-1">{label}</label>
                      <input className="form-control form-control-sm" defaultValue={value} />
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
                  <select className="form-select form-select-sm" defaultValue={talentDetail.agency.type}>
                    <option>Model</option><option>Talent</option><option>Both</option>
                  </select>
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Division</label>
                  <input className="form-control form-control-sm" defaultValue={talentDetail.agency.division} />
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Location</label>
                  <input className="form-control form-control-sm" defaultValue={talentDetail.agency.location} />
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Assigned agent</label>
                  <input className="form-control form-control-sm" defaultValue={talentDetail.agency.assignedAgent} />
                </div>
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Workflow</label>
                  <input className="form-control form-control-sm" defaultValue={talentDetail.agency.workflow} />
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
                    {talentDetail.agency.workflow} · the talent sees exactly these steps in this order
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
