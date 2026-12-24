import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import TalentRecordModal from './TalentRecordModal';
import TalentSubmissionModal from './TalentSubmissionModal';
import SubmissionReviewModal from './SubmissionReviewModal';
import ShootDetailsModal from './ShootDetailsModal';
import AdminActionModal from './AdminActionModal';
import { toasts } from '../../utils/toasts';
import { talentFullName } from '../../utils/talent';
import { roster, talentDetail, optionalStages } from '../../mock/talent';

const TABS = [
  { key: 'Overview', label: 'Overview' },
  { key: 'WorkflowActions', label: 'Workflow Actions', recordType: 'workflow_action' },
  { key: 'Tasks', label: 'Tasks', recordType: 'task' },
  { key: 'Files', label: 'Files & Documents', recordType: 'file' },
  { key: 'Activities', label: 'Activities', recordType: 'activity' },
];

const STATUS_TONE = {
  completed: 'success',
  approved: 'success',
  in_progress: 'primary',
  in_review: 'primary',
  pending: 'warning',
  waiting: 'warning',
  uploaded: 'info',
  logged: 'secondary',
  rejected: 'danger',
  locked: 'muted',
};

const PRIORITY_TONE = {
  low: 'muted',
  medium: 'info',
  high: 'warning',
  urgent: 'danger',
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function buildFormState(dbTalent, fallback) {
  if (dbTalent) {
    return {
      first_name: dbTalent.first_name || '',
      last_name: dbTalent.last_name || '',
      email: dbTalent.email || '',
      phone_number: dbTalent.phone_number || '',
      cc_email: dbTalent.cc_email || '',
      instagram: dbTalent.instagram || '',
      tiktok: dbTalent.tiktok || '',
      guardian_first_name: dbTalent.guardian_first_name || '',
      guardian_last_name: dbTalent.guardian_last_name || '',
      guardian_phone: dbTalent.guardian_phone || '',
      type: dbTalent.type || 'Model',
      division: dbTalent.division || '',
      location: dbTalent.location || 'In town',
      talent_code: dbTalent.talent_code || '',
      optional_id: dbTalent.optional_id || '',
      agent_id: (dbTalent.current_stage_agent?.id || dbTalent.current_stage?.agent_id || dbTalent.agent_id)
        ? String(dbTalent.current_stage_agent?.id || dbTalent.current_stage?.agent_id || dbTalent.agent_id)
        : '',
      assignedAgentName: (dbTalent.current_stage_agent || dbTalent.current_stage?.agent || dbTalent.agent)
        ? `${(dbTalent.current_stage_agent || dbTalent.current_stage?.agent || dbTalent.agent).first_name || ''} ${(dbTalent.current_stage_agent || dbTalent.current_stage?.agent || dbTalent.agent).last_name || ''}`.trim()
        : 'Unassigned',
      workflowName: dbTalent.workflow?.name || 'No workflow',
      assigned_options: dbTalent.assigned_options || {},
      optional_stages: Array.isArray(dbTalent.optional_stages) ? dbTalent.optional_stages : [],
    };
  }

  const pd = Object.fromEntries(talentDetail.personalDetails);
  const nameParts = String(fallback?.name || pd['Full name'] || '').trim().split(/\s+/);
  const first = nameParts.shift() || '';
  const last = nameParts.join(' ');
  const guardianParts = String(pd['Guardian'] || '').trim().split(/\s+/);
  const guardianFirst = guardianParts.shift() || '';
  const guardianLast = guardianParts.join(' ');
  return {
    first_name: first,
    last_name: last,
    email: pd['Email'] || '',
    phone_number: pd['Phone'] || '',
    cc_email: '',
    instagram: pd['Instagram'] || '',
    tiktok: '',
    guardian_first_name: guardianFirst,
    guardian_last_name: guardianLast,
    guardian_phone: '',
    type: fallback?.type || talentDetail.agency.type,
    division: fallback?.division || talentDetail.agency.division,
    location: talentDetail.agency.location,
    talent_code: '',
    optional_id: '',
    agent_id: '',
    assignedAgentName: fallback?.agent || talentDetail.agency.assignedAgent,
    workflowName: talentDetail.agency.workflow,
    assigned_options: {},
    optional_stages: [],
  };
}

export default function TalentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Overview');
  const [dbTalent, setDbTalent] = useState(null);
  const [agents, setAgents] = useState([]);
  const [workflowStageOptions, setWorkflowStageOptions] = useState([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Centralized records state from tbl_talent_records
  const [records, setRecords] = useState([]);
  const [counts, setCounts] = useState({ all: 0, task: 0, journey: 0, file: 0, activity: 0 });
  const [progress, setProgress] = useState(null);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('all');
  const [recordModal, setRecordModal] = useState(null);
  const [submissionRecord, setSubmissionRecord] = useState(null);
  const [reviewRecord, setReviewRecord] = useState(null);
  const [shootRecord, setShootRecord] = useState(null);
  const [adminActionRecord, setAdminActionRecord] = useState(null);
  const [inProgressOpen, setInProgressOpen] = useState(true);
  const [completedOpen, setCompletedOpen] = useState(false);

  // Quick activity input
  const [quickTitle, setQuickTitle] = useState('');
  const [quickType, setQuickType] = useState('note');
  const [quickTag, setQuickTag] = useState('General');

  const fallback = roster.find((r) => r.id === id) || roster[0];
  const [form, setForm] = useState(() => buildFormState(null, fallback));

  const fetchRecords = useCallback(async (talentId) => {
    if (!talentId) return;
    setRecordsLoading(true);
    try {
      const [res, jRes] = await Promise.all([
        fetch(`/api/talents/${talentId}/records?limit=200`),
        fetch(`/api/talents/${talentId}/records?record_type=journey`),
      ]);
      if (!res.ok) return;
      const data = await res.json();
      const baseRecords = Array.isArray(data.records) ? data.records : [];
      const jData = jRes.ok ? await jRes.json() : { records: [] };
      const jRecords = Array.isArray(jData.records) ? jData.records : [];
      const hasJourney = baseRecords.some((r) => r.record_type === 'journey');
      setRecords(hasJourney ? baseRecords : [...baseRecords, ...jRecords]);
      if (data.counts) setCounts(data.counts);
      if (data.progress) setProgress(data.progress);
    } catch (err) {
      console.error('Error loading talent records:', err);
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/agents')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => { if (Array.isArray(rows)) setAgents(rows); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setEditing(false);
    if (!id) {
      setDbTalent(null);
      setRecords([]);
      setProgress(null);
      setForm(buildFormState(null, fallback));
      return;
    }

    fetch(`/api/talents/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setDbTalent(data);
          setForm(buildFormState(data, fallback));
          if (data.progress) setProgress(data.progress);
          if (data.record_counts) setCounts(data.record_counts);
          if (data.workflow_id) {
            fetch(`/api/workflows/${data.workflow_id}/options`)
              .then((r) => (r.ok ? r.json() : []))
              .then((opts) => setWorkflowStageOptions(Array.isArray(opts) ? opts : []))
              .catch(() => setWorkflowStageOptions([]));
          } else {
            setWorkflowStageOptions([]);
          }
        } else {
          setDbTalent(null);
          setForm(buildFormState(null, fallback));
        }
      })
      .catch(() => {});

    fetchRecords(id);
  }, [id, fetchRecords]);

  function updateField(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleStartEdit() {
    setTab('Overview');
    setEditing(true);
  }

  function handleCancelEdit() {
    setForm(buildFormState(dbTalent, fallback));
    setEditing(false);
  }

  async function handleSaveProfile() {
    if (!dbTalent) {
      setEditing(false);
      return;
    }
    if (!form.first_name.trim()) {
      toasts.talent.error('First name is required.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          phone_number: form.phone_number || null,
          cc_email: form.cc_email || null,
          instagram: form.instagram || null,
          tiktok: form.tiktok || null,
          guardian_first_name: form.guardian_first_name || null,
          guardian_last_name: form.guardian_last_name || null,
          guardian_phone: form.guardian_phone || null,
          division: form.division || null,
          location: form.location || 'In town',
          agent_id: form.agent_id ? Number(form.agent_id) : null,
          assigned_options: form.assigned_options || null,
          optional_stages: Array.isArray(form.optional_stages) ? form.optional_stages : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to update talent profile.');

      setDbTalent(data);
      setForm(buildFormState(data, fallback));
      setEditing(false);
      fetchRecords(dbTalent.id);
      toasts.talent.saved(true, talentFullName(data));
    } catch (err) {
      toasts.talent.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(record, nextStatus) {
    if (!dbTalent) return;
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}/records/${record.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status.');
      toasts.success(`Updated to ${nextStatus.replace('_', ' ')}`);
      fetchRecords(dbTalent.id);
    } catch (err) {
      toasts.error(err.message);
    }
  }

  async function handleDeleteRecord(record) {
    if (!dbTalent) return;
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}/records/${record.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete record.');
      toasts.success('Record removed.');
      fetchRecords(dbTalent.id);
    } catch (err) {
      toasts.error(err.message);
    }
  }

  async function handleSyncJourney() {
    if (!dbTalent) return;
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}/records/sync-journey`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to sync journey.');
      toasts.success('Journey initialized from workflow.');
      fetchRecords(dbTalent.id);
    } catch (err) {
      toasts.error(err.message);
    }
  }

  async function handleQuickActivity() {
    if (!dbTalent || !quickTitle.trim()) return;
    try {
      const res = await fetch(`/api/talents/${dbTalent.id}/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          record_type: 'activity',
          title: quickTitle.trim(),
          status: 'logged',
          metadata: { activity_type: quickType, tag: quickTag },
        }),
      });
      if (!res.ok) throw new Error('Failed to log activity.');
      setQuickTitle('');
      toasts.success('Activity logged.');
      fetchRecords(dbTalent.id);
    } catch (err) {
      toasts.error(err.message);
    }
  }

  const workflowActions = useMemo(
    () =>
      records
        .filter((r) => r.record_type === 'workflow_action')
        .sort((a, b) => a.id - b.id),
    [records]
  );

  const tasks = useMemo(
    () =>
      records.filter((r) => {
        if (r.record_type !== 'task') return false;
        if (taskStatusFilter !== 'all' && r.status !== taskStatusFilter) return false;
        if (taskPriorityFilter !== 'all' && r.priority !== taskPriorityFilter) return false;
        return true;
      }),
    [records, taskStatusFilter, taskPriorityFilter]
  );

  const journeyRecords = useMemo(
    () => records.filter((r) => r.record_type === 'journey').sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id)),
    [records]
  );

  const journeyPhases = useMemo(() => {
    const groups = [];
    const byKey = new Map();
    for (const stage of journeyRecords) {
      const meta = stage.metadata || {};
      const key = meta.phase_id ? `id:${meta.phase_id}` : `name:${meta.phase_name || 'Unassigned Phase'}`;
      if (!byKey.has(key)) {
        const group = {
          key,
          phaseName: meta.phase_name || 'Other Stages',
          stages: [],
          completedCount: 0,
        };
        byKey.set(key, group);
        groups.push(group);
      }
      const g = byKey.get(key);
      g.stages.push(stage);
      if (stage.status === 'completed' || stage.status === 'approved') {
        g.completedCount += 1;
      }
    }
    return groups;
  }, [journeyRecords]);

  const fileRecords = useMemo(
    () => records.filter((r) => r.record_type === 'file'),
    [records]
  );

  const activityRecords = useMemo(
    () =>
      records
        .filter((r) => r.record_type === 'activity')
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [records]
  );

  const displayName = dbTalent ? talentFullName(dbTalent) : fallback.name;
  const displayType = dbTalent ? dbTalent.type : fallback.type;
  const displayDivision = dbTalent ? (dbTalent.division || '—') : fallback.division;
  const displayWorkflow = dbTalent ? (dbTalent.workflow?.name || 'No workflow') : talentDetail.workflow;
  const displaySigned = dbTalent
    ? (dbTalent.talent_code ? `Talent code: ${dbTalent.talent_code}` : `Talent ID: ${dbTalent.id}`)
    : talentDetail.signed;

  const progressView = progress || {
    stagesCompleted: '0 of 0',
    currentlyOpen: '0 stages',
    daysInWorkflow: '0',
    waitingOnTalent: '0 days',
    tasksPending: 0,
    tasksCompleted: 0,
  };

  const personalFields = [
    { key: 'first_name', label: 'First name', type: 'text' },
    { key: 'last_name', label: 'Last name', type: 'text' },
    { key: 'email', label: 'Email', type: 'email', locked: true },
    { key: 'phone_number', label: 'Phone number', type: 'text' },
    { key: 'instagram', label: 'Instagram', type: 'text' },
    { key: 'tiktok', label: 'TikTok', type: 'text' },
    { key: 'cc_email', label: 'CC email (parent/guardian)', type: 'email' },
    { key: 'guardian_first_name', label: 'Guardian first name', type: 'text' },
    { key: 'guardian_last_name', label: 'Guardian last name', type: 'text' },
    { key: 'guardian_phone', label: 'Guardian phone', type: 'text' },
  ];

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-4">
        <span className="fs-7 text-primary fw-semibold" role="button" onClick={() => navigate('/talent')}>
          ← Talents
        </span>
      </div>

      <div className="card mb-6">
        <div className="card-body d-flex align-items-center flex-wrap gap-4">
          <Avatar name={displayName} size={60} />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="fw-bold m-0">{displayName}</h2>
              <Badge tone="primary">{displayType}</Badge>
              <Badge tone="info">{displayDivision}</Badge>
              <Badge tone="success">{displayWorkflow}</Badge>
            </div>
            <div className="text-muted fs-7 mt-1">{displaySigned}</div>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => navigate(`/talents-journey/${dbTalent?.workflow_ref || dbTalent?.ref_id || id}`)}
              disabled={!dbTalent}
            >
              View Talent Journey
            </button>
            <button type="button" className="btn btn-sm btn-light" onClick={() => setRecordModal({ mode: 'add', recordType: 'task' })} disabled={!dbTalent}>
              + New task
            </button>
            <button type="button" className="btn btn-sm btn-light" onClick={() => setRecordModal({ mode: 'add', recordType: 'file' })} disabled={!dbTalent}>
              + Upload file
            </button>
          </div>
        </div>
      </div>

      <ul className="nav nav-pills mb-6">
        {TABS.map((t) => {
          const badgeCount = t.recordType ? counts[t.recordType] || 0 : null;
          return (
            <li className="nav-item" key={t.key}>
              <button
                type="button"
                className={`nav-link btn btn-sm ${tab === t.key ? 'btn-dark' : 'btn-light'} me-2`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                {badgeCount !== null && (
                  <span className="badge badge-sm bg-secondary text-dark ms-2">{badgeCount}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {tab === 'Overview' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h3 className="card-title fw-bold mb-0">Personal Details</h3>
                <div className="d-flex gap-2">
                  {editing ? (
                    <>
                      <button type="button" className="btn btn-sm btn-light" onClick={handleCancelEdit} disabled={saving}>
                        Cancel
                      </button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveProfile} disabled={saving}>
                        {saving ? 'Saving…' : 'Save changes'}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-sm btn-light-primary" onClick={handleStartEdit}>
                      Edit profile
                    </button>
                  )}
                </div>
              </div>
              <div className="card-body">
                <div className="row g-4">
                  {personalFields.map((f) => (
                    <div className="col-md-4" key={f.key}>
                      <label className="form-label text-muted fs-8 mb-1">{f.label}</label>
                      <input
                        type={f.type}
                        className="form-control form-control-sm"
                        value={form[f.key] || ''}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        disabled={!editing || !!f.locked}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Agency</h3></div>
              <div className="card-body d-flex flex-column gap-4">
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="form-label text-muted fs-8 mb-1">Type</label>
                    <select className="form-select form-select-sm" value={form.type} disabled>
                      <option value="Model">Model</option>
                      <option value="Talent">Talent</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label text-muted fs-8 mb-1">Division</label>
                    <input
                      className="form-control form-control-sm"
                      value={form.division}
                      onChange={(e) => updateField('division', e.target.value)}
                      disabled={!editing}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label text-muted fs-8 mb-1">Location</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.location}
                      onChange={(e) => updateField('location', e.target.value)}
                      disabled={!editing}
                    >
                      <option value="In town">In town</option>
                      <option value="Out of town">Out of town</option>
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label text-muted fs-8 mb-1">Current Stage Agent</label>
                    <input
                      className="form-control form-control-sm"
                      value={form.assignedAgentName}
                      title="Assigned automatically from the current workflow stage"
                      disabled
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label text-muted fs-8 mb-1">Workflow</label>
                  <input className="form-control form-control-sm" value={form.workflowName} disabled />
                </div>

                {workflowStageOptions.length > 0 && (
                  <div className="row g-3">
                    {workflowStageOptions.map((st) => {
                      const rawVal =
                        form.assigned_options?.[String(st.stage_id)] ??
                        form.assigned_options?.[st.stage_name];
                      const selectedVals = Array.isArray(rawVal)
                        ? rawVal.map(String)
                        : rawVal
                          ? [String(rawVal)]
                          : [];
                      return (
                        <div className="col-md-4" key={st.stage_id}>
                          <label className="form-label text-muted fs-8 mb-1">{st.stage_name} Options</label>
                          <div className="d-flex flex-wrap gap-3">
                            {st.options.map((opt) => {
                              const optId = String(opt.id);
                              const checked =
                                selectedVals.includes(optId) ||
                                selectedVals.some((v) => v.toLowerCase() === opt.name.toLowerCase());
                              return (
                                <div className="form-check" key={opt.id}>
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id={`detail-stage-opt-${st.stage_id}-${opt.id}`}
                                    checked={checked}
                                    disabled={!editing}
                                    onChange={() => {
                                      const nextVals = checked
                                        ? selectedVals.filter(
                                            (v) => v !== optId && v.toLowerCase() !== opt.name.toLowerCase()
                                          )
                                        : [...selectedVals, optId];
                                      updateField('assigned_options', {
                                        ...(form.assigned_options || {}),
                                        [String(st.stage_id)]: nextVals,
                                      });
                                    }}
                                  />
                                  <label
                                    className="form-check-label fs-7"
                                    htmlFor={`detail-stage-opt-${st.stage_id}-${opt.id}`}
                                  >
                                    {opt.name}
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div>
                  <label className="form-label text-muted fs-8 mb-1">Optional stages</label>
                  <div className="d-flex flex-column gap-2">
                    {optionalStages.map((s) => {
                      const checked = Array.isArray(form.optional_stages) && form.optional_stages.includes(s.label);
                      return (
                        <div className="form-check form-switch" key={s.label}>
                          <input
                            className="form-check-input"
                            type="checkbox"
                            checked={checked}
                            disabled={!editing}
                            id={`detail-opt-stage-${s.label}`}
                            onChange={() => {
                              const current = Array.isArray(form.optional_stages) ? form.optional_stages : [];
                              const next = checked
                                ? current.filter((x) => x !== s.label)
                                : [...current, s.label];
                              updateField('optional_stages', next);
                            }}
                          />
                          <label className="form-check-label fs-7" htmlFor={`detail-opt-stage-${s.label}`}>
                            {s.label}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card mb-4">
              <div className="card-header"><h3 className="card-title fw-bold">Profile</h3></div>
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Talent code</span>
                  <span className="fw-bold">{form.talent_code || '—'}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Linked parent login ID</span>
                  <span className="fw-bold">{form.optional_id || '—'}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title fw-bold">Progress</h3></div>
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Stages completed</span>
                  <span className="fw-bold">{progressView.stagesCompleted}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Currently open</span>
                  <span className="fw-bold">{progressView.currentlyOpen}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Days in workflow</span>
                  <span className="fw-bold">{progressView.daysInWorkflow}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Waiting on talent</span>
                  <span className="fw-bold text-warning">{progressView.waitingOnTalent}</span>
                </div>
                <div className="d-flex justify-content-between border-top pt-2 mt-1">
                  <span className="text-muted fs-7">Tasks (pending / done)</span>
                  <span className="fw-bold">{progressView.tasksPending} / {progressView.tasksCompleted}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'WorkflowActions' && (
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <div>
              <h3 className="card-title fw-bold mb-0">Workflow Actions &amp; Submissions</h3>
              <div className="text-muted fs-7">
                Talent-assigned workflow steps, form/document submissions, and agent approvals
              </div>
            </div>
            {dbTalent && workflowActions.length === 0 && dbTalent.workflow_id && (
              <button type="button" className="btn btn-sm btn-light" onClick={handleSyncJourney}>
                Sync from workflow
              </button>
            )}
          </div>
          <div className="card-body">
            {recordsLoading ? (
              <div className="text-center text-muted py-5">Loading workflow actions…</div>
            ) : workflowActions.length === 0 ? (
              <div className="text-center text-muted py-5">No workflow actions assigned yet.</div>
            ) : (() => {
              const isActionCompleted = (w) => (
                w.approval_status === 'approved'
                || w.submission_status === 'approved'
                || w.status === 'completed'
              );
              const inProgressActions = workflowActions.filter((w) => !isActionCompleted(w));
              const completedActions = workflowActions.filter(isActionCompleted);
              const sections = [
                {
                  key: 'in_progress',
                  title: 'In Progress',
                  tone: 'primary',
                  items: inProgressActions,
                  open: inProgressOpen,
                  onToggle: () => setInProgressOpen((v) => !v),
                  emptyText: 'No in-progress workflow actions.',
                },
                {
                  key: 'completed',
                  title: 'Approved & Completed',
                  tone: 'success',
                  items: completedActions,
                  open: completedOpen,
                  onToggle: () => setCompletedOpen((v) => !v),
                  emptyText: 'No approved or completed workflow actions yet.',
                },
              ];

              const renderActionRow = (w) => {
                const stepType = w.step_type || w.step?.type || w.metadata?.step_type;
                const stepActor = w.step?.actor || w.metadata?.actor || (['agent_approval', 'mark_attendance', 'assign_agent'].includes(stepType) ? 'agent' : 'talent');
                const stepSettings = w.metadata?.settings || w.step?.settings || {};
                const isAgentApproval = stepType === 'agent_approval';
                const isAgentOwned = stepActor === 'agent' || isAgentApproval;
                const isProvideAccess = stepType === 'provide_access';
                const isViewResources = stepType === 'view_resources';
                const isAssignAgentStep = stepType === 'assign_agent';
                const isMarkAttendance = stepType === 'mark_attendance';
                const isOpen = w.approval_status !== 'approved' && w.approval_status !== 'not_required' && w.status !== 'completed';
                const accessFields = Array.isArray(w.submission_data?.accessFields) ? w.submission_data.accessFields : [];
                const hasAccessValues = accessFields.some((f) => String(f?.value || '').trim() !== '');
                const adminAttachments = Array.isArray(w.metadata?.attachments) ? w.metadata.attachments : [];
                const stageHasAgentApproval = workflowActions.some(
                  (other) =>
                    other.id !== w.id &&
                    (other.step_type || other.step?.type || other.metadata?.step_type) === 'agent_approval' &&
                    other.stage_id &&
                    other.stage_id === w.stage_id
                );
                const stepMetaOf = (rec) => ({
                  type: rec.step_type || rec.step?.type || rec.metadata?.step_type || null,
                  optionId: rec.step?.option_id ?? rec.metadata?.option_id ?? null,
                  groupName: rec.step?.group_name ?? rec.metadata?.group_name ?? null,
                  sortOrder: rec.step?.sort_order ?? 0,
                  stepId: Number(rec.step_id ?? rec.step?.id ?? rec.id),
                });
                const myStepMeta = stepMetaOf(w);
                const nextWorkflowAction = !isAgentApproval && w.stage_id
                  ? workflowActions
                      .filter((other) => {
                        if (other.id === w.id) return false;
                        if (Number(other.stage_id) !== Number(w.stage_id)) return false;
                        const m = stepMetaOf(other);
                        if (myStepMeta.optionId && m.optionId && Number(myStepMeta.optionId) !== Number(m.optionId)) return false;
                        if ((myStepMeta.groupName || null) !== (m.groupName || null)) return false;
                        return m.sortOrder > myStepMeta.sortOrder
                          || (m.sortOrder === myStepMeta.sortOrder && m.stepId > myStepMeta.stepId);
                      })
                      .sort((a, b) => {
                        const ma = stepMetaOf(a);
                        const mb = stepMetaOf(b);
                        return (ma.sortOrder - mb.sortOrder) || (ma.stepId - mb.stepId);
                      })[0] || null
                  : null;
                const delegatedToApprovalStep = Boolean(
                  !isAgentApproval && nextWorkflowAction && stepMetaOf(nextWorkflowAction).type === 'agent_approval'
                );
                const siblingSubmission = isAgentApproval
                  ? workflowActions.find(
                      (other) =>
                        other.id !== w.id &&
                        (other.stage_id === w.stage_id || (w.journey_record_id && other.journey_record_id === w.journey_record_id)) &&
                        (other.step_type || other.step?.type || other.metadata?.step_type) !== 'agent_approval' &&
                        ['submitted', 'pending_approval', 'resubmitted', 'approved'].includes(other.submission_status)
                    )
                  : null;
                const isNoApproval = w.approval_status === 'not_required' || stepSettings.needsAgentApproval === false || stepSettings.requireAgentApproval === false;
                const isAgentCompleted = isAgentApproval && (w.approval_status === 'approved' || w.status === 'completed');
                const isAgentReady = isAgentApproval && !isAgentCompleted && siblingSubmission && ['submitted', 'pending_approval', 'resubmitted'].includes(siblingSubmission.submission_status);
                const needsAgentReview = isAgentApproval
                  ? (isOpen && (isAgentReady || !stageHasAgentApproval))
                  : (!isAgentOwned && !delegatedToApprovalStep && !isNoApproval && ['submitted', 'pending_approval', 'resubmitted'].includes(w.submission_status));
                const needsAdminInfo = isProvideAccess && isOpen && !stepSettings.assignValuesNow && !hasAccessValues && !w.metadata?.access_provided_at;
                const needsAdminUpload = isViewResources && stepActor !== 'agent' && isOpen && stepSettings.uploadFilesNow !== true && adminAttachments.length === 0 && !w.metadata?.admin_uploaded_at;
                const needsAgentStepAction = isAgentOwned && isOpen && !needsAgentReview && !isAgentReady;
                const canViewOnly = !isAgentOwned && isNoApproval && ['submitted', 'approved'].includes(w.submission_status);
                const stageNameLower = String(w.stage?.name || w.metadata?.stage_name || '').toLowerCase();
                const isShootAction = /testing|images pending|shoot/.test(stageNameLower) || /shoot|photographer/.test(String(w.title || '').toLowerCase());
                const openAdminAction = (actionType) => {
                  setAdminActionRecord({
                    ...w,
                    step_type: stepType,
                    step: { id: w.step_id, type: stepType, actor: stepActor, settings: stepSettings },
                    settings: stepSettings,
                    talent: dbTalent,
                    talent_id: dbTalent?.id || w.talent_id,
                    action_type: actionType,
                  });
                };
                return (
                  <tr key={w.id}>
                    <td>
                      <div className="fw-semibold text-dark">{w.title}</div>
                      {(isAgentApproval || isAgentOwned) && (
                        <div className="mt-1">
                          {isAgentCompleted || (!isOpen && isAgentOwned) ? (
                            <Badge tone="success">Completed</Badge>
                          ) : isAgentApproval && isAgentReady ? (
                            <Badge tone="warning">Ready to Approve</Badge>
                          ) : isAgentOwned ? (
                            <Badge tone="warning">Action Required</Badge>
                          ) : (
                            <Badge tone="secondary">Waiting for Talent Submission</Badge>
                          )}
                        </div>
                      )}
                      {needsAdminInfo && <div className="text-warning fs-8">Waiting for agency to provide details</div>}
                      {needsAdminUpload && <div className="text-warning fs-8">Waiting for agency to upload documents</div>}
                      {w.rejection_reason && (w.submission_status === 'rejected' || w.approval_status === 'rejected') && (
                        <div className="text-danger fs-8">Rejected: {w.rejection_reason}</div>
                      )}
                      {w.reviewer_notes && w.submission_status === 'changes_requested' && (
                        <div className="text-warning fs-8">Changes requested: {w.reviewer_notes}</div>
                      )}
                    </td>
                    <td>{w.stage?.name || w.metadata?.stage_name || '—'}</td>
                    <td>
                      <Badge tone={STATUS_TONE[w.submission_status] || 'secondary'}>
                        {w.submission_status?.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={STATUS_TONE[w.approval_status] || 'secondary'}>
                        {w.approval_status?.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td>{formatDate(w.submitted_at)}</td>
                    <td className="text-end">
                      <div className="d-flex justify-content-end gap-2 flex-wrap">
                        {needsAdminInfo && (
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => openAdminAction('provide_info')}
                          >
                            Provide Info
                          </button>
                        )}
                        {needsAdminUpload && (
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => openAdminAction('upload_document')}
                          >
                            Upload Document
                          </button>
                        )}
                        {needsAgentStepAction && (
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() => openAdminAction(
                              isMarkAttendance ? 'mark_attendance'
                                : isAssignAgentStep ? 'assign_agent'
                                : isViewResources ? 'upload_document'
                                : 'complete_agent_step'
                            )}
                          >
                            {isMarkAttendance ? 'Mark Attendance'
                              : isAssignAgentStep ? 'Assign / Complete'
                              : isAgentApproval ? 'Review & Approve'
                              : w.admin_action_label
                                || 'Mark Complete'}
                          </button>
                        )}
                        {isProvideAccess && isOpen && !needsAdminInfo && (
                          <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={() => openAdminAction('provide_info')}
                          >
                            Edit Info
                          </button>
                        )}
                        {isShootAction && (
                          <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={() => setShootRecord(w)}
                          >
                            Shoot Details
                          </button>
                        )}
                        {needsAgentReview ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-light-primary"
                            onClick={() =>
                              setReviewRecord({
                                ...w,
                                step_type: stepType,
                                talent: dbTalent,
                                source_record: isAgentApproval ? siblingSubmission : undefined,
                              })
                            }
                          >
                            Review &amp; Approve
                          </button>
                        ) : canViewOnly ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={() => setReviewRecord({ ...w, talent: dbTalent })}
                          >
                            View
                          </button>
                        ) : !needsAdminInfo && !needsAdminUpload && !needsAgentStepAction && !isProvideAccess && !isShootAction && !isAgentOwned ? (
                          <span className="text-muted fs-8">{isAgentCompleted ? 'Completed' : '—'}</span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              };

              return (
                <div className="d-flex flex-column gap-4">
                  {sections.map((sec) => (
                    <div key={sec.key} className="border rounded-3 overflow-hidden">
                      <button
                        type="button"
                        onClick={sec.onToggle}
                        aria-expanded={sec.open}
                        className="w-100 d-flex align-items-center justify-content-between px-4 py-3 bg-light border-0 text-start"
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-bold text-dark fs-6">{sec.title}</span>
                          <Badge tone={sec.tone}>{sec.items.length}</Badge>
                        </div>
                        <span className="text-muted fs-8 fw-semibold">
                          {sec.open ? 'Hide ▲' : 'Show ▼'}
                        </span>
                      </button>

                      {sec.open && (
                        <div className="p-4">
                          {sec.items.length === 0 ? (
                            <div className="text-center text-muted fs-7 py-3">{sec.emptyText}</div>
                          ) : (
                            <div className="table-responsive">
                              <table className="table align-middle table-row-dashed fs-6 gy-4 mb-0">
                                <thead>
                                  <tr className="text-start text-muted fw-bold fs-7 text-uppercase">
                                    <th>Action</th>
                                    <th>Stage</th>
                                    <th>Submission Status</th>
                                    <th>Approval Status</th>
                                    <th>Submitted</th>
                                    <th className="text-end">Actions</th>
                                  </tr>
                                </thead>
                                <tbody>{sec.items.map(renderActionRow)}</tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {tab === 'Tasks' && (
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center gap-2">
              <select
                className="form-select form-select-sm w-auto"
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="approved">Approved</option>
              </select>
              <select
                className="form-select form-select-sm w-auto"
                value={taskPriorityFilter}
                onChange={(e) => setTaskPriorityFilter(e.target.value)}
              >
                <option value="all">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setRecordModal({ mode: 'add', recordType: 'task' })}
              disabled={!dbTalent}
            >
              + Add task
            </button>
          </div>
          <div className="card-body">
            {recordsLoading ? (
              <div className="text-center text-muted py-5">Loading tasks…</div>
            ) : tasks.length === 0 ? (
              <div className="text-center text-muted py-5">No tasks found for this talent.</div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle table-row-dashed fs-6 gy-4">
                  <thead>
                    <tr className="text-start text-muted fw-bold fs-7 text-uppercase">
                      <th>Task</th>
                      <th>Assigned To</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Due Date</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => {
                      const isDone = t.status === 'completed' || t.status === 'approved';
                      const assigneeName = t.assignee
                        ? `${t.assignee.first_name || ''} ${t.assignee.last_name || ''}`.trim()
                        : 'Unassigned';
                      return (
                        <tr key={t.id}>
                          <td>
                            <div className="fw-semibold text-dark">{t.title}</div>
                            {t.description && <div className="text-muted fs-8">{t.description}</div>}
                          </td>
                          <td>{assigneeName}</td>
                          <td><Badge tone={PRIORITY_TONE[t.priority] || 'secondary'}>{t.priority || 'medium'}</Badge></td>
                          <td><Badge tone={STATUS_TONE[t.status] || 'secondary'}>{t.status}</Badge></td>
                          <td>{formatDate(t.due_date)}</td>
                          <td className="text-end">
                            <div className="d-flex justify-content-end gap-2">
                              <button
                                type="button"
                                className="btn btn-sm btn-light"
                                onClick={() => handleStatusChange(t, isDone ? 'pending' : 'completed')}
                              >
                                {isDone ? 'Reopen' : 'Complete'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-light"
                                onClick={() => setRecordModal({ mode: 'edit', recordType: 'task', initial: t })}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-light-danger"
                                onClick={() => handleDeleteRecord(t)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'Journey' && (
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <div>
              <h3 className="card-title fw-bold mb-0">Talent Journey</h3>
              <div className="text-muted fs-7">
                {displayWorkflow} · {progressView.stagesCompleted} completed
              </div>
            </div>
            <div className="d-flex gap-2">
              {dbTalent && journeyRecords.length === 0 && dbTalent.workflow_id && (
                <button type="button" className="btn btn-sm btn-light" onClick={handleSyncJourney}>
                  Sync from workflow
                </button>
              )}
              {dbTalent?.workflow_ref && (
                <button
                  type="button"
                  className="btn btn-sm btn-light-primary"
                  onClick={() => navigate(`/talents-journey/${dbTalent.workflow_ref}`)}
                >
                  Open Workflow View
                </button>
              )}
            </div>
          </div>
          <div className="card-body">
            {recordsLoading ? (
              <div className="text-center text-muted py-5">Loading journey…</div>
            ) : journeyPhases.length === 0 ? (
              <div className="text-center text-muted py-5">No journey stages recorded yet.</div>
            ) : (
              <div className="d-flex flex-column gap-5">
                {journeyPhases.map((phaseGroup, pIdx) => {
                  const total = phaseGroup.stages.length;
                  const pct = total > 0 ? Math.round((phaseGroup.completedCount / total) * 100) : 0;
                  return (
                    <div key={phaseGroup.key} className="border rounded-3 overflow-hidden">
                      <div className="px-4 py-3 bg-light border-bottom d-flex align-items-center justify-content-between flex-wrap gap-3">
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-dark text-white">Phase {pIdx + 1}</span>
                          <span className="fw-bold text-dark fs-6">{phaseGroup.phaseName}</span>
                        </div>
                        <div className="d-flex align-items-center gap-3">
                          <span className="text-muted fs-8">
                            {phaseGroup.completedCount} of {total} stages completed ({pct}%)
                          </span>
                          <div className="progress" style={{ width: '110px', height: '6px' }}>
                            <div
                              className="progress-bar bg-success"
                              role="progressbar"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 d-flex flex-column gap-4">
                        {phaseGroup.stages.map((stage, sIdx) => {
                          const meta = stage.metadata || {};
                          return (
                            <div
                              key={stage.id}
                              className={sIdx < phaseGroup.stages.length - 1 ? 'pb-4 border-bottom border-secondary border-opacity-25' : ''}
                            >
                              <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                                <span className="badge badge-sm bg-light text-dark border">#{sIdx + 1}</span>
                                <span className="fw-semibold text-dark">{stage.title}</span>
                                <Badge tone={STATUS_TONE[stage.status] || 'secondary'}>
                                  {stage.status.replace('_', ' ')}
                                </Badge>
                                <span className="text-muted fs-8 ms-auto">
                                  {stage.start_date ? `Started ${formatDate(stage.start_date)}` : 'Not started'}
                                  {meta.end_date ? ` · Ends ${formatDate(meta.end_date)}` : ''}
                                </span>
                              </div>
                              {stage.description && <div className="fs-7 text-muted mb-2">{stage.description}</div>}

                              {stage.is_virtual ? (
                                <div className="d-flex align-items-center justify-content-between gap-2 mt-3">
                                  <span className="text-muted fs-8">
                                    {(() => {
                                      const stActions = workflowActions.filter((w) => Number(w.stage_id) === Number(stage.stage_id));
                                      const done = stActions.filter((w) => ['approved', 'not_required'].includes(w.approval_status) || ['completed', 'approved'].includes(w.status)).length;
                                      return stActions.length > 0
                                        ? `${done} of ${stActions.length} processes completed`
                                        : 'Unlocks automatically when previous stage completes';
                                    })()}
                                  </span>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-light-primary"
                                    onClick={() => dbTalent?.workflow_ref && navigate(`/talents-journey/${dbTalent.workflow_ref}`)}
                                  >
                                    Manage in Workflow
                                  </button>
                                </div>
                              ) : (
                                <div className="d-flex align-items-center gap-2 mt-3">
                                  <select
                                    className="form-select form-select-sm w-auto"
                                    value={stage.status}
                                    onChange={(e) => handleStatusChange(stage, e.target.value)}
                                  >
                                    <option value="locked">Locked</option>
                                    <option value="pending">Pending</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="completed">Completed</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-light"
                                    onClick={() => setRecordModal({ mode: 'edit', recordType: 'journey', initial: stage })}
                                  >
                                    Edit
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'Files' && (
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h3 className="card-title fw-bold mb-0">Files &amp; Documents</h3>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setRecordModal({ mode: 'add', recordType: 'file' })}
              disabled={!dbTalent}
            >
              + Upload file
            </button>
          </div>
          <div className="card-body">
            {recordsLoading ? (
              <div className="text-center text-muted py-5">Loading files…</div>
            ) : fileRecords.length === 0 ? (
              <div className="text-center text-muted py-5">No files uploaded yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle table-row-dashed fs-6 gy-4">
                  <thead>
                    <tr className="text-start text-muted fw-bold fs-7 text-uppercase">
                      <th>File</th>
                      <th>Type</th>
                      <th>Uploaded</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fileRecords.map((f) => (
                      <tr key={f.id}>
                        <td>
                          <div className="fw-semibold text-dark">{f.file_name || f.title}</div>
                          {f.description && <div className="text-muted fs-8">{f.description}</div>}
                        </td>
                        <td>{f.file_type || 'Document'}</td>
                        <td>{formatDate(f.created_at)}</td>
                        <td><Badge tone={STATUS_TONE[f.status] || 'secondary'}>{f.status}</Badge></td>
                        <td className="text-end">
                          <div className="d-flex justify-content-end gap-2">
                            {f.file_url && (
                              <a
                                href={`/api/talents/${dbTalent.id}/records/${f.id}/download`}
                                className="btn btn-sm btn-light-primary"
                                target="_blank"
                                rel="noreferrer"
                              >
                                Download
                              </a>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-light"
                              onClick={() => setRecordModal({ mode: 'edit', recordType: 'file', initial: f })}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-light-danger"
                              onClick={() => handleDeleteRecord(f)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'Activities' && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-body">
                <textarea
                  className="form-control mb-3"
                  rows={3}
                  placeholder="Log a note or activity about this talent…"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                ></textarea>
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <select className="form-select form-select-sm w-auto" value={quickType} onChange={(e) => setQuickType(e.target.value)}>
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="reminder">Reminder</option>
                    <option value="meeting">Meeting</option>
                  </select>
                  <select className="form-select form-select-sm w-auto" value={quickTag} onChange={(e) => setQuickTag(e.target.value)}>
                    <option value="General">General</option>
                    <option value="Development">Development</option>
                    <option value="Testing">Testing</option>
                    <option value="Behaviour">Behaviour</option>
                    <option value="Payment">Payment</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary ms-auto"
                    onClick={handleQuickActivity}
                    disabled={!dbTalent || !quickTitle.trim()}
                  >
                    Log activity
                  </button>
                </div>
              </div>
            </div>

            {activityRecords.length === 0 ? (
              <div className="card">
                <div className="card-body text-center text-muted py-5">No activities logged yet.</div>
              </div>
            ) : (
              activityRecords.map((a) => {
                const meta = a.metadata || {};
                const performer = a.creator
                  ? `${a.creator.first_name || ''} ${a.creator.last_name || ''}`.trim()
                  : 'System';
                return (
                  <div className="card mb-3" key={a.id}>
                    <div className="card-body">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <span className="fw-semibold text-dark">{a.title}</span>
                        <Badge tone="secondary">{meta.activity_type || 'activity'}</Badge>
                        {meta.tag && <Badge tone="info">{meta.tag}</Badge>}
                        <span className="text-muted fs-8 ms-auto">{formatDate(a.created_at)} · {performer}</span>
                      </div>
                      {a.description && <div className="fs-7 text-gray-700 mt-1">{a.description}</div>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="col-lg-4">
            <div className="card">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h3 className="card-title fw-bold mb-0">Record Summary</h3>
                <button
                  type="button"
                  className="btn btn-sm btn-light-primary"
                  onClick={() => setRecordModal({ mode: 'add', recordType: 'activity' })}
                  disabled={!dbTalent}
                >
                  + Detailed
                </button>
              </div>
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Total records</span>
                  <span className="fw-bold">{counts.all}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Tasks</span>
                  <span className="fw-bold">{counts.task}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Journey stages</span>
                  <span className="fw-bold">{counts.journey}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Files &amp; documents</span>
                  <span className="fw-bold">{counts.file}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted fs-7">Activities</span>
                  <span className="fw-bold">{counts.activity}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <TalentRecordModal
        open={!!recordModal}
        mode={recordModal?.mode || 'add'}
        recordType={recordModal?.recordType || 'task'}
        initial={recordModal?.initial || null}
        talentId={dbTalent?.id}
        agents={agents}
        onClose={() => setRecordModal(null)}
        onSaved={() => dbTalent && fetchRecords(dbTalent.id)}
      />

      <TalentSubmissionModal
        open={!!submissionRecord}
        record={submissionRecord}
        talentId={dbTalent?.id}
        onClose={() => setSubmissionRecord(null)}
        onSubmitted={() => dbTalent && fetchRecords(dbTalent.id)}
      />

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => dbTalent && fetchRecords(dbTalent.id)}
      />

      <ShootDetailsModal
        open={!!shootRecord}
        record={shootRecord}
        talentId={dbTalent?.id}
        onClose={() => setShootRecord(null)}
        onSaved={() => dbTalent && fetchRecords(dbTalent.id)}
      />

      <AdminActionModal
        open={!!adminActionRecord}
        record={adminActionRecord}
        talentId={dbTalent?.id || adminActionRecord?.talent_id}
        actionType={adminActionRecord?.action_type || null}
        onClose={() => setAdminActionRecord(null)}
        onSaved={() => dbTalent && fetchRecords(dbTalent.id)}
      />
    </div>
  );
}
