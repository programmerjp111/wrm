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
        checked: true,
        actions: ['Record a date', 'Open the next step'],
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
      {
        id: 'out-sign-4',
        title: 'Second signer required',
        checked: true,
        actions: [
          'Email the guardian a signing link',
          'Hold the step until every signature is in',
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
    defaultTitle: 'Portfolio Pad Access',
    fieldLabel: 'Fields',
    defaultFieldValue: 'Name · type · value — add as many as needed',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Use these details to log in',
    defaultOutcomes: [],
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
        actions: ['Notify the assigned agent to verify', 'Add an approval task to My to-do'],
      },
      {
        id: 'out-2',
        title: 'Agent rejects the confirmation',
        checked: true,
        actions: ['Send email with the reason', 'Reopen the checkbox'],
      },
    ],
  },
  {
    key: 'calendly',
    actor: 'talent',
    title: 'Calendly',
    badge: 'Talent',
    description: 'Booking link the talent opens to pick a session.',
    defaultTitle: 'Book Your Seminar',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Pick the session that suits you',
    fieldLabel: 'Link',
    defaultFieldValue: 'https://calendly.com/...',
    defaultOutcomes: [],
  },
  {
    key: 'vimeo',
    actor: 'talent',
    title: 'Vimeo',
    badge: 'Talent',
    description: 'Hosted video the talent watches in the app.',
    defaultTitle: 'Watch the Orientation',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Watch the full recording',
    fieldLabel: 'Link',
    defaultFieldValue: 'https://vimeo.com/...',
    defaultOutcomes: [],
  },
  {
    key: 'view_resources',
    actor: 'talent',
    title: 'View Resources',
    badge: 'Talent',
    description: 'Files or folders the talent can open and keep.',
    defaultTitle: 'Workshop Materials',
    fieldLabel: 'Files',
    defaultFieldValue: 'Folder, images, video, PDF',
    defaultOutcomes: [],
  },
  {
    key: 'upload_files',
    actor: 'talent',
    title: 'Upload Files',
    badge: 'Talent',
    description: 'A file request with its own counter and review state.',
    defaultTitle: 'Upload Your Homework',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Follow the guide before shooting',
    fieldLabel: 'Allowed types',
    defaultFieldValue: 'Zip · Video · Images · PDF',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Talent submits',
        checked: true,
        actions: ['Notify the assigned agent', 'Add a review task to My to-do'],
      },
      {
        id: 'out-2',
        title: 'Agent approves',
        checked: true,
        actions: ['Complete the step', 'Open the next step', 'Store files to the profile'],
      },
      {
        id: 'out-3',
        title: 'Agent declines',
        checked: true,
        actions: ['Send the reshoot email', 'Reopen this upload', 'Send push notification'],
      },
    ],
  },
  {
    key: 'complete_quiz',
    actor: 'talent',
    title: 'Complete Quiz',
    badge: 'Talent',
    description: 'Questions the talent answers in the app.',
    defaultTitle: 'Workshop Quiz',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Answer after the workshop',
    fieldLabel: 'Questions',
    defaultFieldValue: 'Short · Long · Multiple choice · Single choice · True/False · File upload',
    defaultOutcomes: [],
  },
  // AGENT SIDE
  {
    key: 'assign_agent',
    actor: 'agent',
    title: 'Assign Agent',
    badge: 'Agent',
    description: 'Puts a named agent on this step and, if needed, the details they must supply.',
    defaultTitle: 'Assign Workshop Agent',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Who runs this session for the talent',
    defaultOutcomes: [],
  },
  {
    key: 'mark_attendance',
    actor: 'agent',
    title: 'Mark Attendance',
    badge: 'Agent',
    description: 'Agent records whether the talent turned up.',
    defaultTitle: 'Mark Attendance',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Record attendance after the session',
    fieldLabel: 'Outcomes',
    defaultFieldValue: 'Attend / Not attend — each with its own actions',
    defaultOutcomes: [],
  },
  {
    key: 'agent_approval',
    actor: 'agent',
    title: 'Agent Approval',
    badge: 'Agent',
    description: 'Approve or reject submissions.',
    defaultTitle: 'Approve Workshop Completion',
    secondFieldLabel: 'Description',
    defaultSecondFieldValue: 'Confirm the homework is acceptable',
    fieldLabel: 'Outcomes',
    defaultFieldValue: 'Approve / Reject — each with its own actions',
    defaultOutcomes: [
      {
        id: 'out-1',
        title: 'Approve',
        checked: true,
        actions: [
          'Record approval date',
          'Send email "NDA approved"',
          'Send push notification to the talent',
          'Store the signed document on the profile',
          'Complete the stage — the next stage opens automatically',
        ],
      },
      {
        id: 'out-2',
        title: 'Reject',
        checked: true,
        actions: [
          "Capture the agent's reason (required)",
          'Send email with the reason',
          'Send push notification with the reason',
          'Return the talent to the Sign document step',
        ],
      },
    ],
  },
];

