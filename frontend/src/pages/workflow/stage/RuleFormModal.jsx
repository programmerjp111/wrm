import { useEffect, useState } from 'react';
import { toasts } from '../../../utils/toasts';
import Modal from '../../../components/modals/Modal';

const blankForm = {
  when: 'This stage completes',
  matchProperty: 'Any talent',
  matchOperator: 'equals',
  matchValue: '',
  thenAction: 'Open another stage in parallel — this one stays open',
  targetStage: '',
  keepStageOpen: true,
  notifyAgent: false,
};

function formFromRule(rule, allStages = []) {
  if (!rule) return blankForm;
  let target = rule.targetStage || '';
  if (target && allStages.length > 0) {
    const match = allStages.find(
      (s) => String(s.id) === String(target) || `${s.phaseName} — ${s.name}` === target || s.name === target
    );
    if (match) target = match.id;
  }
  return {
    when: rule.when || 'This stage completes',
    matchProperty: rule.matchProperty || 'Any talent',
    matchOperator: rule.matchOperator || 'equals',
    matchValue: rule.matchValue || '',
    thenAction: rule.thenAction || 'Open another stage in parallel — this one stays open',
    targetStage: target || (allStages[0]?.id ?? ''),
    keepStageOpen: rule.keepStageOpen ?? true,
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

  // Flatten phases & stages for target stage dropdown options
  const allStages = (phases || []).flatMap((p) =>
    (p.stages || []).map((s) => ({
      id: s.id,
      name: s.name,
      phaseName: p.name,
    }))
  );

  useEffect(() => {
    if (open) {
      const initialForm = mode === 'edit' && initial ? formFromRule(initial, allStages) : {
        ...blankForm,
        targetStage: allStages[0]?.id ?? '',
      };
      setForm(initialForm);
    }
  }, [open, initial, mode]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const triggerKey = form.when.includes('completes') ? 'complete' : form.when.includes('opens') ? 'open' : 'start';
      const targetStageObj = allStages.find((s) => String(s.id) === String(form.targetStage));
      const targetStageName = targetStageObj ? `${targetStageObj.phaseName} — ${targetStageObj.name}` : form.targetStage;
      const labelText = form.label || `${form.when} -> ${form.thenAction} (${targetStageName})`;

      await onSubmit({
        trigger: form.trigger || triggerKey,
        label: labelText,
        when: form.when,
        matchProperty: form.matchProperty,
        matchOperator: form.matchOperator,
        matchValue: form.matchValue,
        thenAction: form.thenAction,
        targetStage: form.targetStage, // STORES STAGE ID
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
    <div className="pe-4">
      <h3 className="fw-bold text-dark mb-1" style={{ fontSize: '18px', color: '#111827', lineHeight: '1.3' }}>
        {mode === 'edit' ? `Edit stage rule — ${stageName}` : `Add stage rule — ${stageName}`}
      </h3>
      <p className="text-muted fw-normal mb-0" style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.4' }}>
        Only needed for exceptions. Opening the next stage already happens on its own when every required step is complete.
      </p>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={640}
      drawer={true}
      disableClose={submitting}
      footer={
        <div className="d-flex align-items-center justify-content-end gap-2.5 w-100">
          <button
            type="button"
            className="btn btn-light"
            onClick={onClose}
            disabled={submitting}
            style={{
              backgroundColor: '#ffffff',
              borderColor: '#d1d5db',
              borderRadius: '8px',
              color: '#374151',
              fontSize: '14px',
              fontWeight: 500,
              height: '38px',
              padding: '0 20px',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              backgroundColor: '#0061fe',
              borderColor: '#0061fe',
              borderRadius: '8px',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 600,
              height: '38px',
              padding: '0 20px',
            }}
          >
            {submitting ? 'Processing…' : mode === 'edit' ? 'Save rule' : 'Add rule'}
          </button>
        </div>
      }
    >
      <div className="d-flex flex-column gap-4 py-1">
        {/* Field 1: When */}
        <div>
          <label className="form-label text-dark mb-1.5" style={{ fontSize: '13.5px', color: '#374151', fontWeight: 500 }}>
            When
          </label>
          <select
            className="form-select px-3.5 bg-white"
            value={form.when}
            onChange={(e) => update('when', e.target.value)}
            style={{ borderColor: '#e5e7eb', borderRadius: '8px', fontSize: '13.5px', color: '#1f2937' }}
          >
            <option value="This stage completes">This stage completes</option>
            <option value="A specific step completes">A specific step completes</option>
            <option value="An agent mark is set">An agent mark is set</option>
            <option value="The stage has been open X days">The stage has been open X days</option>
            <option value="This stage opens">This stage opens</option>
            <option value="Talent matches filter">Talent matches filter</option>
          </select>
        </div>

        {/* Field 2: And the talent matches (optional) */}
        <div>
          <label className="form-label text-dark mb-1.5" style={{ fontSize: '13.5px', color: '#374151', fontWeight: 500 }}>
            And the talent matches (optional)
          </label>
          <div
            className="d-flex align-items-center gap-2 p-2 border rounded-3 bg-white"
            style={{ borderColor: '#e5e7eb', borderRadius: '8px' }}
          >
            <select
              className="form-select px-2.5 bg-white"
              value={form.matchProperty}
              onChange={(e) => update('matchProperty', e.target.value)}
              style={{ borderColor: '#e5e7eb', borderRadius: '6px', width: '130px', flexShrink: 0, color: '#1f2937' }}
            >
              <option value="Any talent">Any talent</option>
              <option value="Type">Type</option>
              <option value="Division">Division</option>
              <option value="Location">Location</option>
              <option value="Age">Age</option>
              <option value="Assigned option">Assigned option</option>
              <option value="Gender">Gender</option>
              <option value="Status">Status</option>
            </select>

            <select
              className="form-select px-2.5 bg-white"
              value={form.matchOperator}
              onChange={(e) => update('matchOperator', e.target.value)}
              style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', width: '125px', flexShrink: 0, color: '#1f2937' }}
            >
              <option value="equals">equals</option>
              <option value="is one of">is one of</option>
              <option value="is greater than">is greater than</option>
              <option value="contains">contains</option>
              <option value="is not">is not</option>
              <option value="is filled">is filled</option>
            </select>

            <input
              type="text"
              className="form-control px-3"
              placeholder="value"
              value={form.matchValue}
              onChange={(e) => update('matchValue', e.target.value)}
              style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px', flex: 1, color: '#1f2937' }}
            />

            {form.matchValue && (
              <span
                className="text-muted cursor-pointer px-1 flex-shrink-0"
                style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '14px' }}
                onClick={() => update('matchValue', '')}
                title="Clear value"
              >
                ✕
              </span>
            )}
          </div>
        </div>

        {/* Field 3: Then */}
        <div>
          <label className="form-label text-dark mb-1.5" style={{ fontSize: '13.5px', color: '#374151', fontWeight: 500 }}>
            Then
          </label>
          <select
            className="form-select px-3.5 bg-white"
            value={form.thenAction}
            onChange={(e) => update('thenAction', e.target.value)}
            style={{ borderColor: '#e5e7eb', borderRadius: '8px', fontSize: '13.5px', height: '40px', color: '#1f2937' }}
          >
            <option value="Open another stage in parallel — this one stays open">
              Open another stage in parallel — this one stays open
            </option>
            <option value="Open a stage other than the next one">
              Open a stage other than the next one
            </option>
            <option value="Accept a second way of opening this stage">
              Accept a second way of opening this stage
            </option>
            <option value="Skip this stage for this talent">
              Skip this stage for this talent
            </option>
            <option value="Hold the talent here until an agent acts">
              Hold the talent here until an agent acts
            </option>
            <option value="Move the talent to the next phase">
              Move the talent to the next phase
            </option>
            <option value="Move talent to next stage">Move talent to next stage</option>
            <option value="Skip this stage">Skip this stage</option>
            <option value="Send email notification">Send email notification</option>
          </select>
        </div>

        {/* Field 4: Target stage */}
        <div>
          <label className="form-label text-dark mb-1.5" style={{ fontSize: '13.5px', color: '#374151', fontWeight: 500 }}>
            Target stage
          </label>
          <select
            className="form-select px-3.5 bg-white"
            value={form.targetStage}
            onChange={(e) => update('targetStage', e.target.value)}
            style={{ borderColor: '#e5e7eb', borderRadius: '8px', fontSize: '13.5px', height: '40px', color: '#1f2937' }}
          >
            {allStages.length > 0 ? (
              allStages.map((st) => (
                <option key={st.id || st.name} value={st.id}>
                  {st.phaseName} — {st.name}
                </option>
              ))
            ) : (
              <>
                <option value="1">Phase 1 — NDA</option>
                <option value="2">Phase 1 — Contract</option>
                <option value="3">Phase 2 — Development Workshop</option>
              </>
            )}
          </select>
        </div>

        {/* Checkboxes */}
        <div className="d-flex flex-column gap-3">
          <div className="d-flex align-items-center">
            <input
              className="form-check-input mt-0"
              type="checkbox"
              id="keepStageOpen"
              checked={form.keepStageOpen}
              onChange={(e) => update('keepStageOpen', e.target.checked)}
              style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '10px', flexShrink: 0 }}
            />
            <label className="form-check-label text-dark cursor-pointer mb-0" htmlFor="keepStageOpen" style={{ fontSize: '13.5px', color: '#1f2937' }}>
              Keep this stage open as well
            </label>
          </div>

          <div className="d-flex align-items-center">
            <input
              className="form-check-input mt-0"
              type="checkbox"
              id="notifyAgent"
              checked={form.notifyAgent}
              onChange={(e) => update('notifyAgent', e.target.checked)}
              style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '10px', flexShrink: 0 }}
            />
            <label className="form-check-label text-dark cursor-pointer mb-0" htmlFor="notifyAgent" style={{ fontSize: '13.5px', color: '#1f2937' }}>
              Notify the assigned agent when this rule fires
            </label>
          </div>
        </div>

        {/* READS AS Box */}
        <div
          className="rounded-3 p-4 border"
          style={{ backgroundColor: '#f9fafb', borderColor: '#e5e7eb', borderRadius: '10px' }}
        >
          <div
            className="fw-bold text-uppercase mb-2"
            style={{ fontSize: '11px', color: '#9ca3af', letterSpacing: '0.6px' }}
          >
            READS AS
          </div>
          <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.6' }}>
            When <strong style={{ color: '#111827', fontWeight: 600 }}>{form.when === 'This stage completes' ? 'a specific step completes' : form.when.toLowerCase()}</strong> and the talent matches{' '}
            <strong style={{ color: '#111827', fontWeight: 600 }}>{form.matchProperty ? form.matchProperty.toLowerCase() : 'any talent'}</strong>,{' '}
            <strong style={{ color: '#111827', fontWeight: 600 }}>{form.thenAction.includes('parallel') ? 'open another stage in parallel' : form.thenAction.toLowerCase()}</strong>
            {form.keepStageOpen ? ' — and this stage stays open' : ''}. This is how Development keeps Testing running alongside it.
          </div>
        </div>
      </div>
    </Modal>
  );
}
