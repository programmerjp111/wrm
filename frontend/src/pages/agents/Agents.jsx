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
    const agent = await res.json();
    setRows((r) => [agent, ...r]);
    setAddOpen(false);
  }

  // ── edit ──
  async function handleEdit(formData) {
    const res = await fetch(`/api/agents/${editAgent.id}`, { method: 'PUT', body: formData });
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

  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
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
      key: 'actions', label: '', render: (row) => (
        <div className="d-flex gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-icon btn-light-primary"
            style={{ width: 36, height: 36 }}
            title="Edit"
            onClick={() => setEditAgent(row)}
          >
            <i className="ki-duotone ki-pencil fs-4"><span className="path1" /><span className="path2" /></i>
          </button>
          <button
            type="button"
            className="btn btn-icon btn-light-danger"
            style={{ width: 36, height: 36 }}
            title="Delete"
            onClick={() => setConfirmId(row.id)}
          >
            <i className="ki-duotone ki-trash fs-4"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Agents"
        description="Everyone who works talent, bookings and accounts across the agency."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
            + Add Agent
          </button>
        }
      />

      <div className="card">
        <div className="card-body">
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
      <CalendlyEmbed url="https://calendly.com/testuserdd123" />

      <AddAgentModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />
      <AddAgentModal open={!!editAgent} onClose={() => setEditAgent(null)} onSubmit={handleEdit} agent={editAgent} />
      <ConfirmDialog
        open={!!confirmId}
        onConfirm={() => { handleDelete(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}
