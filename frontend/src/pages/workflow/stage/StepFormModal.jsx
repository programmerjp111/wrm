import { useEffect, useState, useRef } from 'react';
import Modal from '../../../components/modals/Modal';
import { toasts } from '../../../utils/toasts';
import RichTextEditor from '../../../components/common/RichTextEditor';
import ActionConfigModal from './ActionConfigModal';
import DropboxSignEmbeddedEditorModal from './DropboxSignEmbeddedEditorModal';

export const STEP_TYPES = [
  // TALENT SIDE
  {
    key: 'view_content',
    actor: 'talent',
    title: 'View Content',
    badge: 'Talent',
    description: 'A title and HTML content the talent reads in the app.',
    defaultTitle: 'View NDA Content',
    fieldLabel: 'HTML content',
    defaultFieldValue: 'Rich text editor',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent opens it',
        checked: false,
        actions: [],
      },
    ],
  },
  {
    key: 'sign_document',
    actor: 'talent',
    title: 'Sign Document',
    badge: 'Talent',
    description: 'Upload a document, place the fields in Dropbox, and the talent signs there.',
    defaultTitle: 'Sign NDA Document & Submit',
    fieldLabel: 'Document URL / Dropbox Fields',
    defaultFieldValue: 'Dropbox document link',
    defaultOutcomes: [
      {
        id: 'out-sign-1',
        title: 'Sent to the talent',
        checked: true,
        actions: [
          'Open Dropbox Sign in a browser window',
          'Return the talent to this stage afterwards',
        ],
      },
      {
        id: 'out-sign-2',
        title: 'Signed — Dropbox webhook',
        checked: true,
        actions: [
          'Store the signed PDF on the profile and in Signed documents',
          'Notify the assigned agent',
          'Add an approval task to My to-do',
          'Unlock the agent approval step',
        ],
      },
      {
        id: 'out-sign-3',
        title: 'Declined or expired',
        checked: true,
        actions: [
          'Notify the assigned agent',
          'Reopen this step for the talent',
          'Send push notification',
        ],
      },
    ],
  },
  {
    key: 'provide_access',
    actor: 'talent',
    title: 'Provide Access / Details',
    badge: 'Talent',
    description: 'Credentials or details the agency hands over, as named fields.',
    defaultTitle: 'Provide Account Credentials',
    fieldLabel: 'Field Definitions',
    defaultFieldValue: 'Username, Password, API Key',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent submits details',
        checked: true,
        actions: ['Record credentials', 'Notify agent'],
      },
    ],
  },
  {
    key: 'talent_confirmation',
    actor: 'talent',
    title: 'Talent Confirmation',
    badge: 'Talent',
    description: 'The talent confirms they did something outside the app.',
    defaultTitle: 'Confirm Profile Setup',
    fieldLabel: 'Description',
    defaultFieldValue: 'Confirm your profile is complete',
    secondFieldLabel: 'Button text',
    defaultSecondFieldValue: 'I have completed this',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent checks the box',
        checked: true,
        actions: ['Notify the assigned agent to verify'],
      },
    ],
  },
  {
    key: 'calendly',
    actor: 'talent',
    title: 'Calendly',
    badge: 'Talent',
    description: 'Booking link the talent opens to pick a session.',
    defaultTitle: 'Book Session via Calendly',
    fieldLabel: 'Calendly Link',
    defaultFieldValue: 'https://calendly.com/agency/session',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent books session',
        checked: true,
        actions: ['Record booking', 'Unlock the step below'],
      },
    ],
  },
  {
    key: 'vimeo',
    actor: 'talent',
    title: 'Vimeo',
    badge: 'Talent',
    description: 'Hosted video the talent watches in the app.',
    defaultTitle: 'Watch Intro Video',
    fieldLabel: 'Vimeo Video URL',
    defaultFieldValue: 'https://vimeo.com/123456789',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent finishes video',
        checked: true,
        actions: ['Mark video completed', 'Unlock next step'],
      },
    ],
  },
  {
    key: 'view_resources',
    actor: 'talent',
    title: 'View Resources',
    badge: 'Talent',
    description: 'Files or folders the talent can open and keep.',
    defaultTitle: 'View Included Resources',
    fieldLabel: 'Resource Collection',
    defaultFieldValue: 'Welcome Package PDF, Media Kit Folder',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent opens resources',
        checked: true,
        actions: ['Log access'],
      },
    ],
  },
  {
    key: 'upload_files',
    actor: 'talent',
    title: 'Upload Files',
    badge: 'Talent',
    description: 'A file request with its own counter and review state.',
    defaultTitle: 'Upload Required Files',
    fieldLabel: 'Upload Requirements',
    defaultFieldValue: 'Headshots & Digitals (JPG, PNG max 10MB)',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent uploads files',
        checked: true,
        actions: ['Notify agent', 'Require agent review'],
      },
    ],
  },
  {
    key: 'complete_quiz',
    actor: 'talent',
    title: 'Complete Quiz',
    badge: 'Talent',
    description: 'Questions the talent answers in the app.',
    defaultTitle: 'Complete Quiz',
    fieldLabel: 'Quiz Form ID',
    defaultFieldValue: 'Orientation Quiz #1',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent completes quiz',
        checked: true,
        actions: ['Record quiz score', 'Unlock step below'],
      },
    ],
  },
  // AGENT SIDE
  {
    key: 'assign_agent',
    actor: 'agent',
    title: 'Assign Agent',
    badge: 'Agent',
    description: 'Puts a named agent on this step and, if needed, the details they must supply.',
    defaultTitle: 'Assign Responsible Agent',
    fieldLabel: 'Agent Assignment Details',
    defaultFieldValue: 'Select primary agency representative',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Agent assigned',
        checked: true,
        actions: ['Send assignment alert'],
      },
    ],
  },
  {
    key: 'mark_attendance',
    actor: 'agent',
    title: 'Mark Attendance',
    badge: 'Agent',
    description: 'Agent records whether the talent turned up.',
    defaultTitle: 'Mark Attendance',
    fieldLabel: 'Session / Event Name',
    defaultFieldValue: 'Welcome Seminar Attendance',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Attendance marked',
        checked: true,
        actions: ['Update attendance log', 'Unlock next step'],
      },
    ],
  },
  {
    key: 'agent_approval',
    actor: 'agent',
    title: 'Agent Approval',
    badge: 'Agent',
    description: 'Approve or reject submissions.',
    defaultTitle: 'Agent Review & Approval',
    fieldLabel: 'Approval Criteria',
    defaultFieldValue: 'Verify signed documents and photo quality',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Submission approved',
        checked: true,
        actions: ['Advance to next stage'],
      },
      {
        id: 'out-2',
        title: 'Submission rejected',
        checked: false,
        actions: ['Notify talent for revisions'],
      },
    ],
  },
];

