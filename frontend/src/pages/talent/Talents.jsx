import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import NewTalentModal from './NewTalentModal';
import { talentTypes, talentPhases } from '../../mock/talent';
import { toasts } from '../../utils/toasts';
import { talentFullName } from '../../utils/talent';

function formatTalentRow(t) {
  const phaseName = t.current_phase?.name || '';
  const stageName = t.current_stage?.name || '';
  const stageLabel = phaseName && stageName
    ? `${phaseName.split(' - ')[0]} · ${stageName}`
    : stageName || phaseName || 'Not started';

  const stageAgent = t.current_stage_agent || t.current_stage?.agent || t.agent;
  const agentName = stageAgent
    ? `${stageAgent.first_name || ''} ${stageAgent.last_name || ''}`.trim() || stageAgent.email
    : 'Unassigned';
  const agentEmail = stageAgent?.email || '';

  const updated = t.updated_at
    ? new Date(t.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Just now';

  return {
    id: t.id,
    ref_id: t.ref_id,
    name: talentFullName(t, ''),
    first_name: t.first_name || '',
    last_name: t.last_name || '',
    email: t.email,
    type: t.type,
    division: t.division || '—',
    workflow: t.workflow?.name || '—',
    stage: stageLabel,
    agent: agentName,
    agentEmail,
    updated,
  };
}

export default function Talents() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState('All types');
  const [phaseFilter, setPhaseFilter] = useState('All phases');
  const [modalOpen, setModalOpen] = useState(false);
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenu, setOpenMenu] = useState(null);
  const [confirmTalent, setConfirmTalent] = useState(null);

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

  useEffect(() => {
    if (!openMenu) return undefined;
    const close = () => setOpenMenu(null);
    document.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [openMenu]);

  async function handleDelete(talent) {
    if (!talent) return;
    try {
      const res = await fetch(`/api/talents/${talent.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Failed to delete talent.');
      }
      setTalents((prev) => prev.filter((t) => t.id !== talent.id));
      toasts.talent.deleted(talent.name);
    } catch (err) {
      toasts.talent.error(err.message);
    } finally {
      setConfirmTalent(null);
    }
  }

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
    { key: 'workflow', label: 'Workflow' },
    { key: 'stage', label: 'Current stage' },
    {
      key: 'agent',
      label: 'Agent',
      render: (row) => (
        <div>
          <div className={row.agent === 'Unassigned' ? 'text-muted' : 'fw-semibold text-dark'}>
            {row.agent}
          </div>
          {row.agentEmail && <div className="text-muted fs-8">{row.agentEmail}</div>}
        </div>
      ),
    },
    { key: 'updated', label: 'Updated' },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end px-3',
      className: 'text-end px-3',
      render: (row) => {
        const isOpen = openMenu?.row?.id === row.id;
        return (
          <div className="d-inline-block" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="btn btn-icon btn-sm btn-light border-0"
              title="Actions"
              onClick={(e) => {
                e.stopPropagation();
                if (isOpen) {
                  setOpenMenu(null);
                } else {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setOpenMenu({
                    row,
                    top: rect.bottom + 6,
                    left: Math.max(12, rect.right - 150),
                  });
                }
              }}
            >
              <i className="ki-duotone ki-dots-vertical fs-5 text-gray-700">
                <span className="path1" />
                <span className="path2" />
                <span className="path3" />
              </i>
            </button>
          </div>
        );
      },
    },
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
              onRowClick={(row) => navigate(`/talent/${row.ref_id || row.id}`)}
            />
          )}
        </div>
      </div>

      <NewTalentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => fetchTalents()}
      />

      <ConfirmDialog
        open={!!confirmTalent}
        title="Delete talent profile?"
        message={confirmTalent ? `This will permanently delete "${confirmTalent.name}" and their records.` : ''}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => handleDelete(confirmTalent)}
        onCancel={() => setConfirmTalent(null)}
      />

      {openMenu && createPortal(
        <div
          className="dropdown-menu show shadow border rounded-3 py-2"
          style={{
            position: 'fixed',
            top: `${openMenu.top}px`,
            left: `${openMenu.left}px`,
            minWidth: '150px',
            zIndex: 2000,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="dropdown-item d-flex align-items-center gap-2 px-3 py-2 fs-7"
            onClick={() => {
              const target = openMenu.row;
              setOpenMenu(null);
              navigate(`/talent/${target.ref_id || target.id}`);
            }}
          >
            <i className="ki-duotone ki-eye fs-5 text-primary">
              <span className="path1" />
              <span className="path2" />
              <span className="path3" />
            </i>
            <span>View</span>
          </button>
          <button
            type="button"
            className="dropdown-item d-flex align-items-center gap-2 px-3 py-2 fs-7 text-danger"
            onClick={() => {
              const target = openMenu.row;
              setOpenMenu(null);
              setConfirmTalent(target);
            }}
          >
            <i className="ki-duotone ki-trash fs-5 text-danger">
              <span className="path1" />
              <span className="path2" />
              <span className="path3" />
              <span className="path4" />
              <span className="path5" />
            </i>
            <span>Delete</span>
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