const INITIAL_CONDITIONS = [
  { id: 'cond-1', property: 'Age', operator: 'is greater than', value: '15' },
  { id: 'cond-2', property: 'Location', operator: 'equals', value: 'Out of town' },
  { id: 'cond-3', property: 'Assigned option', operator: 'is one of', value: 'OOT – online' },
];

export const ACTION_OPTIONS_PER_KIND = {
  view_content: [
    'Send email', 'Send push notification', 'Notify the assigned agent', 'Add a task to My to-do',
    'Open the next step', 'Unlock a specific step', 'Reopen a step', 'Complete the stage', 'Open another stage',
    'Hold the talent in this stage', 'Record a date', 'Store file to the profile', 'Release an option',
    'Assign an option', 'Trigger a reminder', 'Move to the next phase',
  ],
  sign_document: [
    'Open Dropbox Sign in a browser window',
    'Return the talent to this stage afterwards',
    'Store the signed PDF on the profile and in Signed documents',
    'Notify the assigned agent',
    'Add an approval task to My to-do',
    'Unlock the agent approval step',
    'Reopen this step for the talent',
    'Send push notification',
    'Email the guardian a signing link',
    'Hold the step until every signature is in',
  ],
  talent_confirmation: [
    'Notify the assigned agent to verify',
    'Add an approval task to My to-do',
    'Send email with the reason',
    'Reopen the checkbox',
  ],
  upload_files: [
    'Notify the assigned agent',
    'Add a review task to My to-do',
    'Complete the step',
    'Open the next step',
    'Store files to the profile',
    'Send the reshoot email',
    'Reopen this upload',
    'Send push notification',
  ],
  agent_approval: [
    'Record approval date',
    'Send email "NDA approved"',
    'Send push notification to the talent',
    'Store the signed document on the profile',
    'Complete the stage — the next stage opens automatically',
    "Capture the agent's reason (required)",
    'Send email with the reason',
    'Send push notification with the reason',
    'Return the talent to the Sign document step',
  ],
};

// export const ACTION_OPTIONS = [
//   'Record that it was read',
//   'Unlock the step below',
//   'Open Dropbox Sign in a browser window',
//   'Return the talent to this stage afterwards',
//   'Store the signed PDF on the profile and in Signed documents',
//   'Notify the assigned agent',
//   'Add an approval task to My to-do',
//   'Unlock the agent approval step',
//   'Reopen this step for the talent',
//   'Send push notification',
//   'Email the guardian a signing link',
//   'Hold the step until every signature is in',
//   'Record approval date',
//   'Send email "NDA approved"',
//   'Send push notification to the talent',
//   'Store the signed document on the profile',
//   'Complete the stage — the next stage opens automatically',
//   "Capture the agent's reason (required)",
//   'Send email with the reason',
//   'Send push notification with the reason',
//   'Return the talent to the Sign document step',
//   'Notify the assigned agent to verify',
//   'Reopen the checkbox',
//   'Send the reshoot email',
//   'Reopen this upload',
//   'Store files to the profile',
//   'Complete the step',
//   'Open the next step',
// ];

