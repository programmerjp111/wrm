<<<<<<< HEAD
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import { photographers } from '../../mock/photographers';

const STATUS_TONE = { Selectable: 'success', Waitlist: 'warning', Hidden: 'muted' };

export default function Photographers() {
=======
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toasts } from '../../utils/toasts';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import AddPhotographerModal from './AddPhotographerModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';

const TYPE_LABEL = { represented: 'Represented', out_of_town: 'Out of town' };

export default function Photographers() {
  const { can, authHeader } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editPhotographer, setEditPhotographer] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/photographers', { headers: authHeader })

      .then((r) => r.json())
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd(formData) {
    const res = await fetch('/api/photographers', { method: 'POST', headers: authHeader, body: formData });
    const row = await res.json();
    setRows((r) => [row, ...r]);
    setAddOpen(false);
  }

  async function handleEdit(formData) {
    const res = await fetch(`/api/photographers/${editPhotographer.id}`, { method: 'PUT', headers: authHeader, body: formData });
    const updated = await res.json();
    setRows((r) => r.map((x) => (x.id === updated.id ? updated : x)));
    setEditPhotographer(null);
  }

  async function handleDelete(id) {
    await fetch(`/api/photographers/${id}`, { method: 'DELETE', headers: authHeader });
    setRows((r) => r.filter((x) => x.id !== id));
    toasts.photographer.deleted();
  }

>>>>>>> staging
  return (
    <div>
      <PageHeader
        title="Photographers & Packages"
        description="No in-app calendar. Talent select a photographer; the assigned agent is notified and books through Calendly and QuickBooks."
<<<<<<< HEAD
        actions={<button type="button" className="btn btn-primary">+ Add photographer</button>}
      />

      <div className="row g-4">
        {photographers.map((p) => (
          <div className="col-md-6 col-lg-4" key={p.name}>
            <div className="card h-100">
              <div className="card-body d-flex flex-column">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <Avatar name={p.name} size={45} />
                  <div>
                    <div className="fw-bold text-dark">{p.name}</div>
                    <div className="text-muted fs-8">{p.market}</div>
                  </div>
                  <Badge tone={STATUS_TONE[p.status]} className="ms-auto">{p.status}</Badge>
                </div>

                <div className="d-flex flex-column gap-2 mb-3">
                  {p.packages.map(([name, price]) => (
                    <div key={name} className="d-flex justify-content-between fs-7">
                      <span className="text-gray-700">{name}</span>
                      <span className="fw-semibold text-dark">{price}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-3 border-top border-secondary border-opacity-25 d-flex align-items-center justify-content-between">
                  <span className="fs-8 text-muted">Shown in {p.shownIn}</span>
                  <span className="fs-7 text-primary fw-semibold" role="button">Edit</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
=======
        actions={
          can('photographers', 'can_create') && (
            <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
              + Add photographer
            </button>
          )
        }
      />

      {loading ? (
        <div className="text-center py-10 text-muted">Loading…</div>
      ) : (
        <div className="row g-4">
          {rows.map((p) => (
            <div className="col-md-6 col-lg-4" key={p.id}>
              <div className="card h-100">
                <div className="card-body d-flex flex-column">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <Avatar name={`${p.first_name} ${p.last_name}`} src={p.profile_photo_url} size={45} />
                    <div>
                      <div
                        className="fw-bold text-dark"
                        role="button"
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/photographers/${p.id}`)}
                      >
                        {p.first_name} {p.last_name}
                      </div>
                      <div className="text-muted fs-8">{TYPE_LABEL[p.type] ?? p.type}</div>
                    </div>
                    {p.style && <Badge tone="primary" className="ms-auto">{p.style.name}</Badge>}
                  </div>

                  <div className="d-flex flex-column gap-1 fs-8 text-muted mb-3">
                    {p.email && <span>{p.email}</span>}
                    {p.phone_number && <span>{p.phone_number}</span>}
                    {p.rate && <span className="fw-semibold text-dark">${Number(p.rate).toFixed(2)} / day</span>}
                  </div>

                  <div className="mt-auto pt-3 border-top border-secondary border-opacity-25 d-flex align-items-center justify-content-between">
                    <span className="fs-8 text-muted">{p.instagram ? `@${p.instagram}` : '—'}</span>
                    <div className="d-flex gap-2">
                      {can('photographers', 'can_update') && (
                        <button
                          type="button"
                          className="btn btn-icon border-0 p-0"
                          style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Edit"
                          onClick={() => setEditPhotographer(p)}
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
                          onClick={() => setConfirmId(p.id)}
                        >
                          <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {rows.length === 0 && (
            <div className="col-12 text-center text-muted py-10">No photographers yet.</div>
          )}
        </div>
      )}

      <AddPhotographerModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />

      <AddPhotographerModal
        open={!!editPhotographer}
        onClose={() => setEditPhotographer(null)}
        onSubmit={handleEdit}
        photographer={editPhotographer}
      />

      <ConfirmDialog
        open={!!confirmId}
        onConfirm={() => { handleDelete(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />
>>>>>>> staging
    </div>
  );
}
