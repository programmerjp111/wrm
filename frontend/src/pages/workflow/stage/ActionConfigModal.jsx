import { useEffect, useState } from 'react';
import Modal from '../../../components/modals/Modal';

export default function ActionConfigModal({ open, action, stepKind, onClose, onSave }) {
  const [actionTitle, setActionTitle] = useState('');

  // View Content config state (viewcontentconfig.png)
  const [whichStep, setWhichStep] = useState('View Content');
  const [whatHappens, setWhatHappens] = useState('Unlock it for the talent');
  const [keepSubmitted, setKeepSubmitted] = useState(true);
  const [showAgentReason, setShowAgentReason] = useState(true);

  // Sign Document config state (signdocumentconfig.png)
  const [fieldName, setFieldName] = useState('Images received');
  const [fieldType, setFieldType] = useState('Date');
  const [visibleToTalent, setVisibleToTalent] = useState(false);
  const [includeInReports, setIncludeInReports] = useState(true);

  useEffect(() => {
    if (open && action) {
      const isObj = typeof action === 'object';
      const titleStr = isObj
        ? (action.title || action.actionTitle || (typeof action.name === 'string' ? action.name : ''))
        : action;
      
      const defaultTitle = stepKind === 'view_content' ? 'Unlock the step below' : 'Open Dropbox Sign in a browser window';
      setActionTitle(titleStr || defaultTitle);

      if (isObj) {
        // View Content fields
        setWhichStep(action.whichStep || 'View Content');
        setWhatHappens(action.whatHappens || 'Unlock it for the talent');
        setKeepSubmitted(action.keepSubmitted ?? true);
        setShowAgentReason(action.showAgentReason ?? true);

        // Sign Document fields
        setFieldName(action.fieldName || (typeof action.name === 'string' ? action.name : 'Images received'));
        setFieldType(action.fieldType || action.type || 'Date');
        setVisibleToTalent(action.visibleToTalent ?? false);
        setIncludeInReports(action.includeInReports ?? true);
      } else {
        setWhichStep('View Content');
        setWhatHappens('Unlock it for the talent');
        setKeepSubmitted(true);
        setShowAgentReason(true);

        setFieldName(action || 'Images received');
        setFieldType('Date');
        setVisibleToTalent(false);
        setIncludeInReports(true);
      }
    }
  }, [open, action, stepKind]);

  const isSignDocument = stepKind === 'sign_document' || (actionTitle && (actionTitle.toLowerCase().includes('dropbox') || actionTitle.toLowerCase().includes('pdf') || actionTitle.toLowerCase().includes('images')));

  function handleSave() {
    if (isSignDocument) {
      onSave({
        name: fieldName.trim() || actionTitle || 'Action Item',
        fieldName: fieldName.trim() || 'Images received',
        fieldType,
        type: fieldType,
        visibleToTalent,
        includeInReports,
      });
    } else {
      onSave({
        name: actionTitle || 'Unlock step action',
        whichStep,
        whatHappens,
        keepSubmitted,
        showAgentReason,
      });
    }
    onClose();
  }

  const modalTitle = (
    <div className="">
      <h4 className="fw-bold text-dark m-0 fs-4" style={{ fontSize: '18px', color: '#111827' }}>
        Configure action
      </h4>
      <div className="fw-normal " style={{ color: '#9ca3af', fontSize: '13px' }}>
        {actionTitle || (isSignDocument ? 'Open Dropbox Sign in a browser window' : 'Unlock the step below')}
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={540}
      zIndex={12000}
      backdropZIndex={11900}
      bodyClassName="px-4 py-3"
      footer={
        <div className="d-flex align-items-center justify-content-between w-100 py-1">
          <div className="fs-8" style={{ color: '#9ca3af', fontSize: '13px' }}>
          </div>
          <div className="d-flex align-items-center gap-2.5">
            <button
              type="button"
              className="btn btn-light px-3.5 py-2"
              onClick={onClose}
              style={{
                borderRadius: '8px',
                fontWeight: 500,
                color: '#374151',
                border: '1px solid #d1d5db',
                backgroundColor: '#ffffff',
                fontSize: '14px',
              }}
            >
              Cancel
            </button>
            &nbsp;&nbsp;
            <button
              type="button"
              className="btn btn-primary px-3.5 py-2"
              onClick={handleSave}
              style={{
                backgroundColor: '#0066fe',
                borderColor: '#0066fe',
                borderRadius: '8px',
                fontWeight: 600,
                color: '#ffffff',
                fontSize: '14px',
              }}
            >
              Save action
            </button>
          </div>
        </div>
      }
    >
      {isSignDocument ? (
        /* Sign Document Action Config Layout (signdocumentconfig.png) */
        <div className="pt-1">
          {/* Field name */}
          <div className="mb-3.5">
            <label className="form-label mb-1.5" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
              Field name
            </label>
            <input
              type="text"
              className="form-control px-3 py-2"
              placeholder="Images received"
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              style={{
                borderColor: '#e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                color: '#1f2937',
                height: '42px',
              }}
            />
          </div>

          {/* Type */}
          <div className="mb-3.5 pt-3">
            <label className="form-label mb-1.5" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
              Type
            </label>
            <input
              type="text"
              className="form-control px-3 py-2"
              placeholder="Date"
              value={fieldType}
              onChange={(e) => setFieldType(e.target.value)}
              style={{
                borderColor: '#e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                color: '#1f2937',
                height: '42px',
              }}
            />
          </div>

          {/* Checkboxes */}
          <div className="d-flex flex-column gap-2.5 mb-2 pt-3">
            <div className="form-check m-0 d-flex align-items-center gap-2">
              <input
                className="form-check-input mt-0"
                type="checkbox"
                id="visibleToTalent"
                checked={visibleToTalent}
                onChange={(e) => setVisibleToTalent(e.target.checked)}
                style={{
                  cursor: 'pointer',
                  width: '18px',
                  height: '18px',
                  backgroundColor: visibleToTalent ? '#0066fe' : '#ffffff',
                  borderColor: visibleToTalent ? '#0066fe' : '#d1d5db',
                  borderRadius: '4px',
                  marginRight: '8px',
                }}
              />
              <label
                className="form-check-label text-dark fs-8 cursor-pointer ms-2"
                htmlFor="visibleToTalent"
                style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
              >
                Visible to the talent
              </label>
            </div>

            <div className="form-check m-0 d-flex align-items-center gap-2 pt-2">
              <input
                className="form-check-input mt-0"
                type="checkbox"
                id="includeInReports"
                checked={includeInReports}
                onChange={(e) => setIncludeInReports(e.target.checked)}
                style={{
                  cursor: 'pointer',
                  width: '18px',
                  height: '18px',
                  backgroundColor: includeInReports ? '#0066fe' : '#ffffff',
                  borderColor: includeInReports ? '#0066fe' : '#d1d5db',
                  borderRadius: '4px',
                  marginRight: '8px',
                }}
              />
              <label
                className="form-check-label text-dark fs-8 cursor-pointer ms-2"
                htmlFor="includeInReports"
                style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
              >
                Include in reports
              </label>
            </div>
          </div>
        </div>
      ) : (
        /* View Content / Step Lock Action Config Layout (viewcontentconfig.png) */
        <div className="pt-1">
          {/* Which step */}
          <div className="mb-3.5">
            <label className="form-label mb-1.5" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
              Which step
            </label>
            <input
              type="text"
              className="form-control px-3 py-2"
              placeholder="View Content"
              value={whichStep}
              onChange={(e) => setWhichStep(e.target.value)}
              style={{
                borderColor: '#e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                color: '#1f2937',
                height: '42px',
              }}
            />
          </div>

          {/* What happens to it */}
          <div className="mb-3.5 pt-4">
            <label className="form-label mb-1.5" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
              What happens to it
            </label>
            <input
              type="text"
              className="form-control px-3 py-2"
              placeholder="Unlock it for the talent"
              value={whatHappens}
              onChange={(e) => setWhatHappens(e.target.value)}
              style={{
                borderColor: '#e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                color: '#1f2937',
                height: '42px',
              }}
            />
          </div>

          {/* Checkboxes */}
          <div className="d-flex flex-column gap-2.5 mb-2 pt-3">
            <div className="form-check m-0 d-flex align-items-center gap-2">
              <input
                className="form-check-input mt-0"
                type="checkbox"
                id="keepSubmitted"
                checked={keepSubmitted}
                onChange={(e) => setKeepSubmitted(e.target.checked)}
                style={{
                  cursor: 'pointer',
                  width: '18px',
                  height: '18px',
                  backgroundColor: keepSubmitted ? '#0066fe' : '#ffffff',
                  borderColor: keepSubmitted ? '#0066fe' : '#d1d5db',
                  borderRadius: '4px',
                  marginRight: '8px',
                }}
              />
              <label
                className="form-check-label text-dark fs-8 cursor-pointer ms-2"
                htmlFor="keepSubmitted"
                style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
              >
                Keep whatever the talent already submitted
              </label>
            </div>

            <div className="form-check m-0 d-flex align-items-center pt-1 gap-2">
              <input
                className="form-check-input mt-0"
                type="checkbox"
                id="showAgentReason"
                checked={showAgentReason}
                onChange={(e) => setShowAgentReason(e.target.checked)}
                style={{
                  cursor: 'pointer',
                  width: '18px',
                  height: '18px',
                  backgroundColor: showAgentReason ? '#0066fe' : '#ffffff',
                  borderColor: showAgentReason ? '#0066fe' : '#d1d5db',
                  borderRadius: '4px',
                  marginRight: '8px',
                }}
              />
              <label
                className="form-check-label text-dark fs-8 cursor-pointer ms-2"
                htmlFor="showAgentReason"
                style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
              >
                Show the agent's reason above the step
              </label>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
