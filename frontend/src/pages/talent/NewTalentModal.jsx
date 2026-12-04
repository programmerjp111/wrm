import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import { newTalentDivisions, optionalStages } from '../../mock/talent';
import { toasts } from '../../utils/toasts';

const initialForm = {
  fullName: '',
  email: '',
  dob: '',
  type: 'Model',
  division: newTalentDivisions[0],
  location: 'In town',
  agentId: '',
  workflowId: '',
};

export default function NewTalentModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [stages, setStages] = useState(optionalStages);
  const [agents, setAgents] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [divisions, setDivisions] = useState(newTalentDivisions);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(initialForm);
    setStages(optionalStages.map((s) => ({ ...s })));

    let cancelled = false;
    Promise.all([
      fetch('/api/agents').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/workflows').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/agent-types').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([agentRows, workflowRows, typeRows]) => {
      if (cancelled) return;
      const agentList = Array.isArray(agentRows) ? agentRows : [];
      const wfList = Array.isArray(workflowRows)
        ? workflowRows.filter((w) => w.status === 'published')
        : [];
      const divList = Array.isArray(typeRows)
        ? typeRows.filter((t) => t.category === 'division').map((t) => t.name)
        : [];

      setAgents(agentList);
      setWorkflows(wfList);
      if (divList.length > 0) setDivisions(divList);

      const defaultWf = wfList[0];
      setForm((f) => ({
        ...f,
        division: divList[0] || f.division,
        agentId: agentList[0]?.id ? String(agentList[0].id) : '',
        workflowId: defaultWf?.id ? String(defaultWf.id) : '',
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (error) setError('');
  }

  function toggleStage(label) {
    setStages((s) => s.map((st) => (st.label === label ? { ...st, on: !st.on } : st)));
  }

  async function handleCreate() {
    const cleanName = form.fullName.trim();
    const cleanEmail = form.email.trim();
    if (!cleanName) {
      setError('Full name is required.');
      return;
    }
    if (!cleanEmail) {
      setError('Email is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const enabledOptionalStages = stages.filter((s) => s.on).map((s) => s.label);
      const res = await fetch('/api/talents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: cleanName,
          email: cleanEmail,
          dob: form.dob || null,
          type: form.type,
          division: form.division,
          location: form.location,
          agent_id: form.agentId ? Number(form.agentId) : null,
          workflow_id: form.workflowId ? Number(form.workflowId) : null,
          optional_stages: enabledOptionalStages,
          status: 'invited',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create talent profile.');
      }

      toasts.talent.saved(false, data.full_name);
      if (onCreated) onCreated(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create talent profile.');
      toasts.talent.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const onCount = stages.filter((s) => s.on).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Talent Profile"
      width={720}
      drawer
      disableClose={submitting}
      footer={
        <>
          <div className="fs-7 text-muted me-auto">{onCount} optional stage{onCount === 1 ? '' : 's'} on</div>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
            {submitting ? 'Creating…' : 'Create profile and send invite'}
          </button>
        </>
      }
    >
      {error && (
        <div className="alert alert-danger py-2 px-3 mb-3 fs-7">{error}</div>
      )}

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Full name</label>
          <input
            className="form-control"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            placeholder="e.g. Ava Sinclair"
          />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Email</label>
          <input
            type="email"
            className="form-control"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="e.g. ava@example.com"
          />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Date of birth</label>
          <input
            type="date"
            className="form-control"
            value={form.dob}
            onChange={(e) => update('dob', e.target.value)}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Type</label>
          <select className="form-select" value={form.type} onChange={(e) => update('type', e.target.value)}>
            <option value="Model">Model</option>
            <option value="Talent">Talent</option>
            <option value="Both">Both</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Division</label>
          <select className="form-select" value={form.division} onChange={(e) => update('division', e.target.value)}>
            {divisions.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Location</label>
          <select className="form-select" value={form.location} onChange={(e) => update('location', e.target.value)}>
            <option value="In town">In town</option>
            <option value="Out of town">Out of town</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Assigned agent</label>
          <select className="form-select" value={form.agentId} onChange={(e) => update('agentId', e.target.value)}>
            {agents.length === 0 && <option value="">Unassigned</option>}
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {`${a.first_name || ''} ${a.last_name || ''}`.trim() || a.email}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Workflow</label>
          <select className="form-select" value={form.workflowId} onChange={(e) => update('workflowId', e.target.value)}>
            {workflows.length === 0 && <option value="">No published workflow</option>}
            {workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="form-label fw-semibold">Optional stages</label>
      <div className="d-flex flex-column gap-2">
        {stages.map((s) => (
          <div className="form-check form-switch" key={s.label}>
            <input
              className="form-check-input"
              type="checkbox"
              checked={s.on}
              onChange={() => toggleStage(s.label)}
              id={`stage-${s.label}`}
            />
            <label className="form-check-label" htmlFor={`stage-${s.label}`}>{s.label}</label>
          </div>
        ))}
      </div>
    </Modal>
  );
}
