import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Badge from '../../components/common/Badge';
import { announcements } from '../../mock/announcements';

const STATUS_TONE = { Sent: 'success', Scheduled: 'primary', Draft: 'muted' };

export default function Announcements() {
  const columns = [
    { key: 'title', label: 'Title', render: (row) => <span className="fw-semibold text-dark">{row.title}</span> },
    { key: 'audience', label: 'Audience' },
    { key: 'when', label: 'When' },
    { key: 'reach', label: 'Reach' },
    { key: 'status', label: 'Status', render: (row) => <Badge tone={STATUS_TONE[row.status]}>{row.status}</Badge> },
  ];

  return (
    <div>
      <PageHeader
        title="Announcements"
        description="Broadcast messages sent to talent across the agency."
        actions={<button type="button" className="btn btn-primary">+ New Announcement</button>}
      />

      <div className="card">
        <div className="card-body">
          <DataTable columns={columns} data={announcements} />
        </div>
      </div>
    </div>
  );
}
