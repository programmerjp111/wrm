<<<<<<< HEAD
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

=======
import { useEffect, useRef, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Avatar from '../../components/common/Avatar';

const blank = {
  first_name: '', last_name: '', email: '', phone_number: '',
  instagram: '', tiktok: '', bio: '',
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export default function MyProfile() {
  const [form, setForm] = useState(blank);
  const [original, setOriginal] = useState(blank);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => r.json())
      .then((data) => {
        const f = {
          first_name: data.first_name ?? '',
          last_name: data.last_name ?? '',
          email: data.email ?? '',
          phone_number: data.phone_number ?? '',
          instagram: data.instagram ?? '',
          tiktok: data.tiktok ?? '',
          bio: data.bio ?? '',
        };
        setForm(f);
        setOriginal(f);
        setPhotoPreview(data.profile_photo_url ?? '');
      })
      .catch(console.error);
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handlePhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setPhotoError('Must be an image file.'); return; }
    if (file.size > MAX_PHOTO_BYTES) { setPhotoError('Must be 2 MB or smaller.'); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
    setPhotoError('');
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
    setRemovePhoto(true);
  }

  async function handleSave() {
    setSaving(true);
    setMsg('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photoFile) fd.append('profile_photo', photoFile);
      if (removePhoto) fd.append('remove_photo', 'true');

      const res = await fetch('/api/profile', { method: 'PUT', body: fd });
      const data = await res.json();
      const f = {
        first_name: data.first_name ?? '',
        last_name: data.last_name ?? '',
        email: data.email ?? '',
        phone_number: data.phone_number ?? '',
        instagram: data.instagram ?? '',
        tiktok: data.tiktok ?? '',
        bio: data.bio ?? '',
      };
      setForm(f);
      setOriginal(f);
      setPhotoFile(null);
      setRemovePhoto(false);
      setPhotoPreview(data.profile_photo_url ?? '');
      setMsg('Saved successfully.');
    } catch {
      setMsg('Failed to save.');
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setForm(original);
    setPhotoFile(null);
    setRemovePhoto(false);
    setPhotoPreview('');
    setMsg('');
    // re-fetch to restore original photo preview
    fetch('/api/profile').then((r) => r.json()).then((d) => setPhotoPreview(d.profile_photo_url ?? '')).catch(() => { });
  }

  const fullName = `${form.first_name} ${form.last_name}`.trim();
  const initials = [form.first_name, form.last_name].map((p) => p.trim()[0]).filter(Boolean).join('').toUpperCase();

>>>>>>> staging
  return (
    <div>
      <PageHeader title="My Profile" description="Your account details as shown across the admin panel." />

      <div className="card">
        <div className="card-body">
<<<<<<< HEAD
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
=======

          {/* Avatar row */}
          <div className="d-flex align-items-center gap-4 mb-8">
            <div className="position-relative">
              <div
                className="symbol symbol-70px symbol-circle cursor-pointer border border-secondary"
                role="button" tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile" style={{ objectFit: 'cover' }} />
                ) : (
                  <span className="symbol-label bg-light-primary text-primary fw-bold fs-2">
                    {initials || <i className="ki-duotone ki-user fs-2x text-primary"><span className="path1" /><span className="path2" /></i>}
                  </span>
                )}
              </div>
              {photoPreview && (
                <button
                  type="button"
                  className="btn btn-icon btn-circle btn-danger shadow position-absolute top-0 end-0"
                  style={{ width: 22, height: 22, marginTop: 4 }}
                  onClick={handleRemovePhoto}
                  aria-label="Remove photo"
                >
                  <i className="ki-duotone ki-cross fs-7 text-white"><span className="path1" /><span className="path2" /></i>
                </button>
              )}
            </div>
            <div>
              <div className="fw-bold fs-4 text-dark">{fullName || '—'}</div>
              <div className="text-muted fs-7">Admin</div>
              <div className="fs-8 text-muted mt-1">Click photo to change · JPG or PNG, up to 2 MB</div>
              {photoError && <div className="text-danger fs-8 mt-1">{photoError}</div>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChosen} />
          </div>

          {/* Fields */}
          <div className="row g-4 mb-6">
            <div className="col-md-6">
              <label className="form-label fw-semibold">First name</label>
              <input className="form-control" value={form.first_name} onChange={(e) => update('first_name', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Last name</label>
              <input className="form-control" value={form.last_name} onChange={(e) => update('last_name', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Email</label>
              <input type="email" className="form-control" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Phone number</label>
              <input type="tel" className="form-control" value={form.phone_number} onChange={(e) => update('phone_number', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Instagram</label>
              <div className="input-group">
                <span className="input-group-text">@</span>
                <input className="form-control" placeholder="username" value={form.instagram} onChange={(e) => update('instagram', e.target.value)} />
              </div>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">TikTok</label>
              <div className="input-group">
                <span className="input-group-text">@</span>
                <input className="form-control" placeholder="username" value={form.tiktok} onChange={(e) => update('tiktok', e.target.value)} />
              </div>
            </div>
            <div className="col-12">
              <label className="form-label fw-semibold">Bio</label>
              <textarea className="form-control" rows={4} value={form.bio} onChange={(e) => update('bio', e.target.value)} />
            </div>
          </div>

          {msg && (
            <div className={`alert py-2 mb-4 ${msg.includes('Failed') ? 'alert-danger' : 'alert-success'}`}>
              {msg}
            </div>
          )}

          <div className="d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" className="btn btn-light" onClick={handleCancel} disabled={saving}>Cancel</button>
          </div>

>>>>>>> staging
        </div>
      </div>
    </div>
  );
}
