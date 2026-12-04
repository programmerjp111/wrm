import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import NewTalentModal from './NewTalentModal';
import { talentTypes, talentPhases } from '../../mock/talent';

function formatTalentRow(t) {
  const phaseName = t.current_phase?.name || '';
  const stageName = t.current_stage?.name || '';
  const stageLabel = phaseName && stageName
    ? `${phaseName.split(' - ')[0]} · ${stageName}`
    : stageName || phaseName || 'Not started';

  const agentName = t.agent
    ? `${t.agent.first_name || ''} ${t.agent.last_name || ''}`.trim() || t.agent.email
    : 'Unassigned';

  const updated = t.updated_at
    ? new Date(t.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Just now';

  return {
    id: t.id,
    name: t.full_name,
    email: t.email,
    type: t.type,
    division: t.division || '—',
    stage: stageLabel,
    agent: agentName,
    updated,
    status: t.status,
  };
}

export default function Talents() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState('All types');
  const [phaseFilter, setPhaseFilter] = useState('All phases');
  const [modalOpen, setModalOpen] = useState(false);
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTalents = useCallback(async () => {
    try {
      const res = await fetch('/api/talents');
      if (!res.ok) throw new Error('Failed to load talents');
      const data = await res.json();
      setTalents(Array.isArray(data) ? data.map(formatTalentRow) : []);
    } catch (err) {
      console.error('Error loading talents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTalents();
  }, [fetchTalents]);

  const filtered = useMemo(() => {
    return talents.filter((r) => {
      if (typeFilter !== 'All types' && r.type !== typeFilter) return false;
      if (phaseFilter !== 'All phases' && !r.stage.startsWith(phaseFilter)) return false;
      return true;
    });
  }, [talents, typeFilter, phaseFilter]);

  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
          <Avatar name={row.name} size={35} className="me-3" />
          <div>
            <div className="fw-semibold text-dark">{row.name}</div>
            {row.email && <div className="text-muted fs-8">{row.email}</div>}
          </div>
        </div>
      ),
    },
    { key: 'type', label: 'Type' },
    { key: 'division', label: 'Division' },
    { key: 'stage', label: 'Current stage' },
    { key: 'agent', label: 'Agent' },
    { key: 'updated', label: 'Updated' },
  ];

  return (
    <div>
      <PageHeader
        title="Talents"
        description="Sign-ups arrive from the app — link one to a profile, or create a profile ahead of time."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            + New talent profile
          </button>
        }
      />

      <div className="d-flex gap-3 mb-4">
        <select
          className="form-select form-select-solid w-auto"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          {talentTypes.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select
          className="form-select form-select-solid w-auto"
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
        >
          {talentPhases.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center text-muted py-5">Loading talents…</div>
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              searchable
              searchKeys={['name', 'email', 'division', 'agent']}
              searchPlaceholder="Search talent"
              onRowClick={(row) => navigate(`/talent/${row.id}`)}
            />
          )}
        </div>
      </div>

      <NewTalentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => fetchTalents()}
      />
    </div>
  );
}
