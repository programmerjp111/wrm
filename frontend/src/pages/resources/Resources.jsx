import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { folders, resources } from '../../mock/resources';

export default function Resources() {
  return (
    <div>
      <PageHeader
        title="Documents"
        description="The agency-wide resource library — decks, guides and signed-document index."
        actions={<button type="button" className="btn btn-primary">+ Upload resource</button>}
      />

      <div className="row g-4 mb-6">
        {folders.map((f) => (
          <div className="col-md-6 col-lg-3" key={f.name}>
            <div className="card h-100">
              <div className="card-body d-flex flex-column">
                <Icon name="folder" className="fs-1 text-primary mb-3" />
                <div className="fw-semibold text-dark">{f.name}</div>
                <div className="text-muted fs-8 mt-1">{f.count} files · {f.visibility}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header"><h3 className="card-title fw-bold">All Documents</h3></div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table align-middle table-row-dashed fs-6 gy-4">
              <thead>
                <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                  <th>File</th><th>Type</th><th>Attached to stage</th><th>Visibility</th><th>Stays open</th>
                </tr>
              </thead>
              <tbody className="text-gray-600 fw-semibold">
                {resources.map((r) => (
                  <tr key={r.file}>
                    <td className="text-dark d-flex align-items-center gap-2">
                      <Icon name="file" className="fs-3 text-muted" />
                      {r.file}
                    </td>
                    <td><Badge tone="secondary">{r.type}</Badge></td>
                    <td>{r.stage}</td>
                    <td>{r.visibility}</td>
                    <td>{r.staysOpen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
