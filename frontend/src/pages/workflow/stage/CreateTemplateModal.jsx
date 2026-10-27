import { useState } from 'react';
import Modal from '../../../components/modals/Modal';
import toast from 'react-hot-toast';

export default function CreateTemplateModal({ open, onClose, onCreateTemplate }) {
  const [templateName, setTemplateName] = useState('');
  const [category, setCategory] = useState('NDA & Legal');
  const [provider, setProvider] = useState('Dropbox Sign');
  const [requiresGuardian, setRequiresGuardian] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  function handleFileChange(e) {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!templateName.trim()) {
      toast.error('Template name is required.');
      return;
    }

    const fileName = selectedFile ? selectedFile.name : `${templateName.trim().replace(/\s+/g, '_')}_template.pdf`;
    const newTemplate = {
      id: `tmpl-${Date.now()}`,
      name: templateName.trim(),
      category,
      provider,
      fileName,
      requiresGuardian,
    };

    onCreateTemplate(newTemplate);
    toast.success(`Template "${templateName}" created successfully!`);
    
    // Reset form
    setTemplateName('');
    setSelectedFile(null);
    setRequiresGuardian(false);
    onClose();
  }

  const modalTitle = (
    <div>
      <h4 className="fw-bold text-dark m-0 fs-4" style={{ fontSize: '18px', color: '#111827' }}>
        Create Document Template
      </h4>
      <div className="fw-normal mt-1" style={{ color: '#6b7280', fontSize: '13px' }}>
        Upload a file and configure signature parameters for Dropbox / E-Sign steps.
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={560}
      zIndex={12000}
      backdropZIndex={11900}
      bodyClassName="px-5 my-3"
      footer={
        <div className="d-flex align-items-center justify-content-between w-100">
          <div className="fs-8 text-muted" style={{ fontSize: '12px', color: '#9ca3af' }}>
            Template will be saved for all workflow steps
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light px-4 py-2"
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
            <button
              type="button"
              className="btn btn-primary px-4 py-2"
              onClick={handleSubmit}
              style={{
                backgroundColor: '#0066fe',
                borderColor: '#0066fe',
                borderRadius: '8px',
                fontWeight: 600,
                color: '#ffffff',
                fontSize: '14px',
              }}
            >
              Create & Select Template
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
            Template Name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className="form-control px-3 py-2 fs-8"
            placeholder="e.g. Standard Talent NDA & Representation Agreement 2026"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px' }}
            autoFocus
          />
        </div>

        <div className="row g-3 mb-4">
          <div className="col-6">
            <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
              Document Category
            </label>
            <select
              className="form-select px-3 py-2 fs-8"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' }}
            >
              <option value="NDA & Legal">NDA & Legal</option>
              <option value="Representation Contract">Representation Contract</option>
              <option value="Media Release">Media Release</option>
              <option value="Onboarding Pack">Onboarding Pack</option>
              <option value="Financial / Commission">Financial / Commission</option>
            </select>
          </div>

          <div className="col-6">
            <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
              E-Sign Integration
            </label>
            <select
              className="form-select px-3 py-2 fs-8"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' }}
            >
              <option value="Dropbox Sign">Dropbox Sign (HelloSign)</option>
              <option value="DocuSign">DocuSign</option>
              <option value="Adobe Sign">Adobe Sign</option>
              <option value="Internal App Sign">Internal App Sign</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
            Upload Base Document File (PDF / Word)
          </label>
          <div
            className="p-4 border rounded-3 text-center cursor-pointer"
            style={{
              backgroundColor: '#f8fafc',
              borderColor: '#cbd5e1',
              borderStyle: 'dashed',
              borderWidth: '2px',
              borderRadius: '8px',
            }}
            onClick={() => document.getElementById('templateFileInput')?.click()}
          >
            <div className="fs-3 mb-1">📄</div>
            <div className="fw-semibold text-dark fs-8" style={{ fontSize: '14px' }}>
              {selectedFile ? selectedFile.name : 'Click to select or drag document file here'}
            </div>
            <div className="text-muted fs-9 mt-1" style={{ fontSize: '12px', color: '#64748b' }}>
              {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Supports PDF, DOCX, DOC files up to 25MB'}
            </div>
            <input
              id="templateFileInput"
              type="file"
              accept=".pdf,.doc,.docx"
              className="d-none"
              onChange={handleFileChange}
            />
          </div>
        </div>

        <div className="mb-2">
          <div className="form-check d-flex align-items-center gap-2">
            <input
              className="form-check-input mt-0"
              type="checkbox"
              id="requiresGuardian"
              checked={requiresGuardian}
              onChange={(e) => setRequiresGuardian(e.target.checked)}
              style={{ cursor: 'pointer', width: '18px', height: '18px' }}
            />
            <label className="form-check-label text-dark fs-8 cursor-pointer" htmlFor="requiresGuardian" style={{ fontSize: '14px' }}>
              Require Guardian Co-Signature (for Minor Talent)
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}
