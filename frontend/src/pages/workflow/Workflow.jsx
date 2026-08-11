import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import { workflows } from '../../mock/workflow';

export default function Workflow() {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Workflows"
        description="A published workflow is locked — talent are running on it, so it can be viewed but never edited. To change anything, duplicate it into a new draft and publish that."
        actions={<button type="button" className="btn btn-primary">+ New workflow</button>}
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
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
