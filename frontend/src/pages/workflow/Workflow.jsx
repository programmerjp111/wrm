<<<<<<< HEAD
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import { workflows } from '../../mock/workflow';

export default function Workflow() {
  const navigate = useNavigate();
=======
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toasts } from '../../utils/toasts';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import WorkflowFormDrawer from './WorkflowFormDrawer';

export default function Workflow() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editWorkflow, setEditWorkflow] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = () =>
    fetch('/api/workflows').then((r) => r.json()).then(setWorkflows).catch(console.error);

  useEffect(() => { load(); }, []);

  async function handleSubmit(form) {
    const url = editWorkflow ? `/api/workflows/${editWorkflow.id}` : '/api/workflows';
    const method = editWorkflow ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    setDrawerOpen(false);
    setEditWorkflow(null);
    load();
  }

  async function handleDelete() {
    await fetch(`/api/workflows/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    load();
    toasts.workflow.deleted();
  }
>>>>>>> staging

  return (
    <div>
      <PageHeader
        title="Workflows"
        description="A published workflow is locked — talent are running on it, so it can be viewed but never edited. To change anything, duplicate it into a new draft and publish that."
<<<<<<< HEAD
        actions={<button type="button" className="btn btn-primary">+ New workflow</button>}
=======
        actions={
          <button type="button" className="btn btn-primary" onClick={() => { setEditWorkflow(null); setDrawerOpen(true); }}>
            + New workflow
          </button>
        }
>>>>>>> staging
      />

      <div className="row g-4">
        {workflows.map((w) => (
          <div className="col-md-6 col-lg-4" key={w.id}>
            <div
              className="card h-100"
              role="button"
              onClick={() => navigate(`/workflow/${w.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <div className="card-body d-flex flex-column">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="fw-bold text-dark flex-grow-1">{w.name}</span>
<<<<<<< HEAD
                  <Badge tone={w.status === 'Published' ? 'success' : 'primary'}>{w.status}</Badge>
                </div>
                <div className="text-muted fs-7">{w.size}</div>
                <div className="text-muted fs-8 mt-1">{w.talent} {w.note && `· ${w.note}`}</div>
                <div className="text-muted fs-9 mt-1">Last updated {w.updated}</div>

                {w.missing && (
                  <div className="d-flex flex-wrap gap-1 mt-3">
                    {w.missing.map((m) => (
                      <span key={m} className="badge badge-light-warning fs-9">{m} — missing</span>
                    ))}
                  </div>
                )}

                <div className="d-flex align-items-center gap-3 mt-auto pt-3 border-top border-secondary border-opacity-25">
                  <span className="fs-7 text-primary fw-semibold">
                    {w.locked ? 'View board' : 'Edit board'}
                  </span>
                  <span className="fs-7 text-muted">Version history</span>
=======
                  <Badge tone={w.status === 'published' ? 'success' : 'primary'}>
                    {w.status === 'published' ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                {w.description && <div className="text-muted fs-7">{w.description}</div>}
                {/* <div className="text-muted fs-9 mt-1">Last updated {new Date(w.updated_at).toLocaleString()}</div> */}

                <div className="d-flex align-items-center gap-3 mt-auto pt-3 border-top border-secondary border-opacity-25">
                  <span className="fs-7 text-primary fw-semibold">
                    {w.status === 'published' ? 'View board' : 'Edit board'}
                  </span>
                  <span className="ms-auto d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-icon border-0 p-0"
                      style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Edit"
                      onClick={(e) => { e.stopPropagation(); setEditWorkflow(w); setDrawerOpen(true); }}
                    >
                      <i className="ki-duotone ki-pencil fs-7 text-primary"><span className="path1" /><span className="path2" /></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon border-0 p-0"
                      style={{ width: '28px', height: '28px', backgroundColor: '#fff0f3', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Delete"
                      onClick={(e) => { e.stopPropagation(); setDeleteTarget(w); }}
                    >
                      <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
                    </button>
                  </span>
>>>>>>> staging
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
<<<<<<< HEAD
=======

      <WorkflowFormDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setEditWorkflow(null); }}
        onSubmit={handleSubmit}
        workflow={editWorkflow}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
>>>>>>> staging
    </div>
  );
}
