import { useEffect, useRef, useState } from 'react';
import { toasts } from '../../utils/toasts';
import RichTextEditor from '../../components/common/RichTextEditor';
import Modal from '../../components/modals/Modal';

const blankForm = {
  firstName: '', lastName: '', division_id: '', duty_id: '',
  agencyNumber: '', phone: '', email: '', bio: '', instagram: '', tiktok: '',
};

const blankErrors = {
  firstName: '', lastName: '', division_id: '', duty_id: '', email: '', photo: '',
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function cleanHandle(value) {
  return value.trim().replace(/^@+/, '');
}

// agent = null → add mode, agent = {...} → edit mode
export default function AddAgentModal({ open, onClose, onSubmit, agent = null }) {
  const [form, setForm] = useState(blankForm);
  const [photoFile, setPhotoFile] = useState(null);   // File object for upload
  const [photoPreview, setPhotoPreview] = useState(''); // base64 preview only
  const [errors, setErrors] = useState(blankErrors);
  const [divisions, setDivisions] = useState([]);
  const [duties, setDuties] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // load divisions & duties from API when modal opens
  useEffect(() => {
    if (!open) return;
    fetch('/api/agent-types?type=divisions').then((r) => r.json()).then(setDivisions).catch(console.error);
    fetch('/api/agent-types?type=duties').then((r) => r.json()).then(setDuties).catch(console.error);
  }, [open]);

  // populate form when opening
  useEffect(() => {
    if (!open) return;
    setErrors(blankErrors);
    if (agent) {
      setForm({
        firstName: agent.first_name,
        lastName: agent.last_name,
        division_id: agent.division_id ?? '',
        duty_id: agent.duty_id ?? '',
        agencyNumber: agent.agency_number ?? '',
        phone: agent.phone_number ?? '',
        email: agent.email ?? '',
        bio: agent.bio ?? '',
        instagram: agent.instagram ?? '',
        tiktok: agent.tiktok ?? '',
      });
      setPhotoFile(null);
      setPhotoPreview(agent.profile_photo_url ?? '');
    } else {
      setForm(blankForm);
      setPhotoFile(null);
      setPhotoPreview('');
    }
  }, [open, agent]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
  }

  async function validateEmailUniqueness(value) {
    const email = value.trim();
    if (!email) return '';

    const params = new URLSearchParams({ email });
    if (agent?.id) params.set('exclude_id', String(agent.id));

    try {
      const res = await fetch(`/api/agents/check-email?${params.toString()}`);
      const data = await res.json();
      return data.exists ? 'This email is already in use. Please try another one.' : '';
    } catch {
      return '';
    }
  }

  function handlePhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setErrors((e) => ({ ...e, photo: 'Profile photo must be an image file.' })); return; }
    if (file.size > MAX_PHOTO_BYTES) { setErrors((e) => ({ ...e, photo: 'Profile photo must be 2 MB or smaller.' })); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setErrors((er) => ({ ...er, photo: '' }));
  }

  async function handleSubmit() {
    const errs = { ...blankErrors };
    if (!form.firstName.trim()) errs.firstName = 'First name is required.';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required.';
    if (!form.division_id) errs.division_id = 'Please select a division.';
    if (!form.duty_id) errs.duty_id = 'Please select a duty.';

    const trimmedEmail = form.email.trim();
    if (trimmedEmail) {
      const duplicateEmailError = await validateEmailUniqueness(trimmedEmail);
      if (duplicateEmailError) errs.email = duplicateEmailError;
    }

    if (Object.values(errs).some(Boolean)) { setErrors(errs); return; }

    const fd = new FormData();
    fd.append('first_name', form.firstName.trim());
    fd.append('last_name', form.lastName.trim());
    fd.append('division_id', form.division_id);
    fd.append('duty_id', form.duty_id);
    fd.append('agency_number', form.agencyNumber.trim());
    fd.append('phone_number', form.phone.trim());
    fd.append('email', trimmedEmail.toLowerCase());
    fd.append('bio', form.bio || '');
    fd.append('instagram', cleanHandle(form.instagram));
    fd.append('tiktok', cleanHandle(form.tiktok));
    if (photoFile) fd.append('profile_photo', photoFile);
    setSubmitting(true);
    try {
      await onSubmit(fd);
      toasts.agent.saved(!!agent);
    } catch (err) {
      if (err.message === 'This email is already in use. Please try another one.') {
        setErrors((prev) => ({ ...prev, email: err.message }));
      } else {
        toasts.agent.error();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const initials = [form.firstName, form.lastName]
    .map((p) => p.trim()[0]).filter(Boolean).join('').toUpperCase();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={agent ? 'Edit Agent' : 'Add Agent'}
      width={720}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : agent ? 'Save changes' : 'Add Agent'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      <div className="row g-5 mb-5">
        <div className="col-md-4">
          <label className="form-label fw-semibold">Profile photo</label>
          <div className="d-flex flex-column align-items-center py-4 px-3">
            <div className="position-relative">
              <div
                className="symbol symbol-100px symbol-circle cursor-pointer border border-secondary"
                role="button" tabIndex={0}
                aria-label={photoPreview ? 'Change profile photo' : 'Upload profile photo'}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile preview" style={{ objectFit: 'cover' }} />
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
                  aria-label="Remove profile photo"
                >
                  <i className="ki-duotone ki-cross fs-7 text-white"><span className="path1" /><span className="path2" /></i>
                </button>
              )}
            </div>
          </div>
          <div className="fs-8 text-muted mt-2">JPG or PNG, up to 2 MB. Square images look best.</div>
          {errors.photo && <div className="text-danger fs-8 mt-1">{errors.photo}</div>}
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChosen} />
        </div>

        <div className="col-md-8">
          {/* <div className="mb-4">
            <label className="form-label fw-semibold">First name <span className="text-danger">*</span></label>
            <input className={`form-control ${errors.firstName ? 'is-invalid' : ''}`} placeholder="e.g. Holly" value={form.firstName}
              onChange={(e) => update('firstName', e.target.value)} />
            {errors.firstName && <div className="invalid-feedback">{errors.firstName}</div>}
          </div>
          <div>
            <label className="form-label fw-semibold">Last name <span className="text-danger">*</span></label>
            <input className={`form-control ${errors.lastName ? 'is-invalid' : ''}`} placeholder="e.g. Hyatt" value={form.lastName}
              onChange={(e) => update('lastName', e.target.value)} />
            {errors.lastName && <div className="invalid-feedback">{errors.lastName}</div>}
          </div> */}
          <div className="row g-4 mb-4">
            <div className="col-md-6">
              <label className="form-label fw-semibold">First name <span className="text-danger">*</span></label>
              <input className={`form-control ${errors.firstName ? 'is-invalid' : ''}`} placeholder="e.g. Holly" value={form.firstName}
                onChange={(e) => update('firstName', e.target.value)} />
              {errors.firstName && <div className="invalid-feedback">{errors.firstName}</div>}
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Last name <span className="text-danger">*</span></label>
              <input className={`form-control ${errors.lastName ? 'is-invalid' : ''}`} placeholder="e.g. Hyatt" value={form.lastName}
                onChange={(e) => update('lastName', e.target.value)} />
              {errors.lastName && <div className="invalid-feedback">{errors.lastName}</div>}
            </div>
          </div>
          <div>
            <label className="form-label fw-semibold">Email</label>
            <input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`} placeholder="e.g. agent@agency.com" value={form.email}
              onChange={(e) => update('email', e.target.value)}
              onBlur={async (e) => {
                const msg = await validateEmailUniqueness(e.target.value);
                if (msg) setErrors((prev) => ({ ...prev, email: msg }));
              }} />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>
        </div>

      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Agent division <span className="text-danger">*</span></label>
          <select className={`form-select ${errors.division_id ? 'is-invalid' : ''}`} value={form.division_id} onChange={(e) => update('division_id', e.target.value)}>
            <option value="">Select a division</option>
            {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {errors.division_id && <div className="invalid-feedback">{errors.division_id}</div>}
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Agent duty <span className="text-danger">*</span></label>
          <select className={`form-select ${errors.duty_id ? 'is-invalid' : ''}`} value={form.duty_id} onChange={(e) => update('duty_id', e.target.value)}>
            <option value="">Select a duty</option>
            {duties.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {errors.duty_id && <div className="invalid-feedback">{errors.duty_id}</div>}
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Agency number</label>
          <input className="form-control" placeholder="e.g. WM-4821" value={form.agencyNumber}
            onChange={(e) => update('agencyNumber', e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Phone number</label>
          <input type="tel" className="form-control" placeholder="e.g. (212) 555 0148" value={form.phone}
            onChange={(e) => update('phone', e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Instagram</label>
          <div className="input-group">
            <span className="input-group-text">@</span>
            <input className="form-control" placeholder="username" value={form.instagram}
              onChange={(e) => update('instagram', e.target.value)} />
          </div>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">TikTok</label>
          <div className="input-group">
            <span className="input-group-text">@</span>
            <input className="form-control" placeholder="username" value={form.tiktok}
              onChange={(e) => update('tiktok', e.target.value)} />
          </div>
        </div>
      </div>

      <div>
        <label className="form-label fw-semibold">Bio</label>
        <RichTextEditor
          value={form.bio}
          placeholder="Short background — divisions worked, specialties, years at the agency"
          onChange={(html) => update('bio', html)}
        />
      </div>
    </Modal>
  );
}
