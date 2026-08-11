import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Avatar from '../../components/common/Avatar';
import { currentUser } from '../../mock/currentUser';

export default function MyProfile() {
  const [fields, setFields] = useState({
    name: currentUser.name,
    email: currentUser.email,
    role: currentUser.role,
    phone: '(303) 555 0100',
  });

  function update(field, value) {
    setFields((f) => ({ ...f, [field]: value }));
  }

  return (
    <div>
      <PageHeader title="My Profile" description="Your account details as shown across the admin panel." />

      <div className="card">
        <div className="card-body">
          <div className="d-flex align-items-center gap-4 mb-8">
            <Avatar name={fields.name} src={currentUser.avatar} size={70} />
            <div>
              <div className="fw-bold fs-4 text-dark">{fields.name}</div>
              <div className="text-muted fs-7">{fields.role}</div>
            </div>
          </div>

          <div className="row g-4 mb-6">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Full name</label>
              <input className="form-control" value={fields.name} onChange={(e) => update('name', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Email</label>
              <input className="form-control" value={fields.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Role</label>
              <input className="form-control" value={fields.role} onChange={(e) => update('role', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Phone</label>
              <input className="form-control" value={fields.phone} onChange={(e) => update('phone', e.target.value)} />
            </div>
          </div>

          <div className="d-flex gap-2">
            <button type="button" className="btn btn-primary">Save changes</button>
            <button type="button" className="btn btn-light" onClick={() => setFields({
              name: currentUser.name, email: currentUser.email, role: currentUser.role, phone: '(303) 555 0100',
            })}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
