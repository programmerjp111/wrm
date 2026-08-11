import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import NewTalentModal from './NewTalentModal';
import { roster, talentTypes, talentPhases } from '../../mock/talent';

export default function Talents() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState('All types');
  const [phaseFilter, setPhaseFilter] = useState('All phases');
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    return roster.filter((r) => {
      if (typeFilter !== 'All types' && r.type !== typeFilter) return false;
      if (phaseFilter !== 'All phases' && !r.stage.startsWith(phaseFilter)) return false;
      return true;
    });
  }, [typeFilter, phaseFilter]);

  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
          <Avatar name={row.name} size={35} className="me-3" />
          <span className="fw-semibold text-dark">{row.name}</span>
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
          <DataTable
            columns={columns}
            data={filtered}
            searchable
            searchKeys={['name', 'division', 'agent']}
            searchPlaceholder="Search talent"
            onRowClick={(row) => navigate(`/talent/${row.id}`)}
          />
        </div>
      </div>

      <NewTalentModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
