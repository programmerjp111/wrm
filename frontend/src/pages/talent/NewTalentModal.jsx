import { useState } from 'react';
import Modal from '../../components/modals/Modal';
import {
  newTalentDivisions, newTalentAgents, newTalentWorkflows, optionalStages,
} from '../../mock/talent';

const initialForm = {
  fullName: '', email: '', dob: '', type: 'Model',
  division: newTalentDivisions[0], location: 'In town', agent: newTalentAgents[0],
  workflow: newTalentWorkflows[0],
};

export default function NewTalentModal({ open, onClose }) {
  const [form, setForm] = useState(initialForm);
  const [stages, setStages] = useState(optionalStages);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function toggleStage(label) {
    setStages((s) => s.map((st) => (st.label === label ? { ...st, on: !st.on } : st)));
  }

  function handleCreate() {
    setForm(initialForm);
    setStages(optionalStages);
    onClose();
  }

  const onCount = stages.filter((s) => s.on).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Talent Profile"
      footer={
        <>
          <div className="fs-7 text-muted me-auto">{onCount} optional stage{onCount === 1 ? '' : 's'} on</div>
          <button type="button" className="btn btn-light" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleCreate}>
            Create profile and send invite
          </button>
        </>
      }
    >
      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Full name</label>
          <input
            className="form-control"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Email</label>
          <input
            type="email"
            className="form-control"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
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
            <option>Model</option>
            <option>Talent</option>
            <option>Both</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Division</label>
          <select className="form-select" value={form.division} onChange={(e) => update('division', e.target.value)}>
            {newTalentDivisions.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Location</label>
          <select className="form-select" value={form.location} onChange={(e) => update('location', e.target.value)}>
            <option>In town</option>
            <option>Out of town</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Assigned agent</label>
          <select className="form-select" value={form.agent} onChange={(e) => update('agent', e.target.value)}>
            {newTalentAgents.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold">Workflow</label>
          <select className="form-select" value={form.workflow} onChange={(e) => update('workflow', e.target.value)}>
            {newTalentWorkflows.map((w) => <option key={w}>{w}</option>)}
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
