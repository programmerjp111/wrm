import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';
import Icon from '../../../components/common/Icon';

const blankForm = {
  name: '',
  position_in_phase: 'After Advanced Audition Workshop (end of phase)',
  description: '',
  days: '0',
  agent_id: '',
  requirement: 'required',
  allowSkip: false,
  hasOptions: false,
  options: [{ id: null, name: '' }],
  optionPickType: 'single',
  opens_when: 'The previous stage completes',
  completes_when: 'Agent approves',
  email_trigger: 'Create a new template from this stage',
  visibility: 'Talent and agents',
};

function formFromStage(stage) {
  if (!stage) return blankForm;
  const existingOptions = stage.options?.filter((o) => o.name !== 'Default') ?? [];
  const hasOptions = existingOptions.length >= 1;
  return {
    name: stage.name || '',
    position_in_phase: stage.position_in_phase || 'After Advanced Audition Workshop (end of phase)',
    description: stage.description || '',
    days: stage.duration ?? stage.days ?? '0',
    agent_id: stage.agent_id ?? '',
    requirement: stage.requirement || 'required',
    allowSkip: stage.allowSkip || false,
    hasOptions,
    options: hasOptions
      ? existingOptions.map((o) => ({ id: o.id, name: o.name }))
      : [{ id: null, name: '' }],
    optionPickType: stage.optionPickType || 'single',
    opens_when: stage.opens_when || 'The previous stage completes',
    completes_when: stage.completes_when || 'Agent approves',
    email_trigger: stage.email_trigger || 'Create a new template from this stage',
    visibility: stage.visibility || 'Talent and agents',
  };
}

