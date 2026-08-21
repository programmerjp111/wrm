import { useEffect, useRef, useState } from 'react';
import { toasts } from '../../utils/toasts';
import RichTextEditor from '../../components/common/RichTextEditor';
import Modal from '../../components/modals/Modal';

const blank = { title: '', shoot_duration: '', price: '', description: '' };

export default function PackageFormModal({ open, onClose, onSubmit, pkg = null }) {
  const [form, setForm] = useState(blank);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (pkg) {
      setForm({
        title: pkg.title || '',
        shoot_duration: pkg.shoot_duration || '',
        price: pkg.price ?? '',
        description: pkg.description || '',
      });
      setPhotoFile(null);
      setPhotoPreview(pkg.photo_url || '');
    } else {
      setForm(blank);
      setPhotoFile(null);
      setPhotoPreview('');
    }
  }, [open, pkg]);

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  function handlePhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Photo must be an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Photo must be 5 MB or smaller.'); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError('');
  }

  async function handleSubmit() {
    if (!form.title.trim()) { setError('Title is required.'); return; }
    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('shoot_duration', form.shoot_duration.trim());
    fd.append('price', form.price || '');
    fd.append('description', form.description || '');
    if (photoFile) fd.append('photo', photoFile);
    setSubmitting(true);
    try {
      await onSubmit(fd);
      toasts.package.saved(!!pkg);
    } catch {
      toasts.package.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={pkg ? 'Edit Package' : 'Add Package'}
      width={680}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : pkg ? 'Save changes' : 'Add Package'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      {/* ── package photo ── */}
      <div className="mb-5">
        <label className="form-label fw-semibold">Package photo</label>
        <div
          className="border border-dashed border-secondary rounded-3 d-flex align-items-center justify-content-center overflow-hidden"
          style={{ height: 160, cursor: 'pointer', background: '#fafafa' }}
          role="button"
          onClick={() => fileRef.current?.click()}
        >
          {photoPreview ? (
            <img src={photoPreview} alt="Package" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div className="text-center text-muted">
              <i className="ki-duotone ki-picture fs-2x mb-2 d-block"><span className="path1" /><span className="path2" /></i>
              <span className="fs-8">Click to upload photo</span>
            </div>
          )}
        </div>
        {photoPreview && (
          <button type="button" className="btn btn-sm btn-light-danger mt-2"
            onClick={() => { setPhotoFile(null); setPhotoPreview(''); }}>
            Remove photo
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChosen} />
      </div>

      {/* ── fields ── */}
      <div className="row g-4 mb-4">
        <div className="col-12">
          <label className="form-label fw-semibold">Title <span className="text-danger">*</span></label>
          <input className="form-control" placeholder="e.g. Standard Shoot" value={form.title} onChange={(e) => update('title', e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Shoot duration</label>
          <input className="form-control" placeholder="e.g. 2 hours" value={form.shoot_duration} onChange={(e) => update('shoot_duration', e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Price</label>
          <div className="input-group">
            <span className="input-group-text">$</span>
            <input type="number" min="0" step="0.01" className="form-control" placeholder="0.00" value={form.price} onChange={(e) => update('price', e.target.value)} />
          </div>
        </div>
      </div>

      <div>
        <label className="form-label fw-semibold">Description</label>
        <RichTextEditor
          value={form.description}
          placeholder="What's included in this package…"
          onChange={(html) => update('description', html)}
        />
      </div>
    </Modal>
  );
}
