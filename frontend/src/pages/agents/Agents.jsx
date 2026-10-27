<<<<<<< HEAD
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import { agents } from '../../mock/agents';

export default function Agents() {
=======
import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import { toasts } from '../../utils/toasts';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import AddAgentModal from './AddAgentModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CalendlyEmbed from '../../components/calendly/CalendlyEmbed';

export default function Agents() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editAgent, setEditAgent] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  // ── fetch ──
  useEffect(() => {
    fetch('/api/agents')
      .then((r) => r.json())
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // ── add ──
  async function handleAdd(formData) {
    const res = await fetch('/api/agents', { method: 'POST', body: formData });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.message || 'Unable to add agent.');
    }
    const agent = await res.json();
    setRows((r) => [agent, ...r]);
    setAddOpen(false);
  }

  // ── edit ──
  async function handleEdit(formData) {
    const res = await fetch(`/api/agents/${editAgent.id}`, { method: 'PUT', body: formData });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.message || 'Unable to update agent.');
    }
    const updated = await res.json();
    setRows((r) => r.map((x) => (x.id === updated.id ? updated : x)));
    setEditAgent(null);
  }

  // ── delete ──
  async function handleDelete(id) {
    await fetch(`/api/agents/${id}`, { method: 'DELETE' });
    setRows((r) => r.filter((x) => x.id !== id));
    toasts.agent.deleted();
  }

>>>>>>> staging
  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
<<<<<<< HEAD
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
=======
          <Avatar name={`${row.first_name} ${row.last_name}`} src={row.profile_photo_url} size={35} className="me-3" />
          <span className="fw-semibold text-dark">{row.first_name} {row.last_name}</span>
        </div>
      ),
    },
    { key: 'division', label: 'Division', render: (row) => row.division?.name ?? '—' },
    { key: 'duty', label: 'Duty', render: (row) => row.duty?.name ?? '—' },
    { key: 'agency_number', label: 'Agency #', render: (row) => row.agency_number ?? '—' },
    { key: 'email', label: 'Email', render: (row) => row.email ?? '—' },
    { key: 'phone_number', label: 'Phone', render: (row) => row.phone_number ?? '—' },
    {
      key: 'actions', label: '', headerClassName: 'text-end px-3', className: 'text-end px-3', render: (row) => (
        <div className="d-flex gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            title="Edit"
            onClick={() => setEditAgent(row)}
          >
            <i className="ki-duotone ki-pencil fs-7 text-primary"><span className="path1" /><span className="path2" /></i>
          </button>
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{ width: '28px', height: '28px', backgroundColor: '#fff0f3', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            title="Delete"
            onClick={() => setConfirmId(row.id)}
          >
            <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
          </button>
        </div>
      ),
    },
>>>>>>> staging
  ];

  return (
    <div>
      <PageHeader
        title="Agents"
        description="Everyone who works talent, bookings and accounts across the agency."
<<<<<<< HEAD
        actions={<button type="button" className="btn btn-primary">+ Add Agent</button>}
=======
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
            + Add Agent
          </button>
        }
>>>>>>> staging
      />

      <div className="card">
        <div className="card-body">
<<<<<<< HEAD
          <DataTable
            columns={columns}
            data={agents}
            searchable
            searchKeys={['name', 'email', 'division', 'duty']}
            searchPlaceholder="Search agents"
          />
        </div>
      </div>
=======
          {loading ? (
            <div className="text-center py-10 text-muted">Loading…</div>
          ) : (
            <DataTable
              columns={columns}
              data={rows}
              searchable
              searchKeys={['first_name', 'last_name']}
              searchPlaceholder="Search agents"
            />
          )}
        </div>
      </div>

      {/* Calendly Inline Widget */}
      {/* <CalendlyEmbed url="https://calendly.com/testuserdd123" />2 */}

      <AddAgentModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />
      <AddAgentModal open={!!editAgent} onClose={() => setEditAgent(null)} onSubmit={handleEdit} agent={editAgent} />
      <ConfirmDialog
        open={!!confirmId}
        onConfirm={() => { handleDelete(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />
>>>>>>> staging
    </div>
  );
}
