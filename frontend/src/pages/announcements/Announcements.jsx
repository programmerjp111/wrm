<<<<<<< HEAD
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
=======
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import Modal from '../../components/modals/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { toasts } from '../../utils/toasts';
import { useAuth } from '../../context/AuthContext';
import { roster } from '../../mock/talent';

const STATUS_TONE = { Sent: 'success', Scheduled: 'primary', Draft: 'warning' };

function formatDisplayDate(row) {
  if (row.status === 'Draft') return 'Draft';
  const targetDate = row.status === 'Scheduled' ? row.scheduled_at : (row.created_at || row.updated_at);
  if (!targetDate) return row.status === 'Sent' ? 'Sent' : 'Scheduled soon';
  const d = new Date(targetDate);
  if (isNaN(d.getTime())) return row.status === 'Sent' ? 'Sent' : 'Scheduled soon';

  const month = d.toLocaleDateString('en-US', { month: 'short' });
  const day = d.getDate();
  const year = d.getFullYear();
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const timeFormatted = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  const prefix = row.status === 'Sent' ? 'Sent' : 'Scheduled';
  return `${prefix} ${month} ${day}, ${year} · ${timeFormatted}`;
}

export default function Announcements() {
  const { auth } = useAuth();
  const userId = auth?.user?.id || auth?.id || null;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Target Audience Lists with Objects { id, name }
  const talentList = useMemo(() => roster.map((r) => ({ id: r.id, name: r.name })), []);
  const [agentsList, setAgentsList] = useState([]);
  const [selectedTalentIds, setSelectedTalentIds] = useState([]);
  const [selectedAgentIds, setSelectedAgentIds] = useState([]);

  useEffect(() => {
    fetch('/api/agents')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const list = data.map((a) => ({
            id: a.id,
            name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || a.email,
          }));
          setAgentsList(list);
        } else {
          setAgentsList([
            { id: 1, name: 'Holly Hyatt' },
            { id: 2, name: 'Jen Lobo' },
            { id: 3, name: 'Sarah Jenkins' },
            { id: 4, name: 'Alex Rivera' },
          ]);
        }
      })
      .catch(() => {
        setAgentsList([
          { id: 1, name: 'Holly Hyatt' },
          { id: 2, name: 'Jen Lobo' },
          { id: 3, name: 'Sarah Jenkins' },
          { id: 4, name: 'Alex Rivera' },
        ]);
      });
  }, []);

  const [talentSearch, setTalentSearch] = useState('');
  const [agentSearch, setAgentSearch] = useState('');

  const filteredTalentList = useMemo(() => {
    if (!talentSearch.trim()) return talentList;
    const q = talentSearch.toLowerCase();
    return talentList.filter((t) => t.name.toLowerCase().includes(q));
  }, [talentList, talentSearch]);

  const filteredAgentsList = useMemo(() => {
    if (!agentSearch.trim()) return agentsList;
    const q = agentSearch.toLowerCase();
    return agentsList.filter((a) => a.name.toLowerCase().includes(q));
  }, [agentsList, agentSearch]);

  const isAllTalentSelected =
    filteredTalentList.length > 0 &&
    filteredTalentList.every((t) => selectedTalentIds.some((id) => String(id) === String(t.id)));
  const isAllAgentSelected =
    filteredAgentsList.length > 0 &&
    filteredAgentsList.every((a) => selectedAgentIds.some((id) => String(id) === String(a.id)));

  const validSelectedTalentCount = useMemo(() => {
    return talentList.filter((t) => selectedTalentIds.some((id) => String(id) === String(t.id))).length;
  }, [talentList, selectedTalentIds]);

  const validSelectedAgentCount = useMemo(() => {
    return agentsList.filter((a) => selectedAgentIds.some((id) => String(id) === String(a.id))).length;
  }, [agentsList, selectedAgentIds]);

  function handleToggleAllTalent(checked) {
    const ids = filteredTalentList.map((t) => t.id);
    if (checked) {
      setSelectedTalentIds((prev) => [...new Set([...prev, ...ids])]);
    } else {
      setSelectedTalentIds((prev) => prev.filter((id) => !ids.some((fid) => String(fid) === String(id))));
    }
  }

  function handleToggleTalent(id) {
    setSelectedTalentIds((prev) =>
      prev.some((item) => String(item) === String(id))
        ? prev.filter((item) => String(item) !== String(id))
        : [...prev, id]
    );
  }

  function handleToggleAllAgent(checked) {
    const ids = filteredAgentsList.map((a) => a.id);
    if (checked) {
      setSelectedAgentIds((prev) => [...new Set([...prev, ...ids])]);
    } else {
      setSelectedAgentIds((prev) => prev.filter((id) => !ids.some((fid) => String(fid) === String(id))));
    }
  }

  function handleToggleAgent(id) {
    setSelectedAgentIds((prev) =>
      prev.some((item) => String(item) === String(id))
        ? prev.filter((item) => String(item) !== String(id))
        : [...prev, id]
    );
  }

  // Construct JSON String of IDs for backend storage
  function computeTargetAudienceJson(scope, selTalentIds, selAgentIds, tList, aList) {
    const s = (scope || 'both').toLowerCase();
    const payload = {};

    if (s === 'both' || s === 'talent') {
      if (selTalentIds.length > 0 && selTalentIds.length === tList.length) {
        payload.talents = 'all';
      } else {
        payload.talents = selTalentIds;
      }
    }

    if (s === 'both' || s === 'agent') {
      if (selAgentIds.length > 0 && selAgentIds.length === aList.length) {
        payload.agents = 'all';
      } else {
        payload.agents = selAgentIds;
      }
    }

    return JSON.stringify(payload);
  }

  // Format stored JSON (or legacy string) into readable display label
  function formatAudienceDisplay(rawAudience, scope, tList, aList) {
    if (!rawAudience) return 'All Talent';

    try {
      const parsed = typeof rawAudience === 'object' ? rawAudience : JSON.parse(rawAudience);
      const parts = [];

      if (parsed.talents !== undefined) {
        if (parsed.talents === 'all' || (Array.isArray(parsed.talents) && parsed.talents.length === tList.length && tList.length > 0)) {
          parts.push('All Talent');
        } else if (Array.isArray(parsed.talents) && parsed.talents.length > 0) {
          const names = parsed.talents.map((id) => {
            const found = tList.find((t) => String(t.id) === String(id));
            return found ? found.name : id;
          });
          parts.push(names.join(', '));
        } else {
          parts.push('No Talent');
        }
      }

      if (parsed.agents !== undefined) {
        if (parsed.agents === 'all' || (Array.isArray(parsed.agents) && parsed.agents.length === aList.length && aList.length > 0)) {
          parts.push('All Agents');
        } else if (Array.isArray(parsed.agents) && parsed.agents.length > 0) {
          const names = parsed.agents.map((id) => {
            const found = aList.find((a) => String(a.id) === String(id));
            return found ? found.name : id;
          });
          parts.push(names.join(', '));
        } else {
          parts.push('No Agents');
        }
      }

      if (parts.length > 0) return parts.join(', ');
    } catch (err) {
      return rawAudience;
    }

    return rawAudience;
  }

  // Fetch Announcements from Backend API
  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/announcements');
      if (res.ok) {
        const rows = await res.json();
        setData(rows);
      }
    } catch (err) {
      console.error('Failed to fetch announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  // Modals
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [viewModal, setViewModal] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Form states for create/edit
  const [formTitle, setFormTitle] = useState('');
  const [formAudienceCategory, setFormAudienceCategory] = useState('both'); // 'both' | 'talent' | 'agent'
  const [formSummary, setFormSummary] = useState('');
  const [formStatus, setFormStatus] = useState('Sent');
  const [formScheduledDate, setFormScheduledDate] = useState('');
  const [formScheduledTime, setFormScheduledTime] = useState('09:00');

  // Open New Modal
  function handleOpenNew() {
    const today = new Date().toISOString().split('T')[0];
    setFormTitle('');
    setFormAudienceCategory('both');
    setSelectedTalentIds([]);
    setSelectedAgentIds([]);
    setTalentSearch('');
    setAgentSearch('');
    setFormSummary('');
    setFormStatus('Sent');
    setFormScheduledDate(today);
    setFormScheduledTime('09:00');
    setNewModalOpen(true);
  }

  // Helper to extract selected IDs from target_audience JSON or legacy string
  function extractAudienceIds(rawAudience, scopeType, fullList) {
    if (!rawAudience) return [];

    let parsed = null;
    if (typeof rawAudience === 'object' && rawAudience !== null) {
      parsed = rawAudience;
    } else if (typeof rawAudience === 'string') {
      const trimmed = rawAudience.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          parsed = JSON.parse(trimmed);
        } catch (e) {
          parsed = null;
        }
      }
    }

    const keyPlural = scopeType === 'talent' ? 'talents' : 'agents';
    const keySingular = scopeType === 'talent' ? 'talent' : 'agent';

    if (parsed) {
      if (Array.isArray(parsed)) {
        return parsed;
      }
      const val = parsed[keyPlural] !== undefined ? parsed[keyPlural] : parsed[keySingular];
      if (val === 'all') {
        return fullList.map((item) => item.id);
      }
      if (Array.isArray(val)) {
        return val;
      }
      if (typeof val === 'number' || typeof val === 'string') {
        const strVal = String(val).trim();
        if (strVal === 'all') return fullList.map((item) => item.id);
        if (strVal.includes(',')) {
          return strVal.split(',').map((s) => s.trim());
        }
        return [val];
      }
      return [];
    }

    // Fallback for raw text string
    const str = String(rawAudience).trim();
    if (str.toLowerCase() === 'all' || str.toLowerCase().includes(`all ${keyPlural}`)) {
      return fullList.map((item) => item.id);
    }

    const parts = str.split(',').map((s) => s.trim());
    const foundIds = [];
    parts.forEach((p) => {
      const matchById = fullList.find((item) => String(item.id) === String(p));
      if (matchById) {
        foundIds.push(matchById.id);
      } else {
        const matchByName = fullList.find((item) => item.name.toLowerCase().includes(p.toLowerCase()));
        if (matchByName) {
          foundIds.push(matchByName.id);
        }
      }
    });

    if (foundIds.length > 0) return foundIds;
    return fullList.map((item) => item.id);
  }

  // Open Edit Modal
  function handleOpenEdit(row) {
    const today = new Date().toISOString().split('T')[0];
    setFormTitle(row.title);
    setFormSummary(row.description || '');
    setFormStatus(row.status);

    if (row.scheduled_at) {
      const dt = new Date(row.scheduled_at);
      if (!isNaN(dt.getTime())) {
        setFormScheduledDate(dt.toISOString().split('T')[0]);
        setFormScheduledTime(dt.toTimeString().slice(0, 5));
      } else {
        setFormScheduledDate(today);
        setFormScheduledTime('09:00');
      }
    } else {
      setFormScheduledDate(today);
      setFormScheduledTime('09:00');
    }

    let scope = (row.target_scope || '').toLowerCase().trim();

    let parsed = {};
    try {
      const rawAud = row.target_audience;
      if (rawAud && typeof rawAud === 'string' && rawAud.trim().startsWith('{')) {
        parsed = JSON.parse(rawAud);
      } else if (typeof rawAud === 'object' && rawAud !== null) {
        parsed = rawAud;
      }
    } catch (e) {
      parsed = {};
    }

    // Normalize scope to valid values: 'both', 'talent', or 'agent'
    if (scope !== 'both' && scope !== 'talent' && scope !== 'agent') {
      if (parsed.talents !== undefined || parsed.talent !== undefined) {
        if (parsed.agents !== undefined || parsed.agent !== undefined) {
          scope = 'both';
        } else {
          scope = 'talent';
        }
      } else if (parsed.agents !== undefined || parsed.agent !== undefined) {
        scope = 'agent';
      } else {
        scope = 'both';
      }
    }

    setFormAudienceCategory(scope);

    if (scope === 'both' || scope === 'talent') {
      setSelectedTalentIds(extractAudienceIds(row.target_audience, 'talent', talentList));
    } else {
      setSelectedTalentIds([]);
    }

    if (scope === 'both' || scope === 'agent') {
      setSelectedAgentIds(extractAudienceIds(row.target_audience, 'agent', agentsList));
    } else {
      setSelectedAgentIds([]);
    }

    setTalentSearch('');
    setAgentSearch('');
    setEditModal(row);
  }

  // Handle Save New (API POST)
  async function handleCreateSubmit() {
    if (!formTitle.trim()) return;

    let scheduledAtIso = null;
    if (formStatus === 'Scheduled' && formScheduledDate) {
      scheduledAtIso = new Date(`${formScheduledDate}T${formScheduledTime || '09:00'}`).toISOString();
    }

    const targetAudienceJsonStr = computeTargetAudienceJson(
      formAudienceCategory,
      selectedTalentIds,
      selectedAgentIds,
      talentList,
      agentsList
    );

    const payload = {
      title: formTitle.trim(),
      target_scope: formAudienceCategory,
      target_audience: targetAudienceJsonStr,
      description: formSummary.trim(),
      status: formStatus,
      scheduled_at: scheduledAtIso,
      created_by: userId,
    };

    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const created = await res.json();
        setData((prev) => [created, ...prev]);
        setNewModalOpen(false);
        toasts.announcement.saved(false, created.title);
      } else {
        const errData = await res.json().catch(() => ({}));
        toasts.announcement.error(errData.message || 'Failed to create announcement');
      }
    } catch (err) {
      toasts.announcement.error('Error connecting to server');
    }
  }

  // Handle Save Edit (API PUT)
  async function handleEditSubmit() {
    if (!editModal || !formTitle.trim()) return;

    let scheduledAtIso = null;
    if (formStatus === 'Scheduled' && formScheduledDate) {
      scheduledAtIso = new Date(`${formScheduledDate}T${formScheduledTime || '09:00'}`).toISOString();
    }

    const targetAudienceJsonStr = computeTargetAudienceJson(
      formAudienceCategory,
      selectedTalentIds,
      selectedAgentIds,
      talentList,
      agentsList
    );

    const payload = {
      title: formTitle.trim(),
      target_scope: formAudienceCategory,
      target_audience: targetAudienceJsonStr,
      description: formSummary.trim(),
      status: formStatus,
      scheduled_at: scheduledAtIso,
      created_by: userId || editModal.created_by,
    };

    try {
      const res = await fetch(`/api/announcements/${editModal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        setData((prev) => prev.map((item) => (item.id === editModal.id ? updated : item)));
        setEditModal(null);
        toasts.announcement.saved(true, updated.title);
      } else {
        const errData = await res.json().catch(() => ({}));
        toasts.announcement.error(errData.message || 'Failed to update announcement');
      }
    } catch (err) {
      toasts.announcement.error('Error connecting to server');
    }
  }

  // Trigger Delete Confirmation Modal
  function handleDelete(row) {
    setConfirmDelete(row);
  }

  // Handle Confirm Delete (API DELETE)
  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    try {
      const res = await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setData((prev) => prev.filter((item) => item.id !== id));
        toasts.announcement.deleted(confirmDelete.title);
      } else {
        const errData = await res.json().catch(() => ({}));
        toasts.announcement.error(errData.message || 'Failed to delete announcement');
      }
    } catch (err) {
      toasts.announcement.error('Error connecting to server');
    } finally {
      setConfirmDelete(null);
    }
  }

  // Status Counts
  const counts = useMemo(() => {
    return {
      All: data.length,
      Sent: data.filter((d) => d.status === 'Sent').length,
      Scheduled: data.filter((d) => d.status === 'Scheduled').length,
      Draft: data.filter((d) => d.status === 'Draft').length,
    };
  }, [data]);

  // Filtered Data
  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const audText = formatAudienceDisplay(row.target_audience, row.target_scope, talentList, agentsList).toLowerCase();
        return (
          row.title.toLowerCase().includes(q) ||
          (row.description && row.description.toLowerCase().includes(q)) ||
          audText.includes(q)
        );
      }
      return true;
    });
  }, [data, statusFilter, search, talentList, agentsList]);

  const columns = [
    {
      key: 'title',
      label: 'Announcement',
      render: (row) => (
        <div className="d-flex align-items-start gap-3 py-1">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 mt-1"
            style={{
              width: '36px',
              height: '36px',
              backgroundColor: row.status === 'Sent' ? '#e8fff3' : row.status === 'Scheduled' ? '#f1f8ff' : '#f5f5f5',
              color: row.status === 'Sent' ? '#50cd89' : row.status === 'Scheduled' ? '#0d6efd' : '#a1a5b7',
            }}
          >
            <Icon name={row.status === 'Sent' ? 'message-text' : row.status === 'Scheduled' ? 'calendar' : 'document'} className="fs-5" />
          </div>
          <div className="min-w-0">
            <div className="fw-bold text-dark fs-7 text-primary-hover" role="button" onClick={() => setViewModal(row)}>
              {row.title}
            </div>
            {row.description && <div className="text-muted fs-8 text-truncate mt-1" style={{ maxWidth: '380px' }}>{row.description}</div>}
          </div>
        </div>
      ),
    },
    {
      key: 'audience',
      label: 'Target Audience',
      render: (row) => {
        let scope = (row.target_scope || '').toLowerCase().trim();

        if (scope !== 'both' && scope !== 'talent' && scope !== 'agent') {
          try {
            const parsed = typeof row.target_audience === 'object' ? row.target_audience : JSON.parse(row.target_audience || '{}');
            if (parsed.talents !== undefined && parsed.agents !== undefined) scope = 'both';
            else if (parsed.talents !== undefined) scope = 'talent';
            else if (parsed.agents !== undefined) scope = 'agent';
            else scope = 'both';
          } catch (e) {
            scope = 'both';
          }
        }

        let displayLabel = 'Talents & Agents';
        let badgeClass = 'badge-light-primary';

        if (scope === 'talent') {
          displayLabel = 'Talent';
          badgeClass = 'badge-light-info';
        } else if (scope === 'agent') {
          displayLabel = 'Agents';
          badgeClass = 'badge-light-success';
        } else {
          displayLabel = 'Talents & Agents';
          badgeClass = 'badge-light-primary';
        }

        const fullAudienceTooltip = formatAudienceDisplay(row.target_audience, row.target_scope, talentList, agentsList);

        return (
          <span className={`badge ${badgeClass} fw-semibold px-3 py-2 fs-8 text-truncate`} style={{ maxWidth: '240px' }} title={fullAudienceTooltip}>
            {displayLabel}
          </span>
        );
      },
    },
    {
      key: 'when',
      label: 'Date & Time',
      render: (row) => {
        const creatorName = row.creator
          ? `${row.creator.first_name || ''} ${row.creator.last_name || ''}`.trim() || row.creator.email
          : 'Admin';

        return (
          <div className="text-dark fs-8">
            <div className="fw-semibold">{formatDisplayDate(row)}</div>
            <div className="text-muted fs-9">By {creatorName}</div>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status] || 'muted'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: '',
      headerClassName: 'text-end px-3',
      className: 'text-end px-3',
      render: (row) => (
        <div className="d-flex align-items-center justify-content-end gap-2">
          {/* View Button */}
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: '#f1f8ff',
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0d6efd',
            }}
            onClick={() => setViewModal(row)}
            title="View Details"
          >
            <Icon name="eye" className="fs-7 text-primary" />
          </button>
          {/* Edit Button */}
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: '#f1f8ff',
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0d6efd',
            }}
            onClick={() => handleOpenEdit(row)}
            title="Edit Announcement"
          >
            <Icon name="pencil" className="fs-7 text-primary" />
          </button>
          {/* Delete Button */}
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: '#fff0f3',
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f1416c',
            }}
            onClick={() => handleDelete(row)}
            title="Delete Announcement"
          >
            <Icon name="trash" className="fs-7 text-danger" />
          </button>
        </div>
      ),
    },
>>>>>>> staging
  ];

  return (
    <div>
      <PageHeader
        title="Announcements"
<<<<<<< HEAD
        description="Broadcast messages sent to talent across the agency."
        actions={<button type="button" className="btn btn-primary">+ New Announcement</button>}
      />

      <div className="card">
        <div className="card-body">
          <DataTable columns={columns} data={announcements} />
        </div>
      </div>
=======
        description="Broadcast messages, notices, and updates sent to talent across the agency."
        actions={
          <button type="button" className="btn btn-primary" onClick={handleOpenNew}>
            + New Announcement
          </button>
        }
      />

      <div className="card">
        {/* Card Header Toolbar with Tabs & Search */}
        <div className="card-header border-0 pt-6 px-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
          {/* Filter Nav Tabs */}
          <ul className="nav nav-stretch nav-line-tabs nav-line-tabs-2x border-transparent fs-6 fw-bold">
            {['All', 'Sent', 'Scheduled', 'Draft'].map((tab) => (
              <li key={tab} className="nav-item">
                <button
                  type="button"
                  className={`nav-link border-0 bg-transparent py-3 me-6 ${statusFilter === tab ? 'active text-primary border-bottom border-primary border-2' : 'text-muted'}`}
                  onClick={() => setStatusFilter(tab)}
                >
                  {tab} <span className="badge badge-primary ms-2 fs-9">{counts[tab]}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* Search Box */}
          <div className="d-flex align-items-center position-relative my-1">
            <input
              type="text"
              className="form-control form-control-solid w-250px ps-4 fs-7"
              placeholder="Search announcements..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Card Body Table */}
        <div className="card-body pt-0 px-6">
          <DataTable columns={columns} data={filteredData} emptyLabel={loading ? "Loading announcements..." : "No announcements found"} />
        </div>
      </div>

      {/* View Announcement Modal */}
      {viewModal && (
        <Modal
          open={!!viewModal}
          onClose={() => setViewModal(null)}
          title="Announcement Details"
          width={540}
          drawer={true}
          footer={
            <button type="button" className="btn btn-light" onClick={() => setViewModal(null)}>
              Close
            </button>
          }
        >
          <div className="d-flex flex-column gap-4">
            <div className="d-flex align-items-center justify-content-between border-bottom pb-3">
              <span className="badge badge-light-primary fw-semibold">
                {formatAudienceDisplay(viewModal.target_audience, viewModal.target_scope, talentList, agentsList)}
              </span>
              <Badge tone={STATUS_TONE[viewModal.status]}>{viewModal.status}</Badge>
            </div>
            <div>
              <h3 className="fs-5 fw-bold text-dark mb-2">{viewModal.title}</h3>
              <p className="text-gray-700 fs-7">{viewModal.description || 'No description provided.'}</p>
            </div>
            <div className="bg-light p-3 rounded-2 fs-8 d-flex flex-wrap gap-4 text-muted">
              <div><strong>Sent / Schedule:</strong> {formatDisplayDate(viewModal)}</div>
              <div><strong>Scope:</strong> {viewModal.target_scope}</div>
              <div>
                <strong>Sender:</strong>{' '}
                {viewModal.creator
                  ? `${viewModal.creator.first_name || ''} ${viewModal.creator.last_name || ''}`.trim() || viewModal.creator.email
                  : 'Admin'}
              </div>
            </div>
            {/* Dynamic Target Audience Recipient Listing */}
            {(() => {
              const scope = (viewModal.target_scope || '').toLowerCase().trim();
              const showTalent = scope === 'both' || scope === 'talent';
              const showAgent = scope === 'both' || scope === 'agent';
              const selectedTalents = showTalent ? extractAudienceIds(viewModal.target_audience, 'talent', talentList) : [];
              const selectedAgents = showAgent ? extractAudienceIds(viewModal.target_audience, 'agent', agentsList) : [];

              return (
                <div className="border-top pt-3 d-flex flex-column gap-3">
                  <div className="fw-bold fs-7 text-dark">Targeted Recipients</div>

                  {showTalent && (
                    <div className="p-3 rounded-2 border" style={{ backgroundColor: '#f1f8ff', borderColor: '#cce5ff' }}>
                      <div className="fw-bold fs-8 text-primary mb-2 d-flex align-items-center justify-content-between">
                        <span>Talent Recipients</span>
                        <span className="badge badge-light-info fs-9 fw-semibold">
                          {selectedTalents.length} / {talentList.length} Selected
                        </span>
                      </div>
                      <div className="d-flex flex-wrap gap-1 max-h-100px overflow-auto pe-1">
                        {selectedTalents.length === talentList.length && talentList.length > 0 ? (
                          <span className="badge badge-light-info fw-semibold fs-8">All Talent</span>
                        ) : selectedTalents.length > 0 ? (
                          selectedTalents.map((id) => {
                            const found = talentList.find((t) => String(t.id) === String(id));
                            return (
                              <span key={id} className="badge badge-light-info fw-medium fs-8">
                                {found ? found.name : id}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-muted fs-8 fst-italic">No talent selected</span>
                        )}
                      </div>
                    </div>
                  )}

                  {showAgent && (
                    <div className="p-3 rounded-2 border" style={{ backgroundColor: '#e8fff3', borderColor: '#b9f6ca' }}>
                      <div className="fw-bold fs-8 text-success mb-2 d-flex align-items-center justify-content-between">
                        <span>Agent Recipients</span>
                        <span className="badge badge-light-success fs-9 fw-semibold">
                          {selectedAgents.length} / {agentsList.length} Selected
                        </span>
                      </div>
                      <div className="d-flex flex-wrap gap-1 max-h-100px overflow-auto pe-1">
                        {selectedAgents.length === agentsList.length && agentsList.length > 0 ? (
                          <span className="badge badge-light-success fw-semibold fs-8">All Agents</span>
                        ) : selectedAgents.length > 0 ? (
                          selectedAgents.map((id) => {
                            const found = agentsList.find((a) => String(a.id) === String(id));
                            return (
                              <span key={id} className="badge badge-light-success fw-medium fs-8">
                                {found ? found.name : id}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-muted fs-8 fst-italic">No agent selected</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {viewModal.target_audience && (
              <div className="border-top pt-3">
                <div className="fw-semibold fs-8 text-muted mb-1">Stored JSON Target Audience Data:</div>
                <pre className="bg-dark text-light p-3 rounded fs-9 overflow-auto mb-0" style={{ maxHeight: '120px' }}>
                  {typeof viewModal.target_audience === 'string'
                    ? (() => {
                        try {
                          return JSON.stringify(JSON.parse(viewModal.target_audience), null, 2);
                        } catch (e) {
                          return viewModal.target_audience;
                        }
                      })()
                    : JSON.stringify(viewModal.target_audience, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Create / Edit Announcement Modal */}
      {(newModalOpen || editModal) && (
        <Modal
          open={newModalOpen || !!editModal}
          onClose={() => {
            setNewModalOpen(false);
            setEditModal(null);
          }}
          title={editModal ? 'Edit Announcement' : 'New Announcement'}
          width={540}
          drawer={true}
          footer={
            <>
              <button
                type="button"
                className="btn btn-primary px-6"
                onClick={editModal ? handleEditSubmit : handleCreateSubmit}
              >
                {editModal ? 'Save Changes' : 'Broadcast Announcement'}
              </button>
              <button
                type="button"
                className="btn btn-light"
                onClick={() => {
                  setNewModalOpen(false);
                  setEditModal(null);
                }}
              >
                Cancel
              </button>
            </>
          }
        >
          <div className="d-flex flex-column gap-4">
            <div>
              <label className="form-label fw-semibold">Title <span className="text-danger">*</span></label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Studio closed Sept 1 for Labor Day"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>

            {/* Target Audience Scope Selector */}
            <div>
              <label className="form-label fw-semibold">Target Scope</label>
              <select
                className="form-select mb-3"
                value={formAudienceCategory}
                onChange={(e) => setFormAudienceCategory(e.target.value)}
              >
                <option value="both">both</option>
                <option value="talent">talent</option>
                <option value="agent">agent</option>
              </select>

              <div className="d-flex flex-column gap-3">
                {/* Talent Section */}
                {(formAudienceCategory === 'both' || formAudienceCategory === 'talent') && (
                  <div className="border rounded-3 p-3 bg-light">
                    <div className="fw-bold text-dark fs-7 mb-2 d-flex align-items-center justify-content-between">
                      <span>talent</span>
                      <span className="badge badge-light-info fs-9">
                        {validSelectedTalentCount} / {talentList.length} Selected
                      </span>
                    </div>
                    <div className="mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm border-secondary border-opacity-25 fs-8"
                        placeholder="Search talent by name..."
                        value={talentSearch}
                        onChange={(e) => setTalentSearch(e.target.value)}
                      />
                    </div>
                    <div className="form-check mb-2 pb-2 border-bottom">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="all-talent-chk"
                        checked={isAllTalentSelected}
                        onChange={(e) => handleToggleAllTalent(e.target.checked)}
                      />
                      <label className="form-check-label fw-semibold text-dark fs-8" htmlFor="all-talent-chk">
                        all
                      </label>
                    </div>
                    <div className="d-flex flex-column gap-1 overflow-auto pe-1" style={{ maxHeight: '140px' }}>
                      {filteredTalentList.length > 0 ? (
                        filteredTalentList.map((t) => (
                          <div className="form-check" key={t.id}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`talent-chk-${t.id}`}
                              checked={selectedTalentIds.some((id) => String(id) === String(t.id))}
                              onChange={() => handleToggleTalent(t.id)}
                            />
                            <label className="form-check-label text-gray-700 fs-8 cursor-pointer" htmlFor={`talent-chk-${t.id}`}>
                              {t.name} <span className="text-muted fs-9 ms-1">({t.id})</span>
                            </label>
                          </div>
                        ))
                      ) : (
                        <div className="text-muted fs-8 py-2">No talent found matching "{talentSearch}"</div>
                      )}
                    </div>
                  </div>
                )}

                {/* Agent Section */}
                {(formAudienceCategory === 'both' || formAudienceCategory === 'agent') && (
                  <div className="border rounded-3 p-3 bg-light">
                    <div className="fw-bold text-dark fs-7 mb-2 d-flex align-items-center justify-content-between">
                      <span>agent</span>
                      <span className="badge badge-light-success fs-9">
                        {validSelectedAgentCount} / {agentsList.length} Selected
                      </span>
                    </div>
                    <div className="mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm border-secondary border-opacity-25 fs-8"
                        placeholder="Search agent by name..."
                        value={agentSearch}
                        onChange={(e) => setAgentSearch(e.target.value)}
                      />
                    </div>
                    <div className="form-check mb-2 pb-2 border-bottom">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="all-agent-chk"
                        checked={isAllAgentSelected}
                        onChange={(e) => handleToggleAllAgent(e.target.checked)}
                      />
                      <label className="form-check-label fw-semibold text-dark fs-8" htmlFor="all-agent-chk">
                        all
                      </label>
                    </div>
                    <div className="d-flex flex-column gap-1 overflow-auto pe-1" style={{ maxHeight: '140px' }}>
                      {filteredAgentsList.length > 0 ? (
                        filteredAgentsList.map((a) => (
                          <div className="form-check" key={a.id}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`agent-chk-${a.id}`}
                              checked={selectedAgentIds.some((id) => String(id) === String(a.id))}
                              onChange={() => handleToggleAgent(a.id)}
                            />
                            <label className="form-check-label text-gray-700 fs-8 cursor-pointer" htmlFor={`agent-chk-${a.id}`}>
                              {a.name} <span className="text-muted fs-9 ms-1">({a.id})</span>
                            </label>
                          </div>
                        ))
                      ) : (
                        <div className="text-muted fs-8 py-2">No agent found matching "{agentSearch}"</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="form-label fw-semibold">Message Summary</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Enter details of the announcement..."
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label fw-semibold">Status / Dispatch</label>
              <select
                className="form-select"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
              >
                <option value="Sent">Send Now (Sent)</option>
                <option value="Scheduled">Schedule for Later</option>
                <option value="Draft">Save as Draft</option>
              </select>

              {/* Scheduled Date & Time Controls */}
              {formStatus === 'Scheduled' && (
                <div className="bg-light-primary p-3 rounded-2 border border-primary border-opacity-25 mt-3">
                  <label className="form-label fw-semibold text-primary mb-2 fs-8 d-flex align-items-center gap-1">
                    <Icon name="calendar" className="fs-6 text-primary" />
                    Dispatch Schedule Date & Time
                  </label>
                  <div className="row g-2">
                    <div className="col-7">
                      <label className="form-label fs-9 text-muted mb-1">Dispatch Date</label>
                      <input
                        type="date"
                        className="form-control form-control-solid fs-7"
                        value={formScheduledDate}
                        onChange={(e) => setFormScheduledDate(e.target.value)}
                      />
                    </div>
                    <div className="col-5">
                      <label className="form-label fs-9 text-muted mb-1">Dispatch Time</label>
                      <input
                        type="time"
                        className="form-control form-control-solid fs-7"
                        value={formScheduledTime}
                        onChange={(e) => setFormScheduledTime(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={!!confirmDelete}
        message={confirmDelete ? `Are you sure you want to delete announcement "${confirmDelete.title}"?` : ''}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
>>>>>>> staging
    </div>
  );
}
