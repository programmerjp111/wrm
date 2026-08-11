import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import { photographers } from '../../mock/photographers';

const STATUS_TONE = { Selectable: 'success', Waitlist: 'warning', Hidden: 'muted' };

export default function Photographers() {
  return (
    <div>
      <PageHeader
        title="Photographers & Packages"
        description="No in-app calendar. Talent select a photographer; the assigned agent is notified and books through Calendly and QuickBooks."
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
    </div>
  );
}