const INITIAL_CONDITIONS = [
  { id: 'cond-1', property: 'Age', operator: 'is greater than', value: '15' },
  { id: 'cond-2', property: 'Location', operator: 'equals', value: 'Out of town' },
  { id: 'cond-3', property: 'Assigned option', operator: 'is one of', value: 'OOT – online' },
];

export default function StepFormModal({
  open,
  mode = 'add',
  initial,
  stageName = 'NDA',
  onClose,
  onSubmit,
}) {
  const [selectedKind, setSelectedKind] = useState('view_content');
  const [title, setTitle] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [secondFieldValue, setSecondFieldValue] = useState('');
  const [outcomes, setOutcomes] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [configActionState, setConfigActionState] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [dropboxEditorOpen, setDropboxEditorOpen] = useState(false);
  const [dropboxTemplateInfo, setDropboxTemplateInfo] = useState(null);
  const [selectedDocFile, setSelectedDocFile] = useState(null);
  const [templates, setTemplates] = useState([
    { id: 'tmpl-1', name: 'Standard NDA Document (Dropbox)', fileName: 'tmpl_db872a910f3c2a91', category: 'NDA & Legal', provider: 'Dropbox Sign' },
    { id: 'tmpl-2', name: 'Representation Contract 2026', fileName: 'tmpl_rep2026_contract', category: 'Representation Contract', provider: 'Dropbox Sign' },
    { id: 'tmpl-3', name: 'Minor Guardian Co-Sign NDA', fileName: 'tmpl_guardian_nda_v2', category: 'NDA & Legal', provider: 'Dropbox Sign' },
  ]);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [dbDocs, setDbDocs] = useState([]);
  const [selectedDbDocId, setSelectedDbDocId] = useState('');
  const [notifyAgentOnSign, setNotifyAgentOnSign] = useState(true);
  const [needsAgentApproval, setNeedsAgentApproval] = useState(true);
  const [showDocToTalentOnceSigned, setShowDocToTalentOnceSigned] = useState(true);
  const docFileInputRef = useRef(null);

  async function fetchDbDocs() {
    try {
      const res = await fetch('http://localhost:5000/api/dropbox-sign/docs');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setDbDocs(data.data);
      }
    } catch (err) {
      console.error('Error fetching db docs:', err);
    }
  }

  function handleSelectDbDoc(e) {
    const docId = e.target.value;
    setSelectedDbDocId(docId);
    if (docId) {
      const foundDoc = dbDocs.find((d) => String(d.id) === String(docId));
      if (foundDoc) {
        setTemplateName(foundDoc.name);
        setHtmlContent(foundDoc.name);
        setDropboxTemplateInfo({
          docId: foundDoc.id,
          templateId: foundDoc.template_id,
          fileName: foundDoc.name,
          status: foundDoc.status,
          editUrl: foundDoc.edit_url,
        });
      }
    } else {
      setDropboxTemplateInfo(null);
    }
  }

  async function handleCheckStatus() {
    if (!dropboxTemplateInfo) return;
    setCheckingStatus(true);
    try {
      const res = await fetch('http://localhost:5000/api/dropbox-sign/save-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docId: dropboxTemplateInfo.docId,
          templateId: dropboxTemplateInfo.templateId,
          fileName: templateName || (selectedDocFile ? selectedDocFile.name : (htmlContent || 'Wilhelmina NDA Document')),
        }),
      });
      const data = await res.json();
      const updatedStatus = data.data?.status || data.status || 'active';
      setDropboxTemplateInfo((prev) => ({
        ...prev,
        status: updatedStatus,
      }));
      fetchDbDocs();
      toasts.document.uploaded?.();
    } catch (err) {
      console.error('Error checking status:', err);
    } finally {
      setCheckingStatus(false);
    }
  }

  const selectedType = STEP_TYPES.find((t) => t.key === selectedKind) || STEP_TYPES[0];

  function handleSelectTemplate(e) {
    const selectedVal = e.target.value;
    if (selectedVal) {
      setHtmlContent(selectedVal);
    }
  }

  function handleDocFileChange(e) {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedDocFile(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_]+/g, ' ').trim();
      setTemplateName(cleanName);
      setHtmlContent(cleanName);
      setDropboxTemplateInfo(null);
      setSelectedDbDocId('');
      toasts.document.uploaded();
    }
  }

  function handleSaveDropboxTemplate(templateResult) {
    setDropboxTemplateInfo({
      status: 'active',
      ...templateResult,
    });
    setHtmlContent(templateResult.templateUrl || templateResult.templateId);
    if (templateResult.fileName) {
      const cleanName = templateResult.fileName.replace(/\.[^/.]+$/, '').replace(/[_]+/g, ' ').trim();
      setTemplateName((prev) => prev || cleanName);
    }
    if (templateResult.docId) {
      setSelectedDbDocId(String(templateResult.docId));
    }
    fetchDbDocs();
  }

  useEffect(() => {
    if (open) {
      setSelectedDocFile(null);
      setTemplateName('');
      setSelectedDbDocId('');
      fetchDbDocs();
      if (mode === 'edit' && initial) {
        const kind = initial.kind || 'view_content';
        const typeDef = STEP_TYPES.find((t) => t.key === kind) || STEP_TYPES[0];
        setSelectedKind(kind);
        setTitle(initial.title || typeDef.defaultTitle);
        setHtmlContent(initial.note || initial.htmlContent || typeDef.defaultFieldValue);
        setSecondFieldValue(initial.secondFieldValue || typeDef.defaultSecondFieldValue || '');
        setOutcomes(initial.outcomes || typeDef.defaultOutcomes);
        setConditions(initial.conditions || INITIAL_CONDITIONS);
        setNotifyAgentOnSign(initial.notifyAgentOnSign ?? true);
        setNeedsAgentApproval(initial.needsAgentApproval ?? true);
        setShowDocToTalentOnceSigned(initial.showDocToTalentOnceSigned ?? true);
        if (initial.templateName || initial.fileName) {
          setTemplateName(initial.templateName || initial.fileName);
        }
      } else {
        setSelectedKind('view_content');
        setTitle('View NDA Content');
        setHtmlContent('Rich text editor');
        setSecondFieldValue('');
        setOutcomes(STEP_TYPES[0].defaultOutcomes);
        setConditions(INITIAL_CONDITIONS);
        setNotifyAgentOnSign(true);
        setNeedsAgentApproval(true);
        setShowDocToTalentOnceSigned(true);
      }
      setError('');
    }
  }, [open, mode, initial]);

  function handleSelectKind(typeObj) {
    setSelectedKind(typeObj.key);
    setSelectedDocFile(null);
    if (mode === 'add' || title === selectedType.defaultTitle) {
      setTitle(typeObj.defaultTitle);
    }
    setHtmlContent(typeObj.defaultFieldValue);
    setSecondFieldValue(typeObj.defaultSecondFieldValue || '');
    setOutcomes(typeObj.defaultOutcomes);
  }

  // Outcome Handlers
  function toggleOutcome(outId) {
    setOutcomes((prev) =>
      prev.map((o) => (o.id === outId ? { ...o, checked: !o.checked } : o))
    );
  }

  function handleAddAction(outId) {
    setConfigActionState({
      isNew: true,
      outId,
      action: {
        name: '',
        goesTo: 'The agent assigned to this talent',
        dueIn: '',
        showsIn: 'My to-do – Approvals',
        emailAgent: true,
      },
    });
  }

  function handleConfigureAction(outId, actionIndex) {
    const actionObj = outcomes.find((o) => o.id === outId)?.actions[actionIndex];
    if (!actionObj) return;
    setConfigActionState({ isNew: false, outId, actionIndex, action: actionObj });
  }

  function handleSaveConfiguredAction(updatedAction) {
    if (!configActionState) return;
    const { isNew, outId, actionIndex } = configActionState;
    setOutcomes((prev) =>
      prev.map((o) => {
        if (o.id !== outId) return o;
        if (isNew) {
          return { ...o, actions: [...o.actions, updatedAction] };
        } else {
          const newActions = [...o.actions];
          newActions[actionIndex] = updatedAction;
          return { ...o, actions: newActions };
        }
      })
    );
    setConfigActionState(null);
  }

  function handleRemoveAction(outId, actionIndex) {
    setOutcomes((prev) =>
      prev.map((o) => {
        if (o.id !== outId) return o;
        return { ...o, actions: o.actions.filter((_, idx) => idx !== actionIndex) };
      })
    );
  }

  // Condition Handlers
  function handleAddCondition() {
    setConditions((prev) => [
      ...prev,
      {
        id: `cond-${Date.now()}`,
        property: 'Age',
        operator: 'equals',
        value: '',
      },
    ]);
  }

  function updateCondition(condId, field, val) {
    setConditions((prev) =>
      prev.map((c) => (c.id === condId ? { ...c, [field]: val } : c))
    );
  }

  function handleRemoveCondition(condId) {
    setConditions((prev) => prev.filter((c) => c.id !== condId));
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Step name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        kind: selectedKind,
        title: title.trim(),
        actor: selectedType.actor,
        note: htmlContent,
        outcomes,
        conditions,
        ...(selectedKind === 'sign_document' && {
          notifyAgentOnSign,
          needsAgentApproval,
          showDocToTalentOnceSigned,
          templateName,
          selectedDbDocId,
        }),
      });
      toasts.step.saved(mode === 'edit');
    } catch {
      toasts.step.error();
    } finally {
      setSubmitting(false);
    }
  }

  const modalTitle = (
    <div>
      <h3 className="fw-bold text-dark m-0 fs-3">
        {mode === 'edit' ? `Edit step in ${stageName}` : `Add step to ${stageName}`}
      </h3>
      <div className="text-muted fs-8 fw-normal mt-1" style={{ color: '#6c757d' }}>
        A step is one thing the talent or the agent sees or does. The app renders whatever steps this stage holds, in order.
      </div>
    </div>
  );

  const talentSteps = STEP_TYPES.filter((t) => t.actor === 'talent');
  const agentSteps = STEP_TYPES.filter((t) => t.actor === 'agent');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={1240}
      disableClose={submitting}
      footer={
        <div className="d-flex align-items-center justify-content-between w-100">
          <div className="text-muted fs-8" style={{ color: '#888' }}>
            Saved to draft v1.5 · live talent are unaffected until you publish
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light px-5"
              onClick={onClose}
              disabled={submitting}
              style={{ borderRadius: '6px', fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary px-6"
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                backgroundColor: '#0066fe',
                borderColor: '#0066fe',
                borderRadius: '6px',
                fontWeight: 600,
              }}
            >
              {submitting ? 'Processing…' : mode === 'edit' ? 'Save changes' : 'Add step'}
            </button>
          </div>
        </div>
      }
    >
      {error && <div className="alert alert-danger py-2 mb-4 fs-8">{error}</div>}

      <div
        className="d-flex rounded-3 overflow-hidden border"
        style={{
          height: '680px',
          maxHeight: 'calc(85vh - 80px)',
          borderColor: '#e5e7eb',
          backgroundColor: '#fff',
        }}
      >
        {/* LEFT COLUMN: Step Type Selector */}
        <div
          className="p-4 border-end"
          style={{
            width: '320px',
            flexShrink: 0,
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderColor: '#e5e7eb',
          }}
        >
          {/* TALENT SIDE SECTION */}
          <div className="mb-4">
            <div
              className="text-uppercase fw-bold mb-2 fs-9"
              style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
            >
              TALENT SIDE
            </div>
            <div className="d-flex flex-column gap-2">
              {talentSteps.map((st) => {
                const isSelected = st.key === selectedKind;
                return (
                  <div
                    key={st.key}
                    onClick={() => handleSelectKind(st)}
                    className="p-3 rounded-3 cursor-pointer transition-all"
                    style={{
                      border: isSelected ? '2px solid #0066fe' : '1px solid #e5e7eb',
                      backgroundColor: isSelected ? '#ffffff' : '#ffffff',
                      boxShadow: isSelected ? '0 2px 8px rgba(0, 102, 254, 0.06)' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className="fw-semibold text-dark fs-7">{st.title}</span>
                      <span
                        className="badge rounded-pill fs-9"
                        style={{
                          backgroundColor: '#e0eeff',
                          color: '#0066fe',
                          fontWeight: 600,
                          padding: '3px 8px',
                        }}
                      >
                        {st.badge}
                      </span>
                    </div>
                    <div className="fs-8 text-muted" style={{ lineHeight: '1.35', color: '#6b7280' }}>
                      {st.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AGENT SIDE SECTION */}
          <div>
            <div
              className="text-uppercase fw-bold mb-2 fs-9"
              style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
            >
              AGENT SIDE
            </div>
            <div className="d-flex flex-column gap-2">
              {agentSteps.map((st) => {
                const isSelected = st.key === selectedKind;
                return (
                  <div
                    key={st.key}
                    onClick={() => handleSelectKind(st)}
                    className="p-3 rounded-3 cursor-pointer transition-all"
                    style={{
                      border: isSelected ? '2px solid #0066fe' : '1px solid #e5e7eb',
                      backgroundColor: isSelected ? '#ffffff' : '#ffffff',
                      boxShadow: isSelected ? '0 2px 8px rgba(0, 102, 254, 0.06)' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className="fw-semibold text-dark fs-7">{st.title}</span>
                      <span
                        className="badge rounded-pill fs-9"
                        style={{
                          backgroundColor: '#f3f4f6',
                          color: '#4b5563',
                          fontWeight: 600,
                          padding: '3px 8px',
                        }}
                      >
                        {st.badge}
                      </span>
                    </div>
                    <div className="fs-8 text-muted" style={{ lineHeight: '1.35', color: '#6b7280' }}>
                      {st.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Configuration & Preview Form */}
        <div
          className="p-5 flex-grow-1"
          style={{
            overflowY: 'auto',
            backgroundColor: '#ffffff',
          }}
        >
          {/* Header Banner for Selected Type */}
          <div className="mb-4 pb-3 border-bottom" style={{ borderColor: '#f1f5f9' }}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h4 className="fw-bold text-dark fs-4 m-0">{selectedType.title}</h4>
              <span
                className="badge rounded-pill fs-9"
                style={{
                  backgroundColor: selectedType.actor === 'talent' ? '#e0eeff' : '#f3f4f6',
                  color: selectedType.actor === 'talent' ? '#0066fe' : '#4b5563',
                  fontWeight: 600,
                  padding: '3px 8px',
                }}
              >
                {selectedType.badge}
              </span>
            </div>
            <div className="text-muted fs-7" style={{ color: '#6b7280' }}>{selectedType.description}</div>
          </div>

          {/* SECTION 1: SETTINGS */}
          <div className="mb-5">
            <div
              className="text-uppercase fw-bold mb-3 fs-9"
              style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
            >
              SETTINGS
            </div>

            <div className="mb-4">
              <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#374151' }}>Step name</label>
              <input
                type="text"
                className="form-control px-3 py-2 fs-8"
                placeholder="e.g. View NDA Content"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px' }}
              />
            </div>

            {selectedKind === 'sign_document' ? (
              <div className="row g-4 mb-4">
                {/* COL 6: Select Existing Document Template */}
                <div className="col-md-6">
                  <div className="h-100 p-3 rounded-3 border bg-light d-flex flex-column justify-content-between" style={{ borderColor: '#e5e7eb' }}>
                    <div>
                      <label className="form-label text-dark fs-8 mb-1.5 d-flex align-items-center justify-content-between" style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>
                        <span>Document Template (from tbl_dropbox_docs)</span>
                        {selectedDbDocId && (
                          <span
                            className="text-primary cursor-pointer fw-normal"
                            onClick={() => {
                              setSelectedDbDocId('');
                              setDropboxTemplateInfo(null);
                              setSelectedDocFile(null);
                            }}
                            style={{ fontSize: '12px', cursor: 'pointer' }}
                          >
                            + Reset Selection
                          </span>
                        )}
                      </label>
                      <select
                        className="form-select px-3 py-2 fs-8 bg-white"
                        value={selectedDbDocId}
                        onChange={handleSelectDbDoc}
                        style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13.5px', color: '#374151' }}
                      >
                        <option value="">-- Select saved template list ({dbDocs.length}) --</option>
                        {dbDocs.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            📄 {doc.name} ({doc.status || 'draft'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mt-3 text-muted" style={{ fontSize: '12px' }}>
                      💡 Select an existing document template from the database list to automatically attach it to this step.
                    </div>
                  </div>
                </div>

                {/* COL 6: Template Name, Document File & Dropbox Sign Status */}
                <div className="col-md-6">
                  <div className="p-3 rounded-3 border bg-white" style={{ borderColor: '#e5e7eb' }}>
                    {/* Template Name Input */}
                    <div className="mb-3">
                      <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>
                        Template Name
                      </label>
                      <input
                        type="text"
                        className="form-control px-3 py-2 fs-8"
                        placeholder="e.g. Standard NDA Document"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13.5px' }}
                      />
                    </div>

                    {/* Document File & Dropbox Sign Status */}
                    <div>
                      <label className="form-label text-dark fs-8 mb-1.5 d-flex align-items-center justify-content-between" style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>
                        <span>Document File & Dropbox Sign Status</span>
                        {dropboxTemplateInfo && (
                          <span
                            className="text-primary cursor-pointer fw-normal"
                            onClick={() => docFileInputRef.current?.click()}
                            style={{ fontSize: '12px', cursor: 'pointer' }}
                          >
                            Change File
                          </span>
                        )}
                      </label>

                      {dropboxTemplateInfo ? (
                        /* After Template Creation / Selection */
                        <div
                          className="border rounded-3 p-2.5 bg-light d-flex align-items-center justify-content-between gap-2"
                          style={{ borderColor: '#d1d5db' }}
                        >
                          <div className="d-flex align-items-center gap-2 overflow-hidden">
                            <div
                              className="d-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
                              style={{ width: '34px', height: '34px', backgroundColor: '#eff6ff', color: '#0061fe' }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14 2 14 8 20 8"></polyline>
                                <line x1="16" y1="13" x2="8" y2="13"></line>
                                <line x1="16" y1="17" x2="8" y2="17"></line>
                              </svg>
                            </div>
                            <div className="overflow-hidden">
                              <div className="fw-bold text-dark fs-7 text-truncate mb-0.5" style={{ fontSize: '12.5px' }}>
                                📄 {templateName || (selectedDocFile ? selectedDocFile.name : (dropboxTemplateInfo.fileName || 'Wilhelmina NDA Document'))}
                              </div>
                              <span
                                className="badge rounded-pill text-capitalize px-2 py-0.5"
                                style={{
                                  fontSize: '10.5px',
                                  fontWeight: 600,
                                  backgroundColor: dropboxTemplateInfo.status === 'active' ? '#dcfce7' : dropboxTemplateInfo.status === 'not found' ? '#fee2e2' : '#fef9c3',
                                  color: dropboxTemplateInfo.status === 'active' ? '#15803d' : dropboxTemplateInfo.status === 'not found' ? '#b91c1c' : '#a16207',
                                }}
                              >
                                ● {dropboxTemplateInfo.status || 'active'}
                              </span>
                            </div>
                          </div>

                          <div className="d-flex align-items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              className="btn btn-outline-primary px-2.5 py-1 d-flex align-items-center gap-1"
                              onClick={handleCheckStatus}
                              disabled={checkingStatus}
                              style={{
                                borderColor: '#0061fe',
                                color: '#0061fe',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                height: '34px',
                              }}
                            >
                              {checkingStatus ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                                  Checking...
                                </>
                              ) : (
                                <span>🔍 Check Status</span>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Initial File Selection View */
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="form-control px-3 py-2 d-flex align-items-center justify-content-between flex-grow-1 cursor-pointer bg-white"
                            onClick={() => docFileInputRef.current?.click()}
                            style={{
                              borderColor: '#d1d5db',
                              borderRadius: '6px',
                              fontSize: '13px',
                              cursor: 'pointer',
                              height: '38px',
                            }}
                          >
                            <span className={selectedDocFile ? 'text-dark fw-medium text-truncate' : 'text-muted'} style={{ fontSize: '12.5px' }}>
                              {selectedDocFile ? `📄 ${selectedDocFile.name}` : 'Choose Document File...'}
                            </span>
                            <span className="btn btn-sm btn-light border py-0.5 px-2 text-dark fs-9 flex-shrink-0 ms-1.5" style={{ fontSize: '11.5px', borderRadius: '4px' }}>
                              Browse
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn px-3 py-2 flex-shrink-0 d-flex align-items-center gap-1"
                            disabled={!selectedDocFile}
                            onClick={() => setDropboxEditorOpen(true)}
                            style={{
                              backgroundColor: selectedDocFile ? '#0061fe' : '#e2e8f0',
                              borderColor: selectedDocFile ? '#0061fe' : '#cbd5e1',
                              borderRadius: '6px',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              color: selectedDocFile ? '#ffffff' : '#94a3b8',
                              cursor: selectedDocFile ? 'pointer' : 'not-allowed',
                              whiteSpace: 'nowrap',
                              height: '38px',
                            }}
                          >
                            <span>✍️ Create Template</span>
                          </button>
                        </div>
                      )}

                      <input
                        ref={docFileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="d-none"
                        onChange={handleDocFileChange}
                      />
                    </div>
                  </div>
                </div>

                {/* Sign Document Specific Checkboxes */}
                <div className="col-12 mt-4 pt-1">
                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex align-items-start gap-2.5">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="notifyAgentOnSign"
                        checked={notifyAgentOnSign}
                        onChange={(e) => setNotifyAgentOnSign(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="notifyAgentOnSign"
                          style={{ fontSize: '13.5px' }}
                        >
                          &nbsp;&nbsp;Notify agent once the document is signed
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          &nbsp;&nbsp;Dropbox webhook — no polling
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-2.5">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="needsAgentApproval"
                        checked={needsAgentApproval}
                        onChange={(e) => setNeedsAgentApproval(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="needsAgentApproval"
                          style={{ fontSize: '13.5px' }}
                        >
                          &nbsp;&nbsp;Needs agent approval
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          &nbsp;&nbsp;Adds the Approve and Reject actions below
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-2.5">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="showDocToTalentOnceSigned"
                        checked={showDocToTalentOnceSigned}
                        onChange={(e) => setShowDocToTalentOnceSigned(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="showDocToTalentOnceSigned"
                          style={{ fontSize: '13.5px' }}
                        >
                          &nbsp;&nbsp;Show the document to the talent once signed
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          &nbsp;&nbsp;The signed copy stays openable in this stage
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mb-4">
                <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>
                  {selectedType.fieldLabel || 'HTML content'}
                </label>

                {selectedKind === 'view_content' ? (
                  <RichTextEditor
                    value={htmlContent}
                    onChange={(html) => setHtmlContent(html)}
                    placeholder="Rich text editor"
                    height={160}
                  />
                ) : (
                  <input
                    type="text"
                    className="form-control px-3 py-2 fs-8"
                    placeholder={selectedType.defaultFieldValue}
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px' }}
                  />
                )}
              </div>
            )}

            {selectedType.secondFieldLabel && (
              <div className="mb-4">
                <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#374151' }}>
                  {selectedType.secondFieldLabel}
                </label>
                <input
                  type="text"
                  className="form-control px-3 py-2 fs-8"
                  placeholder={selectedType.defaultSecondFieldValue}
                  value={secondFieldValue}
                  onChange={(e) => setSecondFieldValue(e.target.value)}
                  style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '14px' }}
                />
              </div>
            )}
          </div>

          {/* SECTION 2: OUTCOMES AND WHAT HAPPENS */}
          <div className="mb-5">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="text-uppercase fw-bold fs-9"
                style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
              >
                OUTCOMES AND WHAT HAPPENS
              </div>
              <span className="fs-8 text-muted" style={{ color: '#9ca3af', fontSize: '12px' }}>
                This is where the workflow actually lives
              </span>
            </div>

            <div className="d-flex flex-column gap-3 mb-3">
              {outcomes.map((out) => (
                <div key={out.id} className="mb-2">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <input
                      className="form-check-input mt-0"
                      type="checkbox"
                      id={`out-${out.id}`}
                      checked={out.checked}
                      onChange={() => toggleOutcome(out.id)}
                      style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                    />
                    <label
                      className="form-check-label fw-bold text-dark fs-8 cursor-pointer"
                      htmlFor={`out-${out.id}`}
                      style={{ fontSize: '14px' }}
                    >
                      {out.title}
                    </label>
                    <span className="text-muted fs-8 ms-1" style={{ color: '#9ca3af', fontSize: '13px' }}>
                      then…
                    </span>
                  </div>

                  {out.checked && (
                    <div className="ps-4 d-flex flex-column gap-2" style={{ marginLeft: '6px' }}>
                      {out.actions.map((act, idx) => {
                        const actName = typeof act === 'object' ? act.name || act.fieldName : act;
                        return (
                          <div
                            key={idx}
                            className="d-flex align-items-center justify-content-between border rounded-2 px-3 py-2"
                            style={{ borderColor: '#e5e7eb', backgroundColor: '#ffffff' }}
                          >
                            <div className="d-flex align-items-center gap-2 fs-8 text-dark" style={{ fontSize: '13px' }}>
                              <span style={{ color: '#10b981', fontWeight: 'bold' }}>–</span>
                              <span>{actName}</span>
                            </div>
                            <div className="d-flex align-items-center gap-3 fs-8">
                              <span
                                className="text-primary fw-normal cursor-pointer"
                                onClick={() => handleConfigureAction(out.id, idx)}
                                style={{ color: '#0066fe', cursor: 'pointer', fontSize: '13px' }}
                              >
                                Configure
                              </span>
                              <span
                                className="text-muted cursor-pointer px-1"
                                onClick={() => handleRemoveAction(out.id, idx)}
                                style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '13px' }}
                                title="Delete action"
                              >
                                ✕
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      <div className="mt-1">
                        <span
                          className="fs-8 text-primary cursor-pointer d-inline-flex align-items-center gap-1"
                          onClick={() => handleAddAction(out.id)}
                          style={{ color: '#0066fe', cursor: 'pointer', fontSize: '13px' }}
                        >
                          + Add action
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div
              className="p-3 rounded-3 fs-8 mb-4"
              style={{
                backgroundColor: '#ffffff',
                border: 'none',
                color: '#9ca3af',
                fontSize: '12px',
                lineHeight: '1.5',
                paddingLeft: 0,
              }}
            >
              Outcomes are fixed per step type – tick the ones this stage uses and untick the rest.
              The actions under each are yours: pick any number from the action list. A new outcome
              would need a new step type, which is the only thing that needs development.
            </div>
          </div>

          {/* SECTION 3: SHOW THIS STEP ONLY IF */}
          <div className="mb-5">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="text-uppercase fw-bold fs-9"
                style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
              >
                SHOW THIS STEP ONLY IF
              </div>
              <span className="fs-8 text-muted" style={{ color: '#9ca3af', fontSize: '12px' }}>
                Leave empty to always show it
              </span>
            </div>

            <div className="d-flex flex-column gap-2 mb-3">
              {conditions.map((cond) => (
                <div key={cond.id} className="d-flex align-items-center gap-2">
                  <div style={{ flex: 1 }}>
                    <input
                      type="text"
                      className="form-control fs-8 py-2 px-3"
                      value={cond.property}
                      onChange={(e) => updateCondition(cond.id, 'property', e.target.value)}
                      style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <select
                      className="form-select fs-8 py-2 px-3"
                      value={cond.operator}
                      onChange={(e) => updateCondition(cond.id, 'operator', e.target.value)}
                      style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    >
                      <option value="is greater than">is greater than</option>
                      <option value="equals">equals</option>
                      <option value="is one of">is one of</option>
                      <option value="contains">contains</option>
                      <option value="is not">is not</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <input
                      type="text"
                      className="form-control fs-8 py-2 px-3"
                      value={cond.value}
                      placeholder="Value"
                      onChange={(e) => updateCondition(cond.id, 'value', e.target.value)}
                      style={{ borderColor: '#d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>
                  <div className="px-1 text-center">
                    <span
                      className="text-muted cursor-pointer fs-6"
                      onClick={() => handleRemoveCondition(cond.id)}
                      style={{ cursor: 'pointer', color: '#9ca3af' }}
                      title="Remove condition"
                    >
                      ✕
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mb-4">
              <span
                className="fs-8 text-primary cursor-pointer d-inline-flex align-items-center gap-1"
                onClick={handleAddCondition}
                style={{ color: '#0066fe', cursor: 'pointer', fontSize: '13px' }}
              >
                + Add condition
              </span>
            </div>
          </div>

          {/* SECTION 4: HOW IT WILL APPEAR IN THE APP */}
          <div>
            <div
              className="text-uppercase fw-bold mb-3 fs-9"
              style={{ color: '#9ca3af', letterSpacing: '0.6px', fontSize: '11px' }}
            >
              HOW IT WILL APPEAR IN THE APP
            </div>

            <div
              className="border rounded-3 p-4"
              style={{
                backgroundColor: '#ffffff',
                borderColor: '#e5e7eb',
                minHeight: '70px',
              }}
            >
              <div className="fw-semibold text-dark fs-7" style={{ fontSize: '14px' }}>
                {title || selectedType.title}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ActionConfigModal
        open={!!configActionState}
        action={configActionState?.action}
        stepKind={selectedKind}
        onClose={() => setConfigActionState(null)}
        onSave={handleSaveConfiguredAction}
      />

      <DropboxSignEmbeddedEditorModal
        open={dropboxEditorOpen}
        fileName={templateName || (selectedDocFile ? selectedDocFile.name : (title || 'Wilhelmina NDA Document'))}
        docFile={selectedDocFile}
        onClose={() => setDropboxEditorOpen(false)}
        onSaveTemplate={handleSaveDropboxTemplate}
      />
    </Modal>
  );
}
