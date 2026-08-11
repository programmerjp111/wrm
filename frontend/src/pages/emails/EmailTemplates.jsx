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
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              <div className="card-title">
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
            </div>
          </div>
        </div>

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
    </div>
  );
}
