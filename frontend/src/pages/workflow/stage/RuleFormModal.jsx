import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';

const blankForm = {
  when: 'This stage completes',
  matchProperty: 'Any talent',
  matchOperator: 'equals',
  matchValue: '',
  thenAction: 'Open another stage in parallel — this one stays open',
  targetStage: 'Phase 1 — NDA',
  keepStageOpen: false,
  notifyAgent: false,
};

function formFromRule(rule) {
  if (!rule) return blankForm;
  return {
    when: rule.when || 'This stage completes',
    matchProperty: rule.matchProperty || 'Any talent',
    matchOperator: rule.matchOperator || 'equals',
    matchValue: rule.matchValue || '',
    thenAction: rule.thenAction || 'Open another stage in parallel — this one stays open',
    targetStage: rule.targetStage || 'Phase 1 — NDA',
    keepStageOpen: rule.keepStageOpen ?? false,
    notifyAgent: rule.notifyAgent ?? false,
    trigger: rule.trigger || 'complete',
    label: rule.label || '',
  };
}

export default function RuleFormModal({
  open, mode = 'add', initial, stageName = 'NDA', phases = [], onClose, onSubmit,
}) {
  const [form, setForm] = useState(blankForm);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(mode === 'edit' && initial ? formFromRule(initial) : blankForm);
    }
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Flatten phases & stages for target stage dropdown options
  const allStages = (phases || []).flatMap((p) =>
    (p.stages || []).map((s) => ({
      id: s.id,
      name: s.name,
      phaseName: p.name,
    }))
  );

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const triggerKey = form.when.includes('completes') ? 'complete' : form.when.includes('opens') ? 'open' : 'start';
      const labelText = form.label || `${form.when} -> ${form.thenAction} (${form.targetStage})`;

      await onSubmit({
        trigger: form.trigger || triggerKey,
        label: labelText,
        when: form.when,
        matchProperty: form.matchProperty,
        matchOperator: form.matchOperator,
        matchValue: form.matchValue,
        thenAction: form.thenAction,
        targetStage: form.targetStage,
        keepStageOpen: form.keepStageOpen,
        notifyAgent: form.notifyAgent,
      });
      toasts.rule.saved(mode === 'edit');
    } catch {
      toasts.rule.error();
    } finally {
      setSubmitting(false);
    }
  }

  const modalTitle = (
    <div>
      <div className="fs-3 fw-bold text-dark mb-1">
        {mode === 'edit' ? `Edit stage rule — ${stageName}` : `Add stage rule — ${stageName}`}
      </div>
      <div className="text-muted fs-8 fw-normal">
        Only needed for exceptions. Opening the next stage already happens on its own when every required step is complete.
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={680}
      drawer={true}
      disableClose={submitting}
      footer={
        <div className="d-flex align-items-center justify-content-end gap-2 w-100">
          <button type="button" className="btn btn-light px-5" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary px-5" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save rule' : 'Add rule'}
          </button>
        </div>
      }
    >
      {/* Field 1: When */}
      <div className="mb-4">
        <label className="form-label fw-semibold text-dark fs-8">When</label>
        <select
          className="form-select"
          value={form.when}
          onChange={(e) => update('when', e.target.value)}
        >
          <option value="This stage completes">This stage completes</option>
          <option value="A specific step completes">A specific step completes</option>
          <option value="This stage opens">This stage opens</option>
          <option value="Talent matches filter">Talent matches filter</option>
        </select>
      </div>

      {/* Field 2: And the talent matches (optional) */}
      <div className="mb-4">
        <label className="form-label fw-semibold text-dark fs-8">
          And the talent matches (optional)
        </label>
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <select
              className="form-select"
              value={form.matchProperty}
              onChange={(e) => update('matchProperty', e.target.value)}
            >
              <option value="Any talent">Any talent</option>
              <option value="Gender">Gender</option>
              <option value="Division">Division</option>
              <option value="Age">Age</option>
              <option value="Status">Status</option>
            </select>
          </div>

          <div className="col-md-3">
            <select
              className="form-select"
              value={form.matchOperator}
              onChange={(e) => update('matchOperator', e.target.value)}
            >
              <option value="equals">equals</option>
              <option value="contains">contains</option>
              <option value="is not">is not</option>
              <option value="is filled">is filled</option>
            </select>
          </div>

          <div className="col-md-5 position-relative">
            <input
              className="form-control pe-4"
              placeholder="value"
              value={form.matchValue}
              onChange={(e) => update('matchValue', e.target.value)}
            />
            {form.matchValue && (
              <span
                className="position-absolute end-0 top-50 translate-middle-y me-3 text-muted"
                style={{ cursor: 'pointer' }}
                onClick={() => update('matchValue', '')}
              >
                ✕
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Field 3: Then */}
      <div className="mb-4">
        <label className="form-label fw-semibold text-dark fs-8">Then</label>
        <select
          className="form-select"
          value={form.thenAction}
          onChange={(e) => update('thenAction', e.target.value)}
        >
          <option value="Open another stage in parallel — this one stays open">
            Open another stage in parallel — this one stays open
          </option>
          <option value="Move talent to next stage">Move talent to next stage</option>
          <option value="Skip this stage">Skip this stage</option>
          <option value="Send email notification">Send email notification</option>
        </select>
      </div>

      {/* Field 4: Target stage */}
      <div className="mb-4">
        <label className="form-label fw-semibold text-dark fs-8">Target stage</label>
        <select
          className="form-select"
          value={form.targetStage}
          onChange={(e) => update('targetStage', e.target.value)}
        >
          {allStages.length > 0 ? (
            allStages.map((st) => (
              <option key={st.id || st.name} value={`${st.phaseName} — ${st.name}`}>
                {st.phaseName} — {st.name}
              </option>
            ))
          ) : (
            <>
              <option value="Phase 1 — NDA">Phase 1 — NDA</option>
              <option value="Phase 1 — Contract">Phase 1 — Contract</option>
              <option value="Phase 2 — Development Workshop">Phase 2 — Development Workshop</option>
            </>
          )}
        </select>
      </div>

      {/* Checkboxes */}
      <div className="mb-4">
        <div className="form-check mb-2">
          <input
            className="form-check-input"
            type="checkbox"
            id="keepStageOpen"
            checked={form.keepStageOpen}
            onChange={(e) => update('keepStageOpen', e.target.checked)}
          />
          <label className="form-check-label text-dark fs-8" htmlFor="keepStageOpen">
            Keep this stage open as well
          </label>
        </div>

        <div className="form-check m-0">
          <input
            className="form-check-input"
            type="checkbox"
            id="notifyAgent"
            checked={form.notifyAgent}
            onChange={(e) => update('notifyAgent', e.target.checked)}
          />
          <label className="form-check-label text-dark fs-8" htmlFor="notifyAgent">
            Notify the assigned agent when this rule fires
          </label>
        </div>
      </div>

      {/* READS AS box */}
      <div className="rounded-3 p-4 border mb-2" style={{ background: '#f8f9fa', borderColor: '#e9ecef' }}>
        <div className="fs-9 fw-bold text-uppercase text-muted mb-1" style={{ letterSpacing: '0.5px' }}>
          READS AS
        </div>
        <div className="fs-8 text-dark" style={{ lineHeight: '1.5' }}>
          When <strong>{form.when.toLowerCase()}</strong> and the talent matches{' '}
          <strong>{form.matchProperty ? form.matchProperty.toLowerCase() : 'any talent'}</strong>,{' '}
          <strong>{form.thenAction.toLowerCase()}</strong>
          {form.keepStageOpen ? ' — and this stage stays open' : ''}. This is how Development keeps Testing running alongside it.
        </div>
      </div>
    </Modal>
  );
}
