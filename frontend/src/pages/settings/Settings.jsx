import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import { generalFields, divisions, duties } from '../../mock/settings';

const TABS = ['General Settings', 'Agent Types'];

export default function Settings() {
  const [tab, setTab] = useState(TABS[0]);
  const [fields, setFields] = useState(generalFields);

  function update(field, value) {
    setFields((f) => ({ ...f, [field]: value }));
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
                <input
                  className="form-control"
                  value={fields.businessName}
                  onChange={(e) => update('businessName', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Contact email</label>
                <input
                  className="form-control"
                  value={fields.contactEmail}
                  onChange={(e) => update('contactEmail', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Instagram URL</label>
                <input
                  className="form-control"
                  value={fields.instagramUrl}
                  onChange={(e) => update('instagramUrl', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Facebook URL</label>
                <input
                  className="form-control"
                  value={fields.facebookUrl}
                  onChange={(e) => update('facebookUrl', e.target.value)}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold">Address</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={fields.address}
                  onChange={(e) => update('address', e.target.value)}
                ></textarea>
              </div>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-primary">Save changes</button>
              <button type="button" className="btn btn-light" onClick={() => setFields(generalFields)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'Agent Types' && (
        <div className="d-flex flex-column gap-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Divisions</h3>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table align-middle table-row-dashed fs-6 gy-4">
                  <thead>
                    <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                      <th>Name</th><th>Description</th><th>Count</th><th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-600 fw-semibold">
                    {divisions.map((d) => (
                      <tr key={d.name}>
                        <td className="text-dark">{d.name}</td>
                        <td>{d.description}</td>
                        <td>{d.count} talent</td>
                        <td className="text-end">
                          <span className="text-primary fs-7 me-3" role="button">Edit</span>
                          <span className="text-danger fs-7" role="button">✕</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Duties</h3>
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
                    {duties.map((d) => (
                      <tr key={d.name}>
                        <td className="text-dark">{d.name}</td>
                        <td>{d.description}</td>
                        <td className="text-end">
                          <span className="text-primary fs-7 me-3" role="button">Edit</span>
                          <span className="text-danger fs-7" role="button">✕</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
