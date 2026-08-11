import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import Icon from '../../components/common/Icon';
import { agents } from '../../mock/agents';

const blankForm = {
  name: '', agent: '', days: '', description: '',
  hasOptions: false, options: ['', ''],
};

function formFromStage(stage) {
  if (!stage) return blankForm;
  return {
    name: stage.name || '',
    agent: stage.owner || '',
    days: stage.days ?? '',
    description: stage.meta || '',
    hasOptions: false,
    options: ['', ''],
  };
}

export default function StageFormModal({
  open, mode = 'add', initial, phaseName, onClose, onSubmit,
}) {
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(mode === 'edit' ? formFromStage(initial) : blankForm);
      setError('');
    }
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function updateOption(index, value) {
    setForm((f) => ({ ...f, options: f.options.map((o, i) => (i === index ? value : o)) }));
  }

  function addOption() {
    setForm((f) => ({ ...f, options: [...f.options, ''] }));
  }

  function removeOption(index) {
    setForm((f) => ({ ...f, options: f.options.filter((_, i) => i !== index) }));
  }

  function handleSubmit() {
    if (!form.name.trim() || !form.agent) {
      setError('Stage name and assigned agent are required.');
      return;
    }
    if (form.hasOptions && !form.options.some((o) => o.trim())) {
      setError('Add at least one option, or turn "This Stage has option" off.');
      return;
    }
    onSubmit({
      name: form.name.trim(),
      agent: form.agent,
      days: form.days ? Number(form.days) : null,
      description: form.description.trim(),
      options: form.hasOptions ? form.options.map((o) => o.trim()).filter(Boolean) : [],
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? `Edit Stage - ${initial?.name || ''}` : `New Stage${phaseName ? ` - ${phaseName}` : ''}`}
      width={640}
      footer={
        <>
          <button type="button" className="btn btn-primary px-6" onClick={handleSubmit}>
            {mode === 'edit' ? 'Save Changes' : 'Create Stage'}
          </button>
          <button type="button" className="btn btn-light" onClick={onClose}>Cancel</button>
        </>
      }
    >
      {error && <div className="alert alert-danger py-3 mb-5">{error}</div>}

      <div className="row g-4 mb-4">
        <div className="col-md-5">
          <label className="form-label fw-semibold">Stage Name <span className="text-danger">*</span></label>
          <input
            className="form-control"
            placeholder="e.g. Testing Preparation"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold">Assign Agent <span className="text-danger">*</span></label>
          <select className="form-select" value={form.agent} onChange={(e) => update('agent', e.target.value)}>
            <option value="">Select Agent</option>
            {agents.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
          </select>
        </div>
        <div className="col-md-3">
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
        <input
          className="form-control"
          placeholder="What is stage for - internal, for agents"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      {mode !== 'edit' && (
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
                      className="form-control bg-white"
                      placeholder={`Option ${i + 1}`}
                      value={opt}
                      onChange={(e) => updateOption(i, e.target.value)}
                    />
                    <span
                      className="text-muted"
                      role="button"
                      onClick={() => removeOption(i)}
                      style={{ cursor: 'pointer' }}
                    >
                      <Icon name="cross" className="fs-3" />
                    </span>
                  </div>
                ))}
              </div>

              <span className="text-primary fw-semibold" role="button" onClick={addOption} style={{ cursor: 'pointer' }}>
                <Icon name="plus" className="fs-6 me-1" />Add Option
              </span>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
