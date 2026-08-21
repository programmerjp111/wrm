import { useEffect, useRef, useState } from 'react';
import { toasts } from '../../utils/toasts';
import RichTextEditor from '../../components/common/RichTextEditor';
import Modal from '../../components/modals/Modal';

const blankForm = {
  type: 'represented',
  firstName: '', lastName: '', email: '', phoneNumber: '',
  website: '', photographer_style_id: '', resource: null,
  rate: '', instagram: '', bio: '', paymentTerms: '',
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function cleanHandle(v) { return v.trim().replace(/^@+/, ''); }

export default function AddPhotographerModal({ open, onClose, onSubmit, photographer = null }) {
  const [form, setForm] = useState(blankForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [styles, setStyles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const resourceInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/photographer-styles').then((r) => r.json()).then(setStyles).catch(console.error);
    setError('');
    if (photographer) {
      setForm({
        type: photographer.type || 'represented',
        firstName: photographer.first_name || '',
        lastName: photographer.last_name || '',
        email: photographer.email || '',
        phoneNumber: photographer.phone_number || '',
        website: photographer.website || '',
        photographer_style_id: photographer.photographer_style_id ?? '',
        resource: null,
        rate: photographer.rate ?? '',
        instagram: photographer.instagram || '',
        bio: photographer.bio || '',
        paymentTerms: photographer.payment_terms || '',
      });
      setPhotoFile(null);
      setPhotoPreview(photographer.profile_photo_url || '');
    } else {
      setForm(blankForm);
      setPhotoFile(null);
      setPhotoPreview('');
    }
  }, [open, photographer]);

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  function handlePhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Profile photo must be an image file.'); return; }
    if (file.size > MAX_PHOTO_BYTES) { setError('Profile photo must be 2 MB or smaller.'); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError('');
  }

  async function handleSubmit() {
    if (!form.firstName.trim() || !form.lastName.trim()) { setError('First name and last name are required.'); return; }
    if (!form.email.trim()) { setError('Email is required.'); return; }

    const fd = new FormData();
    fd.append('type', form.type);
    fd.append('first_name', form.firstName.trim());
    fd.append('last_name', form.lastName.trim());
    fd.append('email', form.email.trim());
    fd.append('phone_number', form.phoneNumber.trim());
    fd.append('website', form.website.trim());
    fd.append('photographer_style_id', form.photographer_style_id || '');
    fd.append('rate', form.rate || '');
    fd.append('instagram', cleanHandle(form.instagram));
    fd.append('bio', form.bio || '');
    fd.append('payment_terms', form.paymentTerms || '');
    if (photoFile) fd.append('profile_photo', photoFile);
    if (form.resource) fd.append('resource', form.resource);
    setSubmitting(true);
    try {
      await onSubmit(fd);
      toasts.photographer.saved(!!photographer);
    } catch {
      toasts.photographer.error();
    } finally {
      setSubmitting(false);
    }
  }

  const initials = [form.firstName, form.lastName].map((p) => p.trim()[0]).filter(Boolean).join('').toUpperCase();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={photographer ? 'Edit Photographer' : 'Add Photographer'}
      width={820}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : photographer ? 'Save changes' : 'Add Photographer'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="row g-5 mb-5">
        {/* ── profile photo ── */}
        <div className="col-md-4">
          <label className="form-label fw-semibold">Profile photo</label>
          <div className="d-flex flex-column align-items-center py-4 px-3">
            <div className="position-relative">
              <div
                className="symbol symbol-100px symbol-circle cursor-pointer border border-secondary"
                role="button" tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="Preview" style={{ objectFit: 'cover' }} />
                ) : (
                  <span className="symbol-label bg-light-primary text-primary fw-bold fs-2">
                    {initials || <i className="ki-duotone ki-user fs-2x text-primary"><span className="path1" /><span className="path2" /></i>}
                  </span>
                )}
              </div>
              {photoPreview && (
                <button
                  type="button"
                  className="btn btn-icon btn-circle btn-danger shadow position-absolute top-0 end-0 translate-middle-y"
                  style={{ width: 22, height: 22, margin: '10px 0' }}
                  onClick={(e) => { e.stopPropagation(); setPhotoFile(null); setPhotoPreview(''); }}
                >
                  <i className="ki-duotone ki-cross fs-7 text-white"><span className="path1" /><span className="path2" /></i>
                </button>
              )}
            </div>
          </div>
          <div className="fs-8 text-muted mt-2">JPG or PNG, up to 2 MB.</div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChosen} />
        </div>

        {/* ── core fields ── */}
        <div className="col-md-8">
          <div className="row g-4">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Type</label>
              <select className="form-select" value={form.type} onChange={(e) => update('type', e.target.value)}>
                <option value="represented">Represented</option>
                <option value="out_of_town">Out of town</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Photographer style</label>
              <select className="form-select" value={form.photographer_style_id} onChange={(e) => update('photographer_style_id', e.target.value)}>
                <option value="">Select a style</option>
                {styles.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">First name <span className="text-danger">*</span></label>
              <input className="form-control" placeholder="e.g. Jen" value={form.firstName} onChange={(e) => update('firstName', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Last name <span className="text-danger">*</span></label>
              <input className="form-control" placeholder="e.g. Lobo" value={form.lastName} onChange={(e) => update('lastName', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Email <span className="text-danger">*</span></label>
              <input type="email" className="form-control" placeholder="name@example.com" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Phone number</label>
              <input type="tel" className="form-control" placeholder="e.g. (212) 555 0148" value={form.phoneNumber} onChange={(e) => update('phoneNumber', e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Website</label>
          <input type="url" className="form-control" placeholder="https://example.com" value={form.website} onChange={(e) => update('website', e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Instagram</label>
          <div className="input-group">
            <span className="input-group-text">@</span>
            <input className="form-control" placeholder="username" value={form.instagram} onChange={(e) => update('instagram', e.target.value)} />
          </div>
        </div>
        {form.type === 'represented' && (
          <div className="col-md-6">
            <label className="form-label fw-semibold">Resource</label>
            <div className="input-group">
              <input type="text" className="form-control" readOnly placeholder="Select a file…" value={form.resource?.name ?? (photographer?.resource ? 'Existing file' : '')} />
              <button type="button" className="btn btn-light-primary" onClick={() => resourceInputRef.current?.click()}>Browse</button>
              {form.resource && (
                <button type="button" className="btn btn-light-danger" onClick={() => update('resource', null)}>
                  <i className="ki-duotone ki-cross fs-4"><span className="path1" /><span className="path2" /></i>
                </button>
              )}
            </div>
            <input ref={resourceInputRef} type="file" style={{ display: 'none' }} onChange={(e) => { update('resource', e.target.files?.[0] ?? null); e.target.value = ''; }} />
          </div>
        )}
        {form.type === 'out_of_town' && (
          <div className="col-md-6">
            <label className="form-label fw-semibold">Rate</label>
            <div className="input-group">
              <span className="input-group-text">$</span>
              <input type="number" min="0" step="0.01" className="form-control" placeholder="0.00" value={form.rate} onChange={(e) => update('rate', e.target.value)} />
            </div>
          </div>
        )}
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Bio</label>
        <RichTextEditor value={form.bio} placeholder="Short background, specialties, booking notes" onChange={(html) => update('bio', html)} />
      </div>

      <div>
        <label className="form-label fw-semibold">Payment terms</label>
        <RichTextEditor value={form.paymentTerms} placeholder="Deposit, invoice timing, payment methods, cancellation policy" onChange={(html) => update('paymentTerms', html)} />
      </div>
    </Modal>
  );
}
