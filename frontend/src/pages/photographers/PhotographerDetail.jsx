import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import LightGallery from 'lightgallery/react';
import 'lightgallery/css/lightgallery.css';
import 'lightgallery/css/lg-zoom.css';
import 'lightgallery/css/lg-thumbnail.css';
import lgZoom from 'lightgallery/plugins/zoom';
import lgThumbnail from 'lightgallery/plugins/thumbnail';
import { toasts } from '../../utils/toasts';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import AddPhotographerModal from './AddPhotographerModal';
import PackageFormModal from './PackageFormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';

// const TABS = ['Overview', 'Packages', 'Gallery', 'Security'];
const TABS = ['Overview', 'Packages', 'Gallery'];
const TYPE_LABEL = { represented: 'Represented', out_of_town: 'Out of town' };

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="col-md-6">
      <label className="form-label text-muted fs-8 mb-1">{label}</label>
      <div className="fw-semibold text-dark fs-7">{value}</div>
    </div>
  );
}

export default function PhotographerDetail() {
  const { can, authHeader } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();


  const [photographer, setPhotographer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Overview');
  const [editOpen, setEditOpen] = useState(false);

  // packages
  const [packages, setPackages] = useState([]);
  const [pkgModal, setPkgModal] = useState(null);
  const [confirmPkgId, setConfirmPkgId] = useState(null);

  // gallery
  const [gallery, setGallery] = useState([]);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [confirmImgId, setConfirmImgId] = useState(null);
  const galleryInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceImgIdRef = useRef(null);

  useEffect(() => {
    fetch(`/api/photographers/${id}`, { headers: authHeader })
      .then((r) => r.json())
      .then(setPhotographer)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (tab !== 'Gallery') return;
    fetch(`/api/photographers/${id}/gallery`, { headers: authHeader })
      .then((r) => r.json())
      .then(setGallery)
      .catch(console.error);
  }, [id, tab]);

  async function handleGalleryUpload(files) {
    if (!files?.length) return;
    setGalleryUploading(true);
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('images', f));
    try {
      const res = await fetch(`/api/photographers/${id}/gallery`, { method: 'POST', headers: authHeader, body: fd });
      const added = await res.json();
      setGallery((g) => [...g, ...added]);
      toasts.gallery.uploaded();
    } catch { toasts.gallery.error(); }
    finally { setGalleryUploading(false); }
  }

  async function handleGalleryReplace(file) {
    if (!file || !replaceImgIdRef.current) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await fetch(`/api/photographers/${id}/gallery/${replaceImgIdRef.current}`, { method: 'PUT', headers: authHeader, body: fd });
      const updated = await res.json();
      setGallery((g) => g.map((x) => (x.id === updated.id ? updated : x)));
      toasts.gallery.replaced();
    } catch { toasts.gallery.error(); }
    finally { replaceImgIdRef.current = null; }
  }

  async function handleGalleryDelete(imgId) {
    await fetch(`/api/photographers/${id}/gallery/${imgId}`, { method: 'DELETE', headers: authHeader });
    setGallery((g) => g.filter((x) => x.id !== imgId));
    toasts.gallery.deleted();
  }

  useEffect(() => {
    if (tab !== 'Packages') return;
    fetch(`/api/photographers/${id}/packages`, { headers: authHeader })
      .then((r) => r.json())
      .then(setPackages)
      .catch(console.error);
  }, [id, tab]);

  async function handleAddPackage(fd) {
    const res = await fetch(`/api/photographers/${id}/packages`, { method: 'POST', headers: authHeader, body: fd });
    const row = await res.json();
    setPackages((p) => [...p, row]);
    setPkgModal(null);
  }

  async function handleEditPackage(fd) {
    const res = await fetch(`/api/photographers/${id}/packages/${pkgModal.pkg.id}`, { method: 'PUT', headers: authHeader, body: fd });
    const updated = await res.json();
    setPackages((p) => p.map((x) => (x.id === updated.id ? updated : x)));
    setPkgModal(null);
  }

  async function handleDeletePackage(pkgId) {
    await fetch(`/api/photographers/${id}/packages/${pkgId}`, { method: 'DELETE', headers: authHeader });
    setPackages((p) => p.filter((x) => x.id !== pkgId));
    toasts.package.deleted();
  }

  async function handleEdit(formData) {
    const res = await fetch(`/api/photographers/${id}`, { method: 'PUT', headers: authHeader, body: formData });
    const updated = await res.json();
    setPhotographer(updated);
    setEditOpen(false);
  }

  if (loading) return <div className="text-center py-10 text-muted">Loading…</div>;
  if (!photographer || photographer.message) {
    return <div className="text-center py-10 text-muted">Photographer not found.</div>;
  }

  const fullName = `${photographer.first_name} ${photographer.last_name}`;

  return (
    <div>
      {/* ── breadcrumb ── */}
      <div className="d-flex align-items-center gap-2 mb-4 fs-7">
        <span className="text-primary fw-semibold" role="button" onClick={() => navigate('/photographers')}>
          ← Photographers
        </span>
        <span className="text-muted">/</span>
        <span className="text-dark">{fullName}</span>
      </div>

      {/* ── header card ── */}
      <div className="card mb-6">
        <div className="card-body d-flex align-items-center flex-wrap gap-4">
          <Avatar name={fullName} src={photographer.profile_photo_url} size={64} />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="fw-bold m-0">{fullName}</h2>
              <Badge tone="primary">{TYPE_LABEL[photographer.type] ?? photographer.type}</Badge>
              {photographer.style && <Badge tone="info">{photographer.style.name}</Badge>}
            </div>
            <div className="text-muted fs-7 mt-1 d-flex gap-4 flex-wrap">
              {photographer.email && <span>{photographer.email}</span>}
              {photographer.phone_number && <span>{photographer.phone_number}</span>}
              {photographer.instagram && <span>@{photographer.instagram}</span>}
            </div>
          </div>
          {can('photographers', 'can_update') && (
            <button type="button" className="btn btn-light-primary btn-sm" onClick={() => setEditOpen(true)}>
              <i className="ki-duotone ki-pencil fs-6 me-1"><span className="path1" /><span className="path2" /></i>
              Edit
            </button>
          )}
        </div>
      </div>

      {/* ── tabs ── */}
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

      {/* ── Overview ── */}
      {tab === 'Overview' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-header"><h3 className="card-title fw-bold">Contact Details</h3></div>
              <div className="card-body">
                <div className="row g-4">
                  <InfoRow label="First name" value={photographer.first_name} />
                  <InfoRow label="Last name" value={photographer.last_name} />
                  <InfoRow label="Email" value={photographer.email} />
                  <InfoRow label="Phone number" value={photographer.phone_number} />
                  <InfoRow label="Website" value={photographer.website} />
                  <InfoRow label="Instagram" value={photographer.instagram ? `@${photographer.instagram}` : null} />
                </div>
              </div>
            </div>

            {photographer.bio && (
              <div className="card mb-4">
                <div className="card-header"><h3 className="card-title fw-bold">Bio</h3></div>
                <div
                  className="card-body fs-7 text-gray-700"
                  dangerouslySetInnerHTML={{ __html: photographer.bio }}
                />
              </div>
            )}

            {photographer.payment_terms && (
              <div className="card">
                <div className="card-header"><h3 className="card-title fw-bold">Payment Terms</h3></div>
                <div
                  className="card-body fs-7 text-gray-700"
                  dangerouslySetInnerHTML={{ __html: photographer.payment_terms }}
                />
              </div>
            )}
          </div>

          <div className="col-lg-4">
            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Details</h3></div>
              <div className="card-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Type</label>
                  <div className="fw-semibold text-dark fs-7">{TYPE_LABEL[photographer.type] ?? photographer.type}</div>
                </div>
                {photographer.style && (
                  <div>
                    <label className="form-label text-muted fs-8 mb-1">Style</label>
                    <div className="fw-semibold text-dark fs-7">{photographer.style.name}</div>
                  </div>
                )}
                {photographer.rate && (
                  <div>
                    <label className="form-label text-muted fs-8 mb-1">Rate</label>
                    <div className="fw-semibold text-dark fs-7">${Number(photographer.rate).toFixed(2)} / day</div>
                  </div>
                )}
                {photographer.resource_url && (
                  <div>
                    <label className="form-label text-muted fs-8 mb-1">Resource</label>
                    <a href={photographer.resource_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-light-primary w-100">
                      View Resource
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Packages ── */}
      {tab === 'Packages' && (
        <div>
          <div className="d-flex justify-content-end mb-4">
            {can('photographers', 'can_create') && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setPkgModal({ mode: 'add' })}>
                + Add Package
              </button>
            )}
          </div>

          {packages.length === 0 ? (
            <div className="card">
              <div className="card-body text-center text-muted py-10">No packages yet.</div>
            </div>
          ) : (
            <div className="row g-4">
              {packages.map((pkg) => (
                <div className="col-md-6 col-lg-4" key={pkg.id}>
                  <div className="card h-100">
                    {pkg.photo_url && (
                      <img src={pkg.photo_url} alt={pkg.title} className="card-img-top" style={{ height: 160, objectFit: 'cover' }} />
                    )}
                    <div className="card-body d-flex flex-column">
                      <div className="fw-bold text-dark fs-6 mb-1">{pkg.title}</div>
                      <div className="d-flex gap-3 fs-8 text-muted mb-3">
                        {pkg.shoot_duration && <span><i className="ki-duotone ki-time fs-7 me-1"><span className="path1" /><span className="path2" /></i>{pkg.shoot_duration}</span>}
                        {pkg.price && <span className="fw-semibold text-dark">${Number(pkg.price).toFixed(2)}</span>}
                      </div>
                      {pkg.description && (
                        <div className="fs-8 text-gray-600 mb-3" dangerouslySetInnerHTML={{ __html: pkg.description }} />
                      )}
                      <div className="mt-auto pt-3 border-top border-secondary border-opacity-25 d-flex gap-2 justify-content-end">
                        {can('photographers', 'can_update') && (
                          <button
                            type="button"
                            className="btn btn-icon border-0 p-0"
                            style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Edit"
                            onClick={() => setPkgModal({ mode: 'edit', pkg })}
                          >
                            <i className="ki-duotone ki-pencil fs-7 text-primary"><span className="path1" /><span className="path2" /></i>
                          </button>
                        )}
                        {can('photographers', 'can_delete') && (
                          <button
                            type="button"
                            className="btn btn-icon border-0 p-0"
                            style={{ width: '28px', height: '28px', backgroundColor: '#fff0f3', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Delete"
                            onClick={() => setConfirmPkgId(pkg.id)}
                          >
                            <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <PackageFormModal
            open={!!pkgModal}
            onClose={() => setPkgModal(null)}
            onSubmit={pkgModal?.mode === 'edit' ? handleEditPackage : handleAddPackage}
            pkg={pkgModal?.mode === 'edit' ? pkgModal.pkg : null}
          />

          <ConfirmDialog
            open={!!confirmPkgId}
            onConfirm={() => { handleDeletePackage(confirmPkgId); setConfirmPkgId(null); }}
            onCancel={() => setConfirmPkgId(null)}
          />
        </div>
      )}

      {/* ── Gallery ── */}
      {tab === 'Gallery' && (
        <div>
          {/* hidden inputs */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="d-none"
            onChange={(e) => { handleGalleryUpload(e.target.files); e.target.value = ''; }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            className="d-none"
            onChange={(e) => { handleGalleryReplace(e.target.files[0]); e.target.value = ''; }}
          />

          <div className="d-flex justify-content-end mb-4">
            {can('photographers', 'can_create') && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={galleryUploading}
                onClick={() => galleryInputRef.current.click()}
              >
                {galleryUploading ? 'Uploading…' : '+ Add Images'}
              </button>
            )}
          </div>

          {gallery.length === 0 ? (
            <div className="card">
              <div className="card-body text-center text-muted py-10">No images yet.</div>
            </div>
          ) : (
            <LightGallery
              plugins={[lgZoom, lgThumbnail]}
              elementClassNames="row g-3"
              selector=".lg-item"
            >
              {gallery.map((img) => (
                <div className="col-6 col-md-4 col-lg-3" key={img.id}>
                  <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}>
                    <a
                      className="lg-item"
                      data-src={img.image_url}
                      data-sub-html={`<p>${img.mime_type ?? ''}</p>`}
                    >
                      <img
                        src={img.image_url}
                        alt="gallery"
                        style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }}
                      />
                    </a>
                    <div
                      className="d-flex gap-1"
                      style={{ position: 'absolute', top: 6, right: 6 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {can('photographers', 'can_update') && (
                        <button
                          type="button"
                          className="btn btn-icon border-0 p-0"
                          style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Replace"
                          onClick={() => { replaceImgIdRef.current = img.id; replaceInputRef.current.click(); }}
                        >
                          <i className="ki-duotone ki-pencil fs-7 text-primary"><span className="path1" /><span className="path2" /></i>
                        </button>
                      )}
                      {can('photographers', 'can_delete') && (
                        <button
                          type="button"
                          className="btn btn-icon border-0 p-0"
                          style={{ width: '28px', height: '28px', backgroundColor: '#fff0f3', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Remove"
                          onClick={() => setConfirmImgId(img.id)}
                        >
                          <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </LightGallery>
          )}

          <ConfirmDialog
            open={!!confirmImgId}
            onConfirm={() => { handleGalleryDelete(confirmImgId); setConfirmImgId(null); }}
            onCancel={() => setConfirmImgId(null)}
          />
        </div>
      )}

      {/* ── Security (placeholder) ── */}
      {tab === 'Security' && (
        <div className="card">
          <div className="card-body text-center text-muted py-10">
            Security content coming soon.
          </div>
        </div>
      )}

      <AddPhotographerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEdit}
        photographer={photographer}
      />
    </div>
  );
}