export default function StepFormModal({
  open,
  mode = 'add',
  initial,
  stageName = 'NDA',
  stageId = null,
  optionId = null,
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
  const [stepDescription, setStepDescription] = useState('Use these details to log in');
  const [assignValuesNow, setAssignValuesNow] = useState(false);
  const [addLinkNow, setAddLinkNow] = useState(true);
  const [allowCannotAttend, setAllowCannotAttend] = useState(false);
  const [uploadFilesNow, setUploadFilesNow] = useState(false);
  const [requireAgentApproval, setRequireAgentApproval] = useState(true);
  const [assignAgentNow, setAssignAgentNow] = useState(false);
  const [askAgentForDetails, setAskAgentForDetails] = useState(true);
  const [alsoAssignAgent, setAlsoAssignAgent] = useState(false);
  const docFileInputRef = useRef(null);
  const resourceFileInputRef = useRef(null);
  const [selectedResourceFile, setSelectedResourceFile] = useState(null);

  async function handleResourceFileChange(e) {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedResourceFile(file);
      setHtmlContent(file.name);
      try {
        const body = new FormData();
        body.append('name', file.name);
        body.append('type', 'file');
        body.append('file', file);
        if (optionId) body.append('option_id', optionId);
        else if (stageId) body.append('stage_id', stageId);
        await fetch('/api/documents', { method: 'POST', body });
      } catch (err) {
        console.error('Error uploading step resource file:', err);
      }
      toasts.document.uploaded();
    }
  }

  async function fetchDbDocs() {
    try {
      const res = await fetch('/api/dropbox-sign/docs');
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
      const res = await fetch('/api/dropbox-sign/save-template', {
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
      toasts.document.statusChecked(updatedStatus);
    } catch (err) {
      console.error('Error checking status:', err);
      toasts.document.error('Failed to check status. Please try again.');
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
        setStepDescription(initial.stepDescription || initial.secondFieldValue || 'Use these details to log in');
        setAssignValuesNow(initial.assignValuesNow ?? false);
        setAddLinkNow(initial.addLinkNow ?? true);
        setAllowCannotAttend(initial.allowCannotAttend ?? false);
        setUploadFilesNow(initial.uploadFilesNow ?? false);
        setRequireAgentApproval(initial.requireAgentApproval ?? true);
        setAssignAgentNow(initial.assignAgentNow ?? false);
        setAskAgentForDetails(initial.askAgentForDetails ?? true);
        setAlsoAssignAgent(initial.alsoAssignAgent ?? false);
        if (initial.templateName || initial.fileName) {
          setTemplateName(initial.templateName || initial.fileName);
        }
      } else {
        setSelectedKind('view_content');
        setTitle('View NDA Content');
        setHtmlContent('Rich text editor');
        setSecondFieldValue('');
        setStepDescription('Use these details to log in');
        setAssignValuesNow(false);
        setAddLinkNow(true);
        setAllowCannotAttend(false);
        setUploadFilesNow(false);
        setRequireAgentApproval(true);
        setAssignAgentNow(false);
        setAskAgentForDetails(true);
        setAlsoAssignAgent(false);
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
    setStepDescription(typeObj.defaultSecondFieldValue || 'Use these details to log in');
    setAssignValuesNow(false);
    setAddLinkNow(true);
    setAllowCannotAttend(false);
    setUploadFilesNow(false);
    setRequireAgentApproval(true);
    setAssignAgentNow(false);
    setAskAgentForDetails(true);
    setAlsoAssignAgent(false);
    setOutcomes(typeObj.defaultOutcomes);
  }

  // Outcome Handlers
  function toggleOutcome(outId) {
    setOutcomes((prev) =>
      prev.map((o) => (o.id === outId ? { ...o, checked: !o.checked } : o))
    );
  }

  function handleAddAction(outId) {
    const kindOptions = ACTION_OPTIONS_PER_KIND[selectedKind] || ACTION_OPTIONS;
    const defaultActionName = kindOptions[0] || 'Send email';

    setOutcomes((prev) =>
      prev.map((o) => {
        if (o.id !== outId) return o;
        return {
          ...o,
          actions: [
            ...o.actions,
            {
              name: defaultActionName,
              goesTo: 'The agent assigned to this talent',
              dueIn: '',
              showsIn: 'My to-do – Approvals',
              emailAgent: true,
            },
          ],
        };
      })
    );
  }

  function handleUpdateActionName(outId, actionIndex, newName) {
    setOutcomes((prev) =>
      prev.map((o) => {
        if (o.id !== outId) return o;
        const newActions = [...o.actions];
        const currentAction = newActions[actionIndex];
        if (typeof currentAction === 'object') {
          newActions[actionIndex] = { ...currentAction, name: newName };
        } else {
          newActions[actionIndex] = {
            name: newName,
            goesTo: 'The agent assigned to this talent',
            dueIn: '',
            showsIn: 'My to-do – Approvals',
            emailAgent: true,
          };
        }
        return { ...o, actions: newActions };
      })
    );
  }

  function handleConfigureAction(outId, actionIndex) {
    const rawAction = outcomes.find((o) => o.id === outId)?.actions[actionIndex];
    if (!rawAction) return;
    const actionObj =
      typeof rawAction === 'object'
        ? rawAction
        : {
          name: rawAction,
          goesTo: 'The agent assigned to this talent',
          dueIn: '',
          showsIn: 'My to-do – Approvals',
          emailAgent: true,
        };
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
                className="form-control px-3 py-1.5 fs-8"
                placeholder="e.g. View NDA Content"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
              />
            </div>

            {['calendly', 'vimeo'].includes(selectedKind) ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder={selectedType.defaultSecondFieldValue}
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Link */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Link
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder={selectedType.defaultFieldValue}
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox 1: Add the link now */}
                <div className="d-flex align-items-start gap-2 mb-3.5">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="addLinkNow"
                    checked={addLinkNow}
                    onChange={(e) => setAddLinkNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="addLinkNow"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Add the link now
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Otherwise the agent adds it per talent, later
                    </div>
                  </div>
                </div>

                {/* Checkbox 2: Let the talent choose "cannot attend" */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="allowCannotAttend"
                    checked={allowCannotAttend}
                    onChange={(e) => setAllowCannotAttend(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="allowCannotAttend"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Let the talent choose "cannot attend"
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Sends the reason to the assigned agent
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'view_resources' ? (
              <>
                {/* Checkbox: Upload the files now */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="uploadFilesNow"
                    checked={uploadFilesNow}
                    onChange={(e) => setUploadFilesNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="uploadFilesNow"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Upload the files now
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Otherwise the agent uploads them per talent, later
                    </div>
                  </div>
                </div>

                {/* Files Selection - Only visible when "Upload the files now" is checked */}
                {uploadFilesNow && (
                  <div className="mb-4">
                    <label className="form-label text-dark fs-8 mb-1.5" style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>
                      Select Resource File
                    </label>
                    <div className="d-flex align-items-center gap-2">
                      <div
                        className="form-control px-3 py-1.5 d-flex align-items-center justify-content-between flex-grow-1 cursor-pointer bg-white"
                        onClick={() => resourceFileInputRef.current?.click()}
                        style={{
                          borderColor: '#e5e7eb',
                          borderRadius: '6px',
                          fontSize: '13px',
                          cursor: 'pointer',
                          height: '38px',
                        }}
                      >
                        <span className={selectedResourceFile || htmlContent ? 'text-dark fw-medium text-truncate' : 'text-muted'} style={{ fontSize: '13px' }}>
                          {selectedResourceFile ? `📁 ${selectedResourceFile.name}` : (htmlContent ? `📁 ${htmlContent}` : 'Choose Resource File (Folder, PDF, Video, Images)...')}
                        </span>
                        <span className="btn btn-sm btn-light border py-0.5 px-2.5 text-dark fs-9 flex-shrink-0 ms-1.5" style={{ fontSize: '11.5px', borderRadius: '4px', fontWeight: 500 }}>
                          Browse
                        </span>
                      </div>

                      {(selectedResourceFile || htmlContent) && (
                        <button
                          type="button"
                          className="btn btn-light-danger btn-icon flex-shrink-0"
                          title="Clear selected file"
                          onClick={() => {
                            setSelectedResourceFile(null);
                            setHtmlContent('');
                            if (resourceFileInputRef.current) resourceFileInputRef.current.value = '';
                          }}
                          style={{ height: '38px', width: '38px', borderRadius: '6px' }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <input
                      ref={resourceFileInputRef}
                      type="file"
                      className="d-none"
                      onChange={handleResourceFileChange}
                    />
                    <div className="text-muted fs-8 mt-1.5" style={{ fontSize: '12px', color: '#6b7280' }}>
                      Select a resource document, guide, image, or video file to attach to this step.
                    </div>
                  </div>
                )}
              </>
            ) : selectedKind === 'upload_files' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Follow the guide before shooting"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Allowed types */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Allowed types
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Zip · Video · Images · PDF"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox: Require agent approval */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="requireAgentApproval"
                    checked={requireAgentApproval}
                    onChange={(e) => setRequireAgentApproval(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="requireAgentApproval"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Require agent approval
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Approve completes the step, reject reopens the upload
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'complete_quiz' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Answer after the workshop"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Questions */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Questions
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Short · Long · Multiple choice · Single choice · True/False · File upload"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox: Require agent approval */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="requireQuizApproval"
                    checked={requireAgentApproval}
                    onChange={(e) => setRequireAgentApproval(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="requireQuizApproval"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Require agent approval
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Approve completes the step, reject reopens the quiz
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'assign_agent' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Pick the agent who will guide the talent"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox 1: Assign the agent now */}
                <div className="d-flex align-items-start gap-2 mb-3.5">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="assignAgentNow"
                    checked={assignAgentNow}
                    onChange={(e) => setAssignAgentNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="assignAgentNow"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Assign the agent now
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Otherwise the agent is picked per talent, later
                    </div>
                  </div>
                </div>

                {/* Checkbox 2: Ask the assigned agent for details */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="askAgentForDetails"
                    checked={askAgentForDetails}
                    onChange={(e) => setAskAgentForDetails(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="askAgentForDetails"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Ask the assigned agent for details
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Date, time, location and contact are collected from them
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'mark_attendance' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Record attendance after the session"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Outcomes */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Outcomes
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Attend / Not attend — each with its own actions"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>
              </>
            ) : selectedKind === 'agent_approval' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Confirm the homework is acceptable"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Outcomes */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Outcomes
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Approve / Reject — each with its own actions"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox: Also assign an agent */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="alsoAssignAgent"
                    checked={alsoAssignAgent}
                    onChange={(e) => setAlsoAssignAgent(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="alsoAssignAgent"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Also assign an agent
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Optional — routes the decision to a named agent
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'provide_access' ? (
              <>
                {/* Description */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Use these details to log in"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Fields */}
                <div className="mb-4">
                  <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 400 }}>
                    Fields
                  </label>
                  <input
                    type="text"
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder="Name · type · value — add as many as needed"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Checkbox: Assign the values now */}
                <div className="d-flex align-items-start gap-2 mb-4">
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    id="assignValuesNow"
                    checked={assignValuesNow}
                    onChange={(e) => setAssignValuesNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: 0, marginRight: '8px' }}
                  />
                  <div>
                    <label
                      className="form-check-label text-dark fs-8 cursor-pointer mb-0"
                      htmlFor="assignValuesNow"
                      style={{ fontSize: '14px', color: '#1f2937', fontWeight: 400 }}
                    >
                      Assign the values now
                    </label>
                    <div className="text-muted fs-8" style={{ fontSize: '13px', color: '#9ca3af' }}>
                      Otherwise the agent fills them in per talent, later
                    </div>
                  </div>
                </div>
              </>
            ) : selectedKind === 'sign_document' ? (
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
                        className="form-select px-3 py-1.5 fs-8 bg-white"
                        value={selectedDbDocId}
                        onChange={handleSelectDbDoc}
                        style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px', color: '#374151' }}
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
                        className="form-control px-3 py-1.5 fs-8"
                        placeholder="e.g. Standard NDA Document"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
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

                          {dropboxTemplateInfo.status === 'draft' && (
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
                          )}
                        </div>
                      ) : (
                        /* Initial File Selection View */
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="form-control px-3 py-1.5 d-flex align-items-center justify-content-between flex-grow-1 cursor-pointer bg-white"
                            onClick={() => docFileInputRef.current?.click()}
                            style={{
                              borderColor: '#e5e7eb',
                              borderRadius: '6px',
                              fontSize: '13px',
                              cursor: 'pointer',
                              height: '36px',
                            }}
                          >
                            <span className={selectedDocFile ? 'text-dark fw-medium text-truncate' : 'text-muted'} style={{ fontSize: '13px' }}>
                              {selectedDocFile ? `📄 ${selectedDocFile.name}` : 'Choose Document File...'}
                            </span>
                            <span className="btn btn-sm btn-light border py-0.5 px-2 text-dark fs-9 flex-shrink-0 ms-1.5" style={{ fontSize: '11.5px', borderRadius: '4px' }}>
                              Browse
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn px-3 py-1.5 flex-shrink-0 d-flex align-items-center gap-1"
                            disabled={!selectedDocFile}
                            onClick={() => setDropboxEditorOpen(true)}
                            style={{
                              backgroundColor: selectedDocFile ? '#0061fe' : '#e2e8f0',
                              borderColor: selectedDocFile ? '#0061fe' : '#cbd5e1',
                              borderRadius: '6px',
                              fontSize: '13px',
                              fontWeight: 600,
                              color: selectedDocFile ? '#ffffff' : '#94a3b8',
                              cursor: selectedDocFile ? 'pointer' : 'not-allowed',
                              whiteSpace: 'nowrap',
                              height: '36px',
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
                    <div className="d-flex align-items-start gap-2">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="notifyAgentOnSign"
                        checked={notifyAgentOnSign}
                        onChange={(e) => setNotifyAgentOnSign(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', borderRadius: 0, marginRight: '8px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="notifyAgentOnSign"
                          style={{ fontSize: '13.5px' }}
                        >
                          Notify agent once the document is signed
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          Dropbox webhook — no polling
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-2">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="needsAgentApproval"
                        checked={needsAgentApproval}
                        onChange={(e) => setNeedsAgentApproval(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', borderRadius: 0, marginRight: '8px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="needsAgentApproval"
                          style={{ fontSize: '13.5px' }}
                        >
                          Needs agent approval
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          Adds the Approve and Reject actions below
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-2">
                      <input
                        className="form-check-input mt-1"
                        type="checkbox"
                        id="showDocToTalentOnceSigned"
                        checked={showDocToTalentOnceSigned}
                        onChange={(e) => setShowDocToTalentOnceSigned(e.target.checked)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', borderRadius: 0, marginRight: '8px' }}
                      />
                      <div>
                        <label
                          className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0"
                          htmlFor="showDocToTalentOnceSigned"
                          style={{ fontSize: '13.5px' }}
                        >
                          Show the document to the talent once signed
                        </label>
                        <div className="text-muted fs-8" style={{ fontSize: '12px', color: '#9ca3af' }}>
                          The signed copy stays openable in this stage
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
                    className="form-control px-3 py-1.5 fs-8"
                    placeholder={selectedType.defaultFieldValue}
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
                  />
                )}
              </div>
            )}

            {!['calendly', 'vimeo', 'view_resources', 'upload_files', 'complete_quiz', 'assign_agent', 'mark_attendance', 'agent_approval', 'provide_access', 'sign_document'].includes(selectedKind) && selectedType.secondFieldLabel && (
              <div className="mb-4">
                <label className="form-label text-dark fs-8 mb-1" style={{ fontSize: '13px', color: '#374151' }}>
                  {selectedType.secondFieldLabel}
                </label>
                <input
                  type="text"
                  className="form-control px-3 py-1.5 fs-8"
                  placeholder={selectedType.defaultSecondFieldValue}
                  value={secondFieldValue}
                  onChange={(e) => setSecondFieldValue(e.target.value)}
                  style={{ borderColor: '#e5e7eb', borderRadius: '6px', fontSize: '13px', height: '36px' }}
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

            {['provide_access', 'calendly', 'vimeo', 'view_resources', 'complete_quiz', 'assign_agent', 'mark_attendance'].includes(selectedKind) ? (
              <div
                className="border rounded-3 p-3.5"
                style={{
                  borderColor: '#e5e7eb',
                  backgroundColor: '#ffffff',
                  color: '#4b5563',
                  fontSize: '14px',
                  padding: '10px 12px',
                }}
              >
                Display-only step — nothing to resolve. It can still unlock the step after it once the talent opens it.
              </div>
            ) : (
              <>
                <div className="d-flex flex-column gap-3 mb-3">
                  {outcomes.map((out) => (
                    <div
                      key={out.id}
                      className="border rounded-3 p-3 transition-all"
                      style={{
                        borderColor: out.checked ? '#d1d5db' : '#f3f4f6',
                        backgroundColor: out.checked ? '#ffffff' : '#f9fafb',
                        boxShadow: out.checked ? '0 1px 3px rgba(0, 0, 0, 0.04)' : 'none',
                        borderRadius: '10px',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-2">
                          <input
                            className="form-check-input mt-0 me-0 ms-0"
                            type="checkbox"
                            id={`out-${out.id}`}
                            checked={out.checked}
                            onChange={() => toggleOutcome(out.id)}
                            style={{ cursor: 'pointer', width: '17px', height: '17px', borderRadius: 0, flexShrink: 0 }}
                          />
                          <label
                            className="form-check-label fw-bold text-dark fs-8 cursor-pointer mb-0 ms-1"
                            htmlFor={`out-${out.id}`}
                            style={{ fontSize: '14.5px', color: '#111827', marginLeft: '8px' }}
                          >
                            {out.title}
                          </label>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          {out.checked && (
                            <span
                              className="badge fw-normal"
                              style={{
                                backgroundColor: '#eff6ff',
                                color: '#2563eb',
                                fontSize: '11px',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontWeight: 500,
                              }}
                            >
                              {out.actions.length} {out.actions.length === 1 ? 'action' : 'actions'}
                            </span>
                          )}
                          <span
                            className="text-muted fs-8 px-2 py-0.5 rounded"
                            style={{ backgroundColor: '#f3f4f6', color: '#6b7280', fontSize: '12px', fontWeight: 500 }}
                          >
                            then…
                          </span>
                        </div>
                      </div>

                      {out.checked && (
                        <div className="mt-3 d-flex flex-column gap-2">
                          {out.actions.map((act, idx) => {
                            const actName = typeof act === 'object' ? act.name || act.fieldName || '' : act;
                            const kindOptions = ACTION_OPTIONS_PER_KIND[selectedKind] || ACTION_OPTIONS;
                            const currentOptions = kindOptions.includes(actName) || !actName
                              ? kindOptions
                              : [actName, ...kindOptions];

                            return (
                              <div
                                key={idx}
                                className="d-flex align-items-center justify-content-between border rounded-2 px-3 py-1.5"
                                style={{
                                  borderColor: '#e5e7eb',
                                  backgroundColor: '#f9fafb',
                                  height: '42px',
                                  borderRadius: '8px',
                                }}
                              >
                                <div className="d-flex align-items-center gap-2 flex-grow-1 me-3">
                                  <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '14px' }}>→</span>
                                  <select
                                    className="form-select border-0 shadow-none px-2 py-1 fs-8 text-dark bg-transparent"
                                    value={actName}
                                    onChange={(e) => handleUpdateActionName(out.id, idx, e.target.value)}
                                    style={{
                                      fontSize: '13.5px',
                                      color: '#1f2937',
                                      cursor: 'pointer',
                                      fontWeight: 500,
                                      outline: 'none',
                                      appearance: 'none',
                                      WebkitAppearance: 'none',
                                      MozAppearance: 'none',
                                      backgroundImage: 'none',
                                      lineHeight: '1.5',
                                    }}
                                  >
                                    {currentOptions.map((opt, oIdx) => (
                                      <option
                                        key={oIdx}
                                        value={opt}
                                        style={{
                                          padding: '8px 12px',
                                        }}
                                      >
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="d-flex align-items-center gap-3 fs-8 flex-shrink-0">
                                  <span
                                    className="text-primary fw-medium cursor-pointer"
                                    onClick={() => handleConfigureAction(out.id, idx)}
                                    style={{ color: '#0061fe', cursor: 'pointer', fontSize: '13px' }}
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
                              className="fs-8 text-primary cursor-pointer d-inline-flex align-items-center gap-1.5 fw-medium"
                              onClick={() => handleAddAction(out.id)}
                              style={{ color: '#0061fe', cursor: 'pointer', fontSize: '13px' }}
                            >
                              <span style={{ fontSize: '15px', fontWeight: 'bold' }}>+</span> Add action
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
              </>
            )}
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

            <div
              className=" p-3.5"
            >
              <div className="d-flex flex-column gap-2 mb-3">
                {conditions.map((cond) => (
                  <div
                    key={cond.id}
                    className="d-flex align-items-center gap-2 p-2 border rounded-2"
                    style={{
                      borderColor: '',
                      backgroundColor: '',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <input
                        type="text"
                        className="form-control fs-8 py-1.5 px-3"
                        value={cond.property}
                        onChange={(e) => updateCondition(cond.id, 'property', e.target.value)}
                        placeholder="Property"
                        style={{
                          borderColor: '',
                          borderRadius: '6px',
                          fontSize: '13px',
                          backgroundColor: '#ffffff',
                          height: '36px',
                        }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <select
                        className="form-select fs-8 py-1.5 px-3"
                        value={cond.operator}
                        onChange={(e) => updateCondition(cond.id, 'operator', e.target.value)}
                        style={{
                          borderColor: '',
                          borderRadius: '6px',
                          fontSize: '13px',
                          backgroundColor: '#ffffff',
                          height: '36px',
                        }}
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
                        className="form-control fs-8 py-1.5 px-3"
                        value={cond.value}
                        placeholder="Value"
                        onChange={(e) => updateCondition(cond.id, 'value', e.target.value)}
                        style={{
                          borderColor: '',
                          borderRadius: '6px',
                          fontSize: '13px',
                          backgroundColor: '#ffffff',
                          height: '36px',
                        }}
                      />
                    </div>
                    <div className="px-1 text-center">
                      <span
                        className="text-muted cursor-pointer fs-7 px-1"
                        onClick={() => handleRemoveCondition(cond.id)}
                        style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '13px' }}
                        title="Remove condition"
                      >
                        ✕
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <span
                  className="fs-8 text-primary cursor-pointer d-inline-flex align-items-center gap-1.5 fw-medium"
                  onClick={handleAddCondition}
                  style={{ color: '#0061fe', cursor: 'pointer', fontSize: '13px' }}
                >
                  <span style={{ fontSize: '15px', fontWeight: 'bold' }}>+</span> Add condition
                </span>
              </div>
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
              className="border rounded-3 p-4 mb-2"
              style={{
                backgroundColor: '#ffffff',
                borderColor: '#e5e7eb',
                minHeight: '70px',
              }}
            >
              <div className="fw-semibold text-dark fs-7" style={{ fontSize: '14px' }}>
                {title || selectedType.title}
              </div>
              <div className="text-muted fs-8 mt-1" style={{ color: '#9ca3af', fontSize: '12.5px' }}>
                Appears in list order · opens when the step above is complete
              </div>
            </div>
            <div className="text-muted fs-8 mt-2" style={{ color: '#9ca3af', fontSize: '12px' }}>
              Adding, reordering or removing steps never needs an app release — the app builds the screen from this list every time it loads a stage.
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
