import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import { newTalentDivisions, optionalStages } from '../../mock/talent';
import { toasts } from '../../utils/toasts';

const initialForm = {
  firstName: '',
  lastName: '',
  email: '',
  ccEmail: '',
  type: 'Model',
  division: newTalentDivisions[0],
  location: 'In town',
  workflowId: '',
};

export default function NewTalentModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [stages, setStages] = useState(optionalStages);
  const [workflows, setWorkflows] = useState([]);
  const [divisions, setDivisions] = useState(newTalentDivisions);
  const [stageOptions, setStageOptions] = useState([]);
  const [stageOptionsLoading, setStageOptionsLoading] = useState(false);
  const [assignedOptions, setAssignedOptions] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(initialForm);
    setStages(optionalStages.map((s) => ({ ...s })));
    setStageOptions([]);
    setAssignedOptions({});

    let cancelled = false;
    Promise.all([
      fetch('/api/workflows').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/agent-types').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([workflowRows, typeRows]) => {
      if (cancelled) return;
      const wfList = Array.isArray(workflowRows)
        ? workflowRows.filter((w) => w.status === 'published')
        : [];
      const divList = Array.isArray(typeRows)
        ? typeRows.filter((t) => t.category === 'division').map((t) => t.name)
        : [];

      setWorkflows(wfList);
      if (divList.length > 0) setDivisions(divList);

      const defaultWf = wfList[0];
      setForm((f) => ({
        ...f,
        division: divList[0] || f.division,
        workflowId: defaultWf?.id ? String(defaultWf.id) : '',
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !form.workflowId) {
      setStageOptions([]);
      setAssignedOptions({});
      setStageOptionsLoading(false);
      return;
    }
    let cancelled = false;
    setStageOptions([]);
    setStageOptionsLoading(true);
    fetch(`/api/workflows/${form.workflowId}/options`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (cancelled) return;
        setStageOptions(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setStageOptions([]);
      })
      .finally(() => {
        if (!cancelled) setStageOptionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, form.workflowId]);

  useEffect(() => {
    if (!stageOptions.length) return;
    const next = {};
    for (const st of stageOptions) {
      const opts = st.options || [];
      if (!opts.length) continue;
      next[String(st.stage_id)] = [String(opts[0].id)];
    }
    setAssignedOptions(next);
  }, [stageOptions]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (error) setError('');
  }

  function toggleStage(label) {
    setStages((s) => s.map((st) => (st.label === label ? { ...st, on: !st.on } : st)));
  }

  async function handleCreate() {
    const cleanFirst = form.firstName.trim();
    const cleanLast = form.lastName.trim();
    const cleanEmail = form.email.trim();
    if (!cleanFirst) {
      setError('First name is required.');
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
          first_name: cleanFirst,
          last_name: cleanLast,
          email: cleanEmail,
          cc_email: form.ccEmail.trim() || null,
          type: form.type,
          division: form.division,
          location: form.location,
          workflow_id: form.workflowId ? Number(form.workflowId) : null,
          optional_stages: enabledOptionalStages,
          assigned_options: Object.keys(assignedOptions).length > 0 ? assignedOptions : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create talent profile.');
      }

      toasts.talent.saved(false, `${cleanFirst} ${cleanLast}`.trim());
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
          <label className="form-label fw-semibold">First name</label>
          <input
            className="form-control"
            value={form.firstName}
            onChange={(e) => update('firstName', e.target.value)}
            placeholder="e.g. Ava"
          />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Last name</label>
          <input
            className="form-control"
            value={form.lastName}
            onChange={(e) => update('lastName', e.target.value)}
            placeholder="e.g. Sinclair"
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
          <label className="form-label fw-semibold">CC Email <span className="text-muted fw-normal fs-8">(optional)</span></label>
          <input
            type="email"
            className="form-control"
            value={form.ccEmail}
            onChange={(e) => update('ccEmail', e.target.value)}
            placeholder="Parent / guardian account email"
          />
          <div className="form-text fs-8">If this email belongs to an existing talent login, the profile will be linked for profile switching.</div>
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

      {stageOptionsLoading ? (
        <div className="mb-4 text-muted fs-7">Loading stage options…</div>
      ) : stageOptions.length > 0 && (
        <div className="mb-4">
          <label className="form-label fw-semibold d-block mb-2">Stage Options</label>
          <div className="row g-3">
            {stageOptions.map((st) => {
              const rawSelected = assignedOptions[String(st.stage_id)];
              const selectedIds = Array.isArray(rawSelected)
                ? rawSelected.map(String)
                : (rawSelected ? [String(rawSelected)] : []);
              return (
                <div className="col-md-6" key={st.stage_id}>
                  <div className="p-3 rounded border bg-light h-100">
                    <div className="fw-semibold text-dark fs-7 mb-1">{st.stage_name}</div>
                    {st.phase_name && <div className="text-muted fs-8 mb-2">{st.phase_name}</div>}
                    <div className="d-flex flex-wrap gap-4">
                      {st.options.map((opt) => {
                        const optId = String(opt.id);
                        const checked = selectedIds.includes(optId);
                        return (
                          <div className="form-check" key={opt.id}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`new-stage-opt-${st.stage_id}-${opt.id}`}
                              checked={checked}
                              onChange={() => {
                                const nextIds = checked
                                  ? selectedIds.filter((x) => x !== optId)
                                  : [...selectedIds, optId];
                                setAssignedOptions((prev) => ({
                                  ...prev,
                                  [String(st.stage_id)]: nextIds,
                                }));
                              }}
                            />
                            <label className=" fs-7" htmlFor={`new-stage-opt-${st.stage_id}-${opt.id}`}>
                              {opt.name}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
