import { useState } from 'react';
import Modal from '../../../components/modals/Modal';
import toast from 'react-hot-toast';

export default function DropboxEditorModal({ open, fileName, onClose, onSave }) {
  const [selectedRole, setSelectedRole] = useState('talent');
  const [fields, setFields] = useState([
    { id: 'f1', type: 'signature', label: 'Talent Signature', role: 'talent', x: 28, y: 72 },
    { id: 'f2', type: 'date', label: 'Date Signed', role: 'talent', x: 68, y: 72 },
  ]);
  const [activeFieldId, setActiveFieldId] = useState(null);

  const FIELD_TYPES = [
    { type: 'signature', label: 'Signature', icon: '✍️', defaultRole: 'talent' },
    { type: 'date', label: 'Date Signed', icon: '📅', defaultRole: 'talent' },
    { type: 'name', label: 'Full Name', icon: '👤', defaultRole: 'talent' },
    { type: 'text', label: 'Text Input', icon: '📝', defaultRole: 'talent' },
    { type: 'checkbox', label: 'Checkbox', icon: '☑️', defaultRole: 'talent' },
    { type: 'guardian_sig', label: 'Guardian Signature', icon: '🖋️', defaultRole: 'guardian' },
  ];

  function handleAddField(typeObj) {
    const newField = {
      id: `f-${Date.now()}`,
      type: typeObj.type,
      label: typeObj.type === 'guardian_sig' ? 'Guardian Signature' : `${typeObj.label} (${selectedRole === 'talent' ? 'Talent' : 'Guardian'})`,
      role: typeObj.type === 'guardian_sig' ? 'guardian' : selectedRole,
      x: 35 + (fields.length * 4) % 30,
      y: 40 + (fields.length * 8) % 35,
    };
    setFields((prev) => [...prev, newField]);
    setActiveFieldId(newField.id);
    toast.success(`Added ${newField.label} field to document.`);
  }

  function handleRemoveField(id, e) {
    e.stopPropagation();
    setFields((prev) => prev.filter((f) => f.id !== id));
    if (activeFieldId === id) setActiveFieldId(null);
  }

  function handleSave() {
    if (fields.length === 0) {
      toast.error('Please place at least one signature or input field on the document.');
      return;
    }
    onSave({
      fileName,
      fieldsCount: fields.length,
      fieldsSummary: fields.map((f) => f.label).join(', '),
      fields,
    });
    toast.success(`Dropbox template saved with ${fields.length} field(s) configured!`);
    onClose();
  }

  const modalTitle = (
    <div className="d-flex align-items-center justify-content-between w-100 pe-4">
      <div className="d-flex align-items-center gap-3">
        <div
          className="d-flex align-items-center justify-content-center rounded-2"
          style={{ width: '38px', height: '38px', backgroundColor: '#0061fe', color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }}
        >
          db
        </div>
        <div>
          <div className="d-flex align-items-center gap-2">
            <h4 className="fw-bold text-dark m-0 fs-4" style={{ fontSize: '17px', color: '#111827' }}>
              Dropbox Sign Template Editor
            </h4>
            <span
              className="badge rounded-pill fs-9"
              style={{ backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 600, padding: '3px 8px' }}
            >
              ● Connected
            </span>
          </div>
          <div className="fw-normal mt-1 text-muted" style={{ fontSize: '12px' }}>
            Document: <span className="fw-semibold text-dark">{fileName || 'Selected_Document.pdf'}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={980}
      zIndex={12500}
      backdropZIndex={12400}
      bodyClassName="p-0"
      footer={
        <div className="d-flex align-items-center justify-content-between w-100 px-3">
          <div className="d-flex align-items-center gap-2 fs-8 text-muted">
            <span className="fw-semibold text-dark">{fields.length} field(s) placed:</span>
            <span>{fields.map((f) => f.label).join(' · ') || 'None'}</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light px-4 py-2"
              onClick={onClose}
              style={{ borderRadius: '6px', fontWeight: 500, fontSize: '14px' }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary px-5 py-2 d-flex align-items-center gap-2"
              onClick={handleSave}
              style={{
                backgroundColor: '#0061fe',
                borderColor: '#0061fe',
                borderRadius: '6px',
                fontWeight: 600,
                color: '#ffffff',
                fontSize: '14px',
              }}
            >
              <span>✓ Save Template & Fields</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="d-flex" style={{ height: '580px', maxHeight: 'calc(80vh - 100px)' }}>
        {/* LEFT TOOLBAR: Field Selector */}
        <div
          className="p-4 border-end"
          style={{
            width: '280px',
            flexShrink: 0,
            backgroundColor: '#fafafa',
            borderColor: '#e5e7eb',
            overflowY: 'auto',
          }}
        >
          <div className="mb-4">
            <label className="form-label text-uppercase fw-bold text-muted fs-9 mb-2" style={{ letterSpacing: '0.5px' }}>
              Signer Role
            </label>
            <select
              className="form-select fs-8 py-2 px-3"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
            >
              <option value="talent">Talent (Primary Signer)</option>
              <option value="guardian">Guardian (Co-Signer)</option>
              <option value="agent">Agency Representative</option>
            </select>
          </div>

          <div className="mb-3">
            <div className="text-uppercase fw-bold text-muted fs-9 mb-2" style={{ letterSpacing: '0.5px' }}>
              Click to Place Dropbox Fields
            </div>
            <div className="d-flex flex-column gap-2">
              {FIELD_TYPES.map((ft) => (
                <button
                  key={ft.type}
                  type="button"
                  onClick={() => handleAddField(ft)}
                  className="btn btn-white border text-start p-2.5 d-flex align-items-center justify-content-between shadow-xs hover-elevation"
                  style={{
                    borderRadius: '6px',
                    borderColor: '#e2e8f0',
                    backgroundColor: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}
                >
                  <span className="d-flex align-items-center gap-2">
                    <span style={{ fontSize: '16px' }}>{ft.icon}</span>
                    <span className="text-dark">{ft.label}</span>
                  </span>
                  <span className="text-primary fw-bold fs-7">+</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-2 mt-4" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
            <div className="fw-semibold text-primary fs-8 mb-1" style={{ fontSize: '12px' }}>
              💡 How Dropbox Sign works:
            </div>
            <div className="text-muted fs-9" style={{ fontSize: '11px', lineHeight: '1.4' }}>
              Place signature and date fields on the preview canvas. When talent reaches this step, Dropbox Sign embeds these exact fields automatically.
            </div>
          </div>
        </div>

        {/* RIGHT CANVAS: Interactive Document Preview */}
        <div
          className="flex-grow-1 p-4 d-flex flex-column align-items-center overflow-auto"
          style={{ backgroundColor: '#f1f5f9' }}
        >
          <div className="text-muted fs-9 mb-2 text-center" style={{ fontSize: '12px', color: '#64748b' }}>
            Page 1 of 1 · Click any field to inspect or reposition
          </div>

          {/* DOCUMENT PAGE MOCKUP */}
          <div
            className="bg-white shadow-sm rounded-2 position-relative border overflow-hidden"
            style={{
              width: '540px',
              minHeight: '680px',
              borderColor: '#cbd5e1',
              padding: '40px',
              fontFamily: 'serif',
            }}
          >
            {/* Fake Document Content */}
            <div className="text-center border-bottom pb-4 mb-4" style={{ fontFamily: 'sans-serif' }}>
              <div className="fw-bold text-uppercase fs-6 text-dark" style={{ letterSpacing: '1px' }}>
                WILHELMINA MODEL & TALENT AGREEMENT
              </div>
              <div className="text-muted fs-9 mt-1">CONFIDENTIAL & PROPRIETARY NON-DISCLOSURE DOCUMENT</div>
            </div>

            <div className="text-secondary fs-8 mb-4" style={{ lineHeight: '1.7', fontFamily: 'sans-serif', fontSize: '12px' }}>
              <p>
                This Non-Disclosure & Representation Agreement (&quot;Agreement&quot;) is entered into by and between Wilhelmina Models and the undersigned Talent (&quot;Signer&quot;).
              </p>
              <p>
                1. <strong>Confidentiality:</strong> The Talent agrees to keep all castings, booking rates, and agency materials strictly confidential.
              </p>
              <p>
                2. <strong>E-Sign Authorization:</strong> By signing below via Dropbox Sign, both parties acknowledge and accept the digital signature as legally binding.
              </p>
            </div>

            <div className="border-top pt-4 mt-8" style={{ fontFamily: 'sans-serif' }}>
              <div className="fw-bold text-dark fs-8 mb-2">SIGNATURE & EXECUTION SECTION</div>
              <div className="text-muted fs-9" style={{ fontSize: '11px' }}>
                Fields placed on this canvas will be rendered dynamically for the talent upon opening the step.
              </div>
            </div>

            {/* PLACED DROPBOX FIELDS */}
            {fields.map((f) => {
              const isActive = f.id === activeFieldId;
              const isGuardian = f.role === 'guardian';
              return (
                <div
                  key={f.id}
                  onClick={() => setActiveFieldId(f.id)}
                  className="position-absolute rounded-2 p-2 d-flex align-items-center justify-content-between cursor-pointer border shadow-sm"
                  style={{
                    left: `${f.x}%`,
                    top: `${f.y}%`,
                    width: '180px',
                    height: '46px',
                    backgroundColor: isGuardian ? '#fef3c7' : '#dbeafe',
                    borderColor: isActive ? '#0061fe' : isGuardian ? '#f59e0b' : '#3b82f6',
                    borderWidth: isActive ? '2px' : '1.5px',
                    borderStyle: 'dashed',
                    cursor: 'pointer',
                    zIndex: isActive ? 10 : 2,
                    boxShadow: isActive ? '0 4px 12px rgba(0,97,254,0.2)' : 'none',
                  }}
                >
                  <div className="d-flex align-items-center gap-1.5 min-w-0">
                    <span style={{ fontSize: '14px' }}>{f.type === 'signature' || f.type === 'guardian_sig' ? '✍️' : '📅'}</span>
                    <div>
                      <div className="fw-bold text-dark fs-9 text-truncate" style={{ fontSize: '11px', lineHeight: '1.2' }}>
                        {f.label}
                      </div>
                      <div className="fs-9 text-muted" style={{ fontSize: '9px' }}>
                        [{f.role === 'guardian' ? 'Dropbox: Guardian' : 'Dropbox: Talent'}]
                      </div>
                    </div>
                  </div>
                  <span
                    onClick={(e) => handleRemoveField(f.id, e)}
                    className="text-danger fw-bold fs-8 px-1"
                    title="Remove field"
                    style={{ cursor: 'pointer' }}
                  >
                    ✕
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