export default function StageFormModal({
  open, mode = 'add', initial, phaseName, onClose, onSubmit,
}) {
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [agents, setAgents] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(mode === 'edit' ? formFromStage(initial) : blankForm);
    setErrors({});
    fetch('/api/agents')
      .then((r) => r.json())
      .then(setAgents)
      .catch(console.error);
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function updateOption(index, value) {
    setForm((f) => ({ ...f, options: f.options.map((o, i) => (i === index ? { ...o, name: value } : o)) }));
  }

  function addOption() {
    setForm((f) => ({ ...f, options: [...f.options, { id: null, name: '' }] }));
  }

  function removeOption(index) {
    setForm((f) => ({ ...f, options: f.options.filter((_, i) => i !== index) }));
  }

  async function handleSubmit() {
    const e = {};
    if (!form.name.trim()) e.name = 'Stage name is required.';
    if (form.hasOptions && !form.options.some((o) => o.name.trim())) e.options = 'Add at least one option name.';
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        agent_id: form.agent_id || null,
        days: form.days ? Number(form.days) : null,
        description: form.description.trim(),
        options: form.hasOptions ? form.options.filter((o) => o.name.trim()) : [],
        position_in_phase: form.position_in_phase,
        requirement: form.requirement,
        allowSkip: form.allowSkip,
        optionPickType: form.optionPickType,
        opens_when: form.opens_when,
        completes_when: form.completes_when,
        email_trigger: form.email_trigger,
        visibility: form.visibility,
      });
      toasts.stage.saved(mode === 'edit');
    } catch {
      toasts.stage.error();
    } finally {
      setSubmitting(false);
    }
  }

  const modalTitle = (
    <div>
      <div className="fs-3 fw-bold text-dark mb-1">
        {mode === 'edit'
          ? `Edit stage — ${initial?.name || ''}`
          : `New stage — ${phaseName ? phaseName : 'Phase 2 · Continued development'}`}
      </div>
      <div className="text-muted fs-8 fw-normal">
        Created in the draft version. Nothing changes for live talent until you publish.
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={720}
      drawer={true}
      disableClose={submitting}
      footer={
        <div className="d-flex align-items-center justify-content-between w-100">
          <div className="text-muted fs-8">
            Adds an 8th change to draft v1.5
          </div>
          <div className="d-flex align-items-center gap-2">
            <button type="button" className="btn btn-light px-5" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary px-5" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Processing…' : mode === 'edit' ? 'Save changes' : 'Create stage and open editor'}
            </button>
          </div>
        </div>
      }
    >
      {/* Row 1: Stage Name & Position in phase */}
      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">
            Stage name
          </label>
          <input
            className={`form-control ${errors.name ? 'is-invalid' : ''}`}
            placeholder="e.g. Testing Preparation"
            value={form.name}
            onChange={(e) => { update('name', e.target.value); setErrors((p) => ({ ...p, name: '' })); }}
          />
          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
        </div>

        {/* <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">
            Position in phase <span className="text-muted fw-normal">— drag to reorder later</span>
          </label>
          <select
            className="form-select"
            value={form.position_in_phase}
            onChange={(e) => update('position_in_phase', e.target.value)}
          >
            <option value="After Advanced Audition Workshop (end of phase)">After Advanced Audition Workshop (end of phase)</option>
            <option value="At the beginning of phase">At the beginning of phase</option>
            <option value="Before Advanced Audition Workshop">Before Advanced Audition Workshop</option>
          </select>
        </div> */}
      </div>

      {/* Row 2: Stage Description */}
      <div className="mb-4">
        <label className="form-label fw-semibold text-dark">
          Stage description <span className="text-muted fw-normal">— internal, for agents</span>
        </label>
        <input
          className="form-control"
          placeholder="What this stage is for"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      {/* Row 3: Duration, Assigned to, Requirement */}
      <div className="row g-4 mb-4 align-items-center">
        <div className="col-md-3">
          <label className="form-label fw-semibold text-dark">Duration (days)</label>
          <input
            type="number"
            min="0"
            className="form-control"
            placeholder="0"
            value={form.days}
            onChange={(e) => update('days', e.target.value)}
          />
        </div>

        <div className="col-md-5">
          <label className="form-label fw-semibold text-dark">Assigned to</label>
          <select
            className="form-select"
            value={form.agent_id}
            onChange={(e) => update('agent_id', e.target.value)}
          >
            <option value="">Assigned agent on the profile</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.first_name} {a.last_name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold text-dark d-block">Requirement</label>
          <div className="d-flex align-items-center gap-3 pt-1">
            <div className="form-check m-0">
              <input
                className="form-check-input"
                type="radio"
                name="stageRequirement"
                id="reqRequired"
                checked={form.requirement === 'required'}
                onChange={() => update('requirement', 'required')}
              />
              <label className="form-check-label text-dark fs-8" htmlFor="reqRequired">
                Required
              </label>
            </div>
            <div className="form-check m-0">
              <input
                className="form-check-input"
                type="radio"
                name="stageRequirement"
                id="reqOptional"
                checked={form.requirement === 'optional'}
                onChange={() => update('requirement', 'optional')}
              />
              <label className="form-check-label text-dark fs-8" htmlFor="reqOptional">
                Optional
              </label>
            </div>

          </div>
        </div>
      </div>

      {/* Row 4: Stage Options Box */}
      <div className="border rounded-3 p-4 mb-4" style={{ background: '#fcfcfd', borderColor: '#e9ecef' }}>
        <div className="form-check mb-2">
          <input
            className="form-check-input me-2"
            type="checkbox"
            id="hasOptions"
            checked={form.hasOptions}
            onChange={(e) => update('hasOptions', e.target.checked)}
          />
          <label className="form-check-label fw-bold text-dark ms-2" htmlFor="hasOptions">
            This stage has options
          </label>
        </div>

        <div className="text-muted fs-8 mb-4 pe-4" style={{ lineHeight: '1.4' }}>
          Use options when the same step comes in variants — one NDA or two, three seminar types, three development paths. Each option gets its own steps, and agents assign one or more per talent.
        </div>

        {form.hasOptions && (
          <>
            <div className="d-flex flex-column gap-2 mb-3">
              {form.options.map((opt, i) => (
                <div className="d-flex align-items-center gap-2" key={i}>
                  <input
                    className={`form-control bg-white ${errors.options && !opt.name.trim() ? 'is-invalid' : ''}`}
                    placeholder={`Option ${i + 1}`}
                    value={opt.name}
                    onChange={(e) => { updateOption(i, e.target.value); setErrors((p) => ({ ...p, options: '' })); }}
                  />
                  <span className="text-muted p-1" role="button" onClick={() => removeOption(i)} style={{ cursor: 'pointer' }}>
                    <Icon name="cross" className="fs-5" />
                  </span>
                </div>
              ))}
            </div>

            {errors.options && <div className="text-danger fs-8 mb-3">{errors.options}</div>}

            <div className="mb-4">
              <span className="text-primary fw-semibold fs-8" role="button" onClick={addOption} style={{ cursor: 'pointer' }}>
                + Add option
              </span>
            </div>

            <div className="d-flex align-items-center gap-4">
              <div className="form-check m-0">
                <input
                  className="form-check-input"
                  type="radio"
                  name="optionPickType"
                  id="pickSingle"
                  checked={form.optionPickType === 'single'}
                  onChange={() => update('optionPickType', 'single')}
                />
                <label className="form-check-label text-dark fs-8" htmlFor="pickSingle">
                  Agent picks one option
                </label>
              </div>

              <div className="form-check m-0">
                <input
                  className="form-check-input"
                  type="radio"
                  name="optionPickType"
                  id="pickMultiple"
                  checked={form.optionPickType === 'multiple'}
                  onChange={() => update('optionPickType', 'multiple')}
                />
                <label className="form-check-label text-dark fs-8" htmlFor="pickMultiple">
                  Agent can pick several
                </label>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Row 5 & 6: 2x2 Grid of Dropdowns */}
      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">Opens when</label>
          <select
            className="form-select"
            value={form.opens_when}
            onChange={(e) => update('opens_when', e.target.value)}
          >
            <option value="The previous stage completes">The previous stage completes</option>
            <option value="Phase starts">Phase starts</option>
            <option value="Manual trigger">Manual trigger</option>
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">Completes when</label>
          <select
            className="form-select"
            value={form.completes_when}
            onChange={(e) => update('completes_when', e.target.value)}
          >
            <option value="Agent approves">Agent approves</option>
            <option value="All steps completed">All steps completed</option>
            <option value="Automatic timer">Automatic timer</option>
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">Email sent when this stage opens</label>
          <select
            className="form-select"
            value={form.email_trigger}
            onChange={(e) => update('email_trigger', e.target.value)}
          >
            <option value="Create a new template from this stage">Create a new template from this stage</option>
            <option value="Select existing template">Select existing template</option>
            <option value="No email">No email</option>
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold text-dark">Who can see it</label>
          <select
            className="form-select"
            value={form.visibility}
            onChange={(e) => update('visibility', e.target.value)}
          >
            <option value="Talent and agents">Talent and agents</option>
            <option value="Agents only">Agents only</option>
            <option value="Talent only">Talent only</option>
          </select>
        </div>
      </div>

      {/* Row 7: Info Banner */}
      <div
        className="rounded-3 p-3 d-flex align-items-center gap-3"
        style={{ background: '#eef6ff', border: '1px solid #d0e6ff' }}
      >
        <div
          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: 20, height: 20, fontSize: 11, fontWeight: 'bold' }}
        >
          !
        </div>
        <div className="fs-8 text-primary" style={{ lineHeight: '1.4' }}>
          The stage is created off by default on every talent profile. Turn it on for the talent who need it, or set it to auto-assign from Workshops & seminars — then publish when you are ready.
        </div>
      </div>
    </Modal>
  );
}
