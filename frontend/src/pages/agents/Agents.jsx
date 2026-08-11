import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import { agents } from '../../mock/agents';

export default function Agents() {
  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
          <Avatar name={row.name} size={35} className="me-3" />
          <span className="fw-semibold text-dark">{row.name}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Email' },
    { key: 'division', label: 'Division' },
    { key: 'duty', label: 'Duty' },
    { key: 'load', label: 'Talent load', render: (row) => row.load ?? '—' },
    { key: 'status', label: 'Status', render: (row) => (
      <Badge tone={row.status === 'Active' ? 'success' : 'warning'}>{row.status}</Badge>
    ) },
  ];

  return (
    <div>
      <PageHeader
        title="Agents"
        description="Everyone who works talent, bookings and accounts across the agency."
        actions={<button type="button" className="btn btn-primary">+ Add Agent</button>}
      />

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={agents}
            searchable
            searchKeys={['name', 'email', 'division', 'duty']}
            searchPlaceholder="Search agents"
          />
        </div>
      </div>
    </div>
  );
}
