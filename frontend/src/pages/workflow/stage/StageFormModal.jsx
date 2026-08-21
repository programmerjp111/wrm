import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';
import Icon from '../../../components/common/Icon';

const blankForm = {
  name: '', agent_id: '', days: '', description: '',
  hasOptions: false, options: [{ id: null, name: '' }, { id: null, name: '' }],
};

function formFromStage(stage) {
  if (!stage) return blankForm;
  const existingOptions = stage.options?.filter((o) => o.name !== 'Default') ?? [];
  const hasOptions = existingOptions.length >= 1;
  return {
    name: stage.name || '',
    agent_id: stage.agent_id ?? '',
    days: stage.duration ?? stage.days ?? '',
    description: stage.description || '',
    hasOptions,
    options: hasOptions ? existingOptions.map((o) => ({ id: o.id, name: o.name })) : [{ id: null, name: '' }, { id: null, name: '' }],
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
    if (!form.agent_id) e.agent_id = 'Please assign an agent.';
    if (form.hasOptions && !form.options.some((o) => o.name.trim())) e.options = 'Add at least one option name.';
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        agent_id: form.agent_id,
        days: form.days ? Number(form.days) : null,
        description: form.description.trim(),
        options: form.hasOptions ? form.options.filter((o) => o.name.trim()) : [],
      });
      toasts.stage.saved(mode === 'edit');
    } catch {
      toasts.stage.error();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? `Edit Stage — ${initial?.name || ''}` : `New Stage${phaseName ? ` — ${phaseName}` : ''}`}
      width={520}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save Changes' : 'Create Stage'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
        </>
      }
    >
      <div className="mb-4">
        <label className="form-label fw-semibold">Stage Name <span className="text-danger">*</span></label>
        <input
          className={`form-control ${errors.name ? 'is-invalid' : ''}`}
          placeholder="e.g. Testing Preparation"
          value={form.name}
          onChange={(e) => { update('name', e.target.value); setErrors((p) => ({ ...p, name: '' })); }}
        />
        {errors.name && <div className="invalid-feedback">{errors.name}</div>}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-8">
          <label className="form-label fw-semibold">Assign Agent <span className="text-danger">*</span></label>
          <select
            className={`form-select ${errors.agent_id ? 'is-invalid' : ''}`}
            value={form.agent_id}
            onChange={(e) => { update('agent_id', e.target.value); setErrors((p) => ({ ...p, agent_id: '' })); }}
          >
            <option value="">Select Agent</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.first_name} {a.last_name}
              </option>
            ))}
          </select>
          {errors.agent_id && <div className="invalid-feedback">{errors.agent_id}</div>}
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold">Duration (Days)</label>
          <input
            type="number"
            min="0"
            className="form-control"
            placeholder="Days"
            value={form.days}
            onChange={(e) => update('days', e.target.value)}
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Stage Description</label>
        <textarea
          className="form-control"
          rows={3}
          placeholder="What is this stage for — internal, for agents"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      <div className="rounded-3 p-4" style={{ background: '#f5f6fa' }}>
          <div className="form-check form-switch mb-1">
            <input
              className="form-check-input"
              type="checkbox"
              id="hasOptions"
              checked={form.hasOptions}
              onChange={(e) => update('hasOptions', e.target.checked)}
            />
            <label className="form-check-label fw-semibold" htmlFor="hasOptions">This Stage has option</label>
          </div>
          <div className="text-muted fs-8 mb-4">Use options when the same step comes in variants — each option gets its own steps and resources on the stage's detail page</div>

          {form.hasOptions && (
            <>
              <div className="d-flex flex-column gap-3 mb-3">
                {form.options.map((opt, i) => (
                  <div className="d-flex align-items-center gap-2" key={i}>
                    <input
                      className={`form-control bg-white ${errors.options && !opt.name.trim() ? 'is-invalid' : ''}`}
                      placeholder={`Option ${i + 1}`}
                      value={opt.name}
                      onChange={(e) => { updateOption(i, e.target.value); setErrors((p) => ({ ...p, options: '' })); }}
                    />
                    <span className="text-muted" role="button" onClick={() => removeOption(i)} style={{ cursor: 'pointer' }}>
                      <Icon name="cross" className="fs-3" />
                    </span>
                  </div>
                ))}
              </div>
              {errors.options && <div className="text-danger fs-8 mb-2">{errors.options}</div>}

              <span className="text-primary fw-semibold" role="button" onClick={addOption} style={{ cursor: 'pointer' }}>
                <Icon name="plus" className="fs-6 me-1" />Add Option
              </span>
            </>
          )}
        </div>
    </Modal>
  );
}
