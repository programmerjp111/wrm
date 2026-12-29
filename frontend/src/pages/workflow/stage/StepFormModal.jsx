import { useEffect, useState, useRef } from 'react';
import Modal from '../../../components/modals/Modal';
import { toasts } from '../../../utils/toasts';
import RichTextEditor from '../../../components/common/RichTextEditor';
import DropboxSignEmbeddedEditorModal from './DropboxSignEmbeddedEditorModal';


export const STEP_TYPES = [
  // TALENT SIDE
  {
    key: 'view_content',
    actor: 'talent',
    title: 'View Content',
    badge: 'Talent',
    description: 'A title and HTML content the talent reads in the app.',
    defaultTitle: 'View Content',
    defaultOutcomes: [
      {
        id: 'out-view-1',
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
        ],
      },
      {
        id: 'out-sign-appr',
        title: 'Approve document',
        checked: true,
        actions: [
          'Record approval date',
          'Complete the stage — the next stage opens automatically',
        ],
      },
      {
        id: 'out-sign-rej',
        title: 'Reject document',
        checked: true,
        actions: [
          "Capture the agent's reason (required)",
          'Send email with the reason',
          'Reopen this step for the talent',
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
    title: 'Provide Access',
    badge: 'Talent',
    description: 'Credentials or details the agency hands over, as named fields.',
    defaultTitle: 'Portfolio Pad Access',
    defaultSecondFieldValue: 'Use these details to log in to Portfolio Pad',
    defaultOutcomes: [
      {
        id: 'out-acc-1',
        title: 'Talent views credentials',
        checked: true,
        actions: ['Open the next step'],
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
    defaultSecondFieldValue: 'Confirm your profile is complete and photo is uploaded',
    defaultButtonText: 'I have completed this',
    defaultOutcomes: [
      {
        id: 'out-tc-1',
        title: 'Talent confirms',
        checked: true,
        actions: ['Notify the assigned agent to verify', 'Open the next step'],
      },
      {
        id: 'out-tc-2',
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
    defaultSecondFieldValue: 'Pick the session that suits you',
    defaultFieldValue: 'https://calendly.com/...',
    defaultOutcomes: [
      {
        id: 'out-cal-1',
        title: 'Talent books session',
        checked: true,
        actions: ['Record a date', 'Open the next step'],
      },
      {
        id: 'out-cal-2',
        title: 'Talent selects cannot attend',
        checked: true,
        actions: ['Notify the assigned agent', 'Add a task to My to-do'],
      },
    ],
  },
  {
    key: 'vimeo',
    actor: 'talent',
    title: 'Vimeo',
    badge: 'Talent',
    description: 'Hosted video the talent watches in the app.',
    defaultTitle: 'Watch the Orientation',
    defaultSecondFieldValue: 'Watch the full recording',
    defaultFieldValue: 'https://vimeo.com/...',
    defaultOutcomes: [
      {
        id: 'out-vim-1',
        title: 'Talent watches video',
        checked: true,
        actions: ['Record a date', 'Open the next step'],
      },
      {
        id: 'out-vim-2',
        title: 'Talent selects cannot attend',
        checked: true,
        actions: ['Notify the assigned agent'],
      },
    ],
  },
  {
    key: 'view_resources',
    actor: 'talent',
    title: 'View Resources',
    badge: 'Talent',
    description: 'Files or folders the talent can open and keep.',
    defaultTitle: 'Workshop Materials',
    defaultOutcomes: [
      {
        id: 'out-res-1',
        title: 'Talent opens resources',
        checked: true,
        actions: ['Open the next step'],
      },
    ],
  },
  {
    key: 'upload_files',
    actor: 'talent',
    title: 'Upload Files',
    badge: 'Talent',
    description: 'A file request with its own counter and review state.',
    defaultTitle: 'Upload Your Homework',
    defaultSecondFieldValue: 'Follow the guide before shooting your digitals',
    defaultOutcomes: [
      {
        id: 'out-up-1',
        title: 'Talent submits files',
        checked: true,
        actions: ['Notify the assigned agent', 'Add a review task to My to-do'],
      },
      {
        id: 'out-up-2',
        title: 'Agent approves',
        checked: true,
        actions: ['Complete the step', 'Open the next step', 'Store files to the profile'],
      },
      {
        id: 'out-up-3',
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
    defaultSecondFieldValue: 'Answer after completing the workshop',
    defaultOutcomes: [
      {
        id: 'out-qz-1',
        title: 'Talent submits quiz',
        checked: true,
        actions: ['Notify the assigned agent', 'Add a review task to My to-do'],
      },
      {
        id: 'out-qz-2',
        title: 'Agent approves quiz',
        checked: true,
        actions: ['Complete the step', 'Open the next step'],
      },
      {
        id: 'out-qz-3',
        title: 'Agent rejects quiz',
        checked: true,
        actions: ['Send email with quiz score/feedback', 'Reopen the quiz'],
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
    defaultTitle: 'Assign Workshop Agent',
    defaultSecondFieldValue: 'Who runs this session for the talent',
    defaultOutcomes: [
      {
        id: 'out-aa-1',
        title: 'Agent assigned',
        checked: true,
        actions: ['Notify the assigned agent', 'Open the next step'],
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
    defaultSecondFieldValue: 'Record attendance after the session',
    defaultOutcomes: [
      {
        id: 'out-att-1',
        title: 'Talent attended',
        checked: true,
        actions: ['Record attendance date', 'Open the next step', 'Complete the stage'],
      },
      {
        id: 'out-att-2',
        title: 'Talent did not attend',
        checked: true,
        actions: ['Notify the assigned agent', 'Send reminder email', 'Hold the talent in this stage'],
      },
    ],
  },
  {
    key: 'agent_approval',
    actor: 'agent',
    title: 'Agent Approval',
    badge: 'Agent',
    description: 'Approve or reject submissions.',
    defaultTitle: 'Approve Workshop Completion',
    defaultSecondFieldValue: 'Confirm the submission is acceptable',
    defaultOutcomes: [
      {
        id: 'out-ap-1',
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
        id: 'out-ap-2',
        title: 'Reject',
        checked: true,
        actions: [
          "Capture the agent's reason (required)",
          'Send email with the reason',
          'Send push notification with the reason',
          'Return the talent to previous step',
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
    'Record approval date',
    'Send email "NDA approved"',
    'Complete the stage — the next stage opens automatically',
    "Capture the agent's reason (required)",
    'Send email with the reason',
  ],
  provide_access: [
    'Open the next step',
    'Send email with access details',
    'Send push notification',
    'Notify the assigned agent',
    'Complete the stage',
  ],
  talent_confirmation: [
    'Notify the assigned agent to verify',
    'Add an approval task to My to-do',
    'Open the next step',
    'Complete the stage',
    'Send email with the reason',
    'Reopen the checkbox',
    'Send push notification',
  ],
  calendly: [
    'Record a date',
    'Open the next step',
    'Notify the assigned agent',
    'Add a task to My to-do',
    'Send confirmation email',
    'Complete the stage',
  ],
  vimeo: [
    'Record a date',
    'Open the next step',
    'Notify the assigned agent',
    'Complete the stage',
  ],
  view_resources: [
    'Open the next step',
    'Notify the assigned agent',
    'Complete the stage',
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
  complete_quiz: [
    'Notify the assigned agent',
    'Add a review task to My to-do',
    'Complete the step',
    'Open the next step',
    'Store responses to the profile',
    'Send email with quiz score/feedback',
    'Reopen the quiz',
    'Send push notification',
  ],
  assign_agent: [
    'Notify the assigned agent',
    'Add a task to My to-do',
    'Open the next step',
    'Send assignment email',
  ],
  mark_attendance: [
    'Record attendance date',
    'Open the next step',
    'Complete the stage',
    'Send reminder email',
    'Notify the assigned agent',
    'Add a task to My to-do',
    'Send follow-up email',
    'Hold the talent in this stage',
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
    'Return the talent to previous step',
    'Reopen this step for the talent',
  ],
};

const DEFAULT_QUIZ_QUESTIONS = [
  {
    id: 'q-1',
    questionText: 'Have you reviewed the agency guidelines and handbook?',
    answerType: 'true_false',
    options: ['True', 'False'],
    required: true,
  },
];

// --- Reusable Component for Approval & Rejection Actions (Send Email & Send Notification) ---
function ApprovalRejectionActionConfig({
  idPrefix = 'appr-rej',
  approvalSendEmail,
  setApprovalSendEmail,
  approvalEmailTemplateId,
  setApprovalEmailTemplateId,
  approvalSendNotification,
  setApprovalSendNotification,
  approvalNotificationTitle,
  setApprovalNotificationTitle,
  approvalNotificationDescription,
  setApprovalNotificationDescription,
  rejectionSendEmail,
  setRejectionSendEmail,
  rejectionEmailTemplateId,
  setRejectionEmailTemplateId,
  rejectionSendNotification,
  setRejectionSendNotification,
  rejectionNotificationTitle,
  setRejectionNotificationTitle,
  rejectionNotificationDescription,
  setRejectionNotificationDescription,
  emailTemplatesList = [],
}) {
  const selectedApprTmpl = emailTemplatesList.find((t) => String(t.id) === String(approvalEmailTemplateId));
  const selectedRejTmpl = emailTemplatesList.find((t) => String(t.id) === String(rejectionEmailTemplateId));

  return (
    <div className="row g-3">
      {/* APPROVE ACTION COLUMN */}
      <div className="col-md-6">
        <div
          className="h-100 rounded-3 border bg-white d-flex flex-column"
          style={{
            borderColor: '#e2e8f0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden',
          }}
        >
          {/* Header Banner */}
          <div
            className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom"
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
              borderColor: '#dcfce7',
              minHeight: '44px',
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <span
                className="badge rounded-pill"
                style={{
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '11px',
                  padding: '4px 10px',
                  boxShadow: '0 1px 2px rgba(22, 163, 74, 0.25)',
                }}
              >
                ✓ On Approval
              </span>
              <span className="fw-bold text-dark" style={{ fontSize: '13px' }}>
                Approve Actions
              </span>
            </div>
            <span className="fw-medium" style={{ fontSize: '11px', color: '#15803d' }}>
              ● Stage advances
            </span>
          </div>

          {/* Actions Body */}
          <div className="p-3 d-flex flex-column gap-3 flex-grow-1">
            {/* Option 1: Send Email */}
            <div
              className="p-3 rounded-3 border"
              style={{
                borderColor: approvalSendEmail ? '#86efac' : '#e2e8f0',
                backgroundColor: approvalSendEmail ? '#f9fdfa' : '#ffffff',
                boxShadow: approvalSendEmail ? '0 1px 3px rgba(22, 163, 74, 0.08)' : 'none',
                transition: 'all 0.15s ease-in-out',
              }}
            >
              <div className="d-flex align-items-start gap-2">
                <input
                  type="checkbox"
                  id={`${idPrefix}-appr-email`}
                  className="form-check-input mt-1 flex-shrink-0"
                  checked={approvalSendEmail}
                  onChange={(e) => setApprovalSendEmail(e.target.checked)}
                  style={{
                    cursor: 'pointer',
                    width: '18px',
                    height: '18px',
                    borderRadius: '4px',
                    accentColor: '#16a34a',
                  }}
                />
                <div className="flex-grow-1">
                  <label
                    htmlFor={`${idPrefix}-appr-email`}
                    className="form-check-label fw-bold text-dark cursor-pointer mb-0 d-flex align-items-center gap-1"
                    style={{ fontSize: '13px' }}
                  >
                    <span>✉️</span>
                    <span>Send Email</span>
                  </label>
                  <div className="text-muted" style={{ fontSize: '11.5px', marginTop: '2px', lineHeight: '1.3' }}>
                    Send automated email notification to talent upon approval
                  </div>
                </div>
              </div>

              {approvalSendEmail && (
                <div className="mt-3 pt-2 border-top" style={{ borderColor: '#e2e8f0' }}>
                  <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                    Select Email Template <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select bg-white"
                    value={approvalEmailTemplateId}
                    onChange={(e) => setApprovalEmailTemplateId(e.target.value)}
                    style={{
                      borderColor: '#cbd5e1',
                      borderRadius: '6px',
                      height: '38px',
                      fontSize: '12.5px',
                    }}
                  >
                    <option value="">-- Choose email template ({emailTemplatesList.length} available) --</option>
                    {emailTemplatesList.map((tmpl) => (
                      <option key={tmpl.id} value={tmpl.id}>
                        ✉️ {tmpl.title} {tmpl.subject ? `· "${tmpl.subject}"` : ''}
                      </option>
                    ))}
                  </select>
                  {selectedApprTmpl?.subject && (
                    <div className="text-muted mt-2 px-2 py-1 rounded bg-light border d-flex align-items-center gap-2" style={{ fontSize: '11.5px' }}>
                      <span className="badge bg-secondary px-2 py-1" style={{ fontSize: '10px' }}>Subject</span>
                      <span className="text-dark fst-italic text-truncate" title={selectedApprTmpl.subject}>
                        "{selectedApprTmpl.subject}"
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Option 2: Send Notification */}
            <div
              className="p-3 rounded-3 border"
              style={{
                borderColor: approvalSendNotification ? '#86efac' : '#e2e8f0',
                backgroundColor: approvalSendNotification ? '#f9fdfa' : '#ffffff',
                boxShadow: approvalSendNotification ? '0 1px 3px rgba(22, 163, 74, 0.08)' : 'none',
                transition: 'all 0.15s ease-in-out',
              }}
            >
              <div className="d-flex align-items-start gap-2">
                <input
                  type="checkbox"
                  id={`${idPrefix}-appr-notif`}
                  className="form-check-input mt-1 flex-shrink-0"
                  checked={approvalSendNotification}
                  onChange={(e) => setApprovalSendNotification(e.target.checked)}
                  style={{
                    cursor: 'pointer',
                    width: '18px',
                    height: '18px',
                    borderRadius: '4px',
                    accentColor: '#16a34a',
                  }}
                />
                <div className="flex-grow-1">
                  <label
                    htmlFor={`${idPrefix}-appr-notif`}
                    className="form-check-label fw-bold text-dark cursor-pointer mb-0 d-flex align-items-center gap-1"
                    style={{ fontSize: '13px' }}
                  >
                    <span>🔔</span>
                    <span>Send Notification</span>
                  </label>
                  <div className="text-muted" style={{ fontSize: '11.5px', marginTop: '2px', lineHeight: '1.3' }}>
                    Send in-app push or feed alert to talent
                  </div>
                </div>
              </div>

              {approvalSendNotification && (
                <div className="mt-3 pt-2 border-top d-flex flex-column gap-2" style={{ borderColor: '#e2e8f0' }}>
                  <div>
                    <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                      Notification Title
                    </label>
                    <input
                      type="text"
                      className="form-control bg-white px-3"
                      placeholder="e.g. Submission Approved"
                      value={approvalNotificationTitle}
                      onChange={(e) => setApprovalNotificationTitle(e.target.value)}
                      style={{
                        borderColor: '#cbd5e1',
                        borderRadius: '6px',
                        height: '36px',
                        fontSize: '12.5px',
                      }}
                    />
                  </div>
                  <div>
                    <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                      Notification Description
                    </label>
                    <textarea
                      rows={2}
                      className="form-control bg-white px-3 py-2"
                      placeholder="e.g. Your submission has been approved by the agent."
                      value={approvalNotificationDescription}
                      onChange={(e) => setApprovalNotificationDescription(e.target.value)}
                      style={{
                        borderColor: '#cbd5e1',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* REJECT ACTION COLUMN */}
      <div className="col-md-6">
        <div
          className="h-100 rounded-3 border bg-white d-flex flex-column"
          style={{
            borderColor: '#e2e8f0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden',
          }}
        >
          {/* Header Banner */}
          <div
            className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom"
            style={{
              background: 'linear-gradient(135deg, #fef2f2 0%, #fee8e8 100%)',
              borderColor: '#fee2e2',
              minHeight: '44px',
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <span
                className="badge rounded-pill"
                style={{
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '11px',
                  padding: '4px 10px',
                  boxShadow: '0 1px 2px rgba(220, 38, 38, 0.25)',
                }}
              >
                ✕ On Rejection
              </span>
              <span className="fw-bold text-dark" style={{ fontSize: '13px' }}>
                Reject Actions
              </span>
            </div>
            <span className="fw-medium" style={{ fontSize: '11px', color: '#b91c1c' }}>
              ● Reopens step
            </span>
          </div>

          {/* Actions Body */}
          <div className="p-3 d-flex flex-column gap-3 flex-grow-1">
            {/* Option 1: Send Email */}
            <div
              className="p-3 rounded-3 border"
              style={{
                borderColor: rejectionSendEmail ? '#fca5a5' : '#e2e8f0',
                backgroundColor: rejectionSendEmail ? '#fff8f8' : '#ffffff',
                boxShadow: rejectionSendEmail ? '0 1px 3px rgba(220, 38, 38, 0.08)' : 'none',
                transition: 'all 0.15s ease-in-out',
              }}
            >
              <div className="d-flex align-items-start gap-2">
                <input
                  type="checkbox"
                  id={`${idPrefix}-rej-email`}
                  className="form-check-input mt-1 flex-shrink-0"
                  checked={rejectionSendEmail}
                  onChange={(e) => setRejectionSendEmail(e.target.checked)}
                  style={{
                    cursor: 'pointer',
                    width: '18px',
                    height: '18px',
                    borderRadius: '4px',
                    accentColor: '#dc2626',
                  }}
                />
                <div className="flex-grow-1">
                  <label
                    htmlFor={`${idPrefix}-rej-email`}
                    className="form-check-label fw-bold text-dark cursor-pointer mb-0 d-flex align-items-center gap-1"
                    style={{ fontSize: '13px' }}
                  >
                    <span>✉️</span>
                    <span>Send Email</span>
                  </label>
                  <div className="text-muted" style={{ fontSize: '11.5px', marginTop: '2px', lineHeight: '1.3' }}>
                    Send automated email with feedback to talent upon rejection
                  </div>
                </div>
              </div>

              {rejectionSendEmail && (
                <div className="mt-3 pt-2 border-top" style={{ borderColor: '#e2e8f0' }}>
                  <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                    Select Email Template <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select bg-white"
                    value={rejectionEmailTemplateId}
                    onChange={(e) => setRejectionEmailTemplateId(e.target.value)}
                    style={{
                      borderColor: '#cbd5e1',
                      borderRadius: '6px',
                      height: '38px',
                      fontSize: '12.5px',
                    }}
                  >
                    <option value="">-- Choose email template ({emailTemplatesList.length} available) --</option>
                    {emailTemplatesList.map((tmpl) => (
                      <option key={tmpl.id} value={tmpl.id}>
                        ✉️ {tmpl.title} {tmpl.subject ? `· "${tmpl.subject}"` : ''}
                      </option>
                    ))}
                  </select>
                  {selectedRejTmpl?.subject && (
                    <div className="text-muted mt-2 px-2 py-1 rounded bg-light border d-flex align-items-center gap-2" style={{ fontSize: '11.5px' }}>
                      <span className="badge bg-secondary px-2 py-1" style={{ fontSize: '10px' }}>Subject</span>
                      <span className="text-dark fst-italic text-truncate" title={selectedRejTmpl.subject}>
                        "{selectedRejTmpl.subject}"
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Option 2: Send Notification */}
            <div
              className="p-3 rounded-3 border"
              style={{
                borderColor: rejectionSendNotification ? '#fca5a5' : '#e2e8f0',
                backgroundColor: rejectionSendNotification ? '#fff8f8' : '#ffffff',
                boxShadow: rejectionSendNotification ? '0 1px 3px rgba(220, 38, 38, 0.08)' : 'none',
                transition: 'all 0.15s ease-in-out',
              }}
            >
              <div className="d-flex align-items-start gap-2">
                <input
                  type="checkbox"
                  id={`${idPrefix}-rej-notif`}
                  className="form-check-input mt-1 flex-shrink-0"
                  checked={rejectionSendNotification}
                  onChange={(e) => setRejectionSendNotification(e.target.checked)}
                  style={{
                    cursor: 'pointer',
                    width: '18px',
                    height: '18px',
                    borderRadius: '4px',
                    accentColor: '#dc2626',
                  }}
                />
                <div className="flex-grow-1">
                  <label
                    htmlFor={`${idPrefix}-rej-notif`}
                    className="form-check-label fw-bold text-dark cursor-pointer mb-0 d-flex align-items-center gap-1"
                    style={{ fontSize: '13px' }}
                  >
                    <span>🔔</span>
                    <span>Send Notification</span>
                  </label>
                  <div className="text-muted" style={{ fontSize: '11.5px', marginTop: '2px', lineHeight: '1.3' }}>
                    Send in-app alert explaining rejection and required changes
                  </div>
                </div>
              </div>

              {rejectionSendNotification && (
                <div className="mt-3 pt-2 border-top d-flex flex-column gap-2" style={{ borderColor: '#e2e8f0' }}>
                  <div>
                    <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                      Notification Title
                    </label>
                    <input
                      type="text"
                      className="form-control bg-white px-3"
                      placeholder="e.g. Action Required: Submission Rejected"
                      value={rejectionNotificationTitle}
                      onChange={(e) => setRejectionNotificationTitle(e.target.value)}
                      style={{
                        borderColor: '#cbd5e1',
                        borderRadius: '6px',
                        height: '36px',
                        fontSize: '12.5px',
                      }}
                    />
                  </div>
                  <div>
                    <label className="form-label text-dark mb-1 d-block" style={{ fontSize: '12px', fontWeight: 600 }}>
                      Notification Description
                    </label>
                    <textarea
                      rows={2}
                      className="form-control bg-white px-3 py-2"
                      placeholder="e.g. Your submission was rejected. Please review feedback and resubmit."
                      value={rejectionNotificationDescription}
                      onChange={(e) => setRejectionNotificationDescription(e.target.value)}
                      style={{
                        borderColor: '#cbd5e1',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
  const [stepDescription, setStepDescription] = useState('');
  const [confirmationButtonText, setConfirmationButtonText] = useState('I have completed this');

  // Provide access fields
  const [accessFields, setAccessFields] = useState([]);
  const [assignValuesNow, setAssignValuesNow] = useState(false);

  // Calendly & Vimeo
  const [addLinkNow, setAddLinkNow] = useState(true);
  const [allowCannotAttend, setAllowCannotAttend] = useState(false);

  // View resources
  const [uploadFilesNow, setUploadFilesNow] = useState(false);
  const [selectedResourceFile, setSelectedResourceFile] = useState(null);

  // Upload files
  const [allowedFileTypes, setAllowedFileTypes] = useState(['Zip', 'Videos', 'Images', 'PDF']);
  const [requireAgentApproval, setRequireAgentApproval] = useState(true);

  // Complete quiz
  const [quizQuestions, setQuizQuestions] = useState(DEFAULT_QUIZ_QUESTIONS);

  // Assign agent & Agent approval
  const [assignAgentNow, setAssignAgentNow] = useState(false);
  const [assignedAgentId, setAssignedAgentId] = useState('');
  const [alsoAssignAgent, setAlsoAssignAgent] = useState(false);
  const [agentsList, setAgentsList] = useState([]);

  // Dropbox sign document
  const [notifyAgentOnSign, setNotifyAgentOnSign] = useState(true);
  const [needsAgentApproval, setNeedsAgentApproval] = useState(true);
  const [templateName, setTemplateName] = useState('');
  const [selectedDbDocId, setSelectedDbDocId] = useState('');
  const [selectedDocFile, setSelectedDocFile] = useState(null);
  const [dropboxTemplateInfo, setDropboxTemplateInfo] = useState(null);
  const [dbDocs, setDbDocs] = useState([]);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [dropboxEditorOpen, setDropboxEditorOpen] = useState(false);

  // Email templates list
  const [emailTemplatesList, setEmailTemplatesList] = useState([]);

  // Approval & Rejection Actions (Send Email & Send Notification)
  const [approvalSendEmail, setApprovalSendEmail] = useState(false);
  const [approvalEmailTemplateId, setApprovalEmailTemplateId] = useState('');
  const [approvalSendNotification, setApprovalSendNotification] = useState(false);
  const [approvalNotificationTitle, setApprovalNotificationTitle] = useState('Submission Approved');
  const [approvalNotificationDescription, setApprovalNotificationDescription] = useState('Your submission has been approved by the agent.');

  const [rejectionSendEmail, setRejectionSendEmail] = useState(false);
  const [rejectionEmailTemplateId, setRejectionEmailTemplateId] = useState('');
  const [rejectionSendNotification, setRejectionSendNotification] = useState(false);
  const [rejectionNotificationTitle, setRejectionNotificationTitle] = useState('Submission Rejected');
  const [rejectionNotificationDescription, setRejectionNotificationDescription] = useState('Your submission was rejected by the agent. Please review feedback and resubmit.');

  // Outcomes & conditions
  const [outcomes, setOutcomes] = useState([]);
  const [conditions, setConditions] = useState([]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const docFileInputRef = useRef(null);
  const resourceFileInputRef = useRef(null);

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

  async function fetchAgents() {
    try {
      const res = await fetch('/api/agents');
      const data = await res.json();
      if (Array.isArray(data)) {
        setAgentsList(data);
      }
    } catch (err) {
      console.error('Error fetching agents:', err);
    }
  }

  async function fetchEmailTemplates() {
    try {
      const res = await fetch('/api/email-templates');
      const data = await res.json();
      if (Array.isArray(data)) {
        setEmailTemplatesList(data.filter((t) => t.status === 'active' || !t.status));
      }
    } catch (err) {
      console.error('Error fetching email templates:', err);
    }
  }

  useEffect(() => {
    if (open) {
      fetchDbDocs();
      fetchAgents();
      fetchEmailTemplates();
      setSelectedDocFile(null);
      setSelectedResourceFile(null);
      setError('');

      if (mode === 'edit' && initial) {
        const kind = initial.kind || initial.type || 'view_content';
        const typeDef = STEP_TYPES.find((t) => t.key === kind) || STEP_TYPES[0];
        const s = initial.settings || {};

        setSelectedKind(kind);
        setTitle(initial.title || typeDef.defaultTitle);
        setHtmlContent(initial.note || initial.htmlContent || initial.link || '');
        setStepDescription(
          initial.stepDescription || s.stepDescription || initial.secondFieldValue || typeDef.defaultSecondFieldValue || ''
        );
        setConfirmationButtonText(
          initial.confirmationButtonText || s.confirmationButtonText || initial.secondFieldValue || 'I have completed this'
        );

        // Provide Access
        if (Array.isArray(initial.accessFields)) {
          setAccessFields(initial.accessFields);
        } else if (Array.isArray(s.accessFields)) {
          setAccessFields(s.accessFields);
        } else {
          setAccessFields([]);
        }
        setAssignValuesNow(initial.assignValuesNow ?? s.assignValuesNow ?? false);

        // Calendly & Vimeo
        setAddLinkNow(initial.addLinkNow ?? s.addLinkNow ?? true);
        setAllowCannotAttend(initial.allowCannotAttend ?? s.allowCannotAttend ?? false);

        // View resources
        setUploadFilesNow(initial.uploadFilesNow ?? s.uploadFilesNow ?? false);

        // Upload files
        if (Array.isArray(initial.allowedFileTypes) && initial.allowedFileTypes.length > 0) {
          setAllowedFileTypes(initial.allowedFileTypes);
        } else if (Array.isArray(s.allowedFileTypes) && s.allowedFileTypes.length > 0) {
          setAllowedFileTypes(s.allowedFileTypes);
        } else {
          setAllowedFileTypes(['Zip', 'Videos', 'Images', 'PDF']);
        }
        setRequireAgentApproval(
          initial.requireAgentApproval ?? s.requireAgentApproval ?? initial.needsAgentApproval ?? true
        );

        // Complete quiz
        if (Array.isArray(initial.quizQuestions) && initial.quizQuestions.length > 0) {
          setQuizQuestions(initial.quizQuestions);
        } else if (Array.isArray(s.quizQuestions) && s.quizQuestions.length > 0) {
          setQuizQuestions(s.quizQuestions);
        } else {
          setQuizQuestions(DEFAULT_QUIZ_QUESTIONS);
        }

        // Assign agent & Agent approval
        setAssignAgentNow(initial.assignAgentNow ?? s.assignAgentNow ?? false);
        setAssignedAgentId(initial.assignedAgentId || s.assignedAgentId || '');
        setAlsoAssignAgent(initial.alsoAssignAgent ?? s.alsoAssignAgent ?? false);

        // Sign document
        setNotifyAgentOnSign(initial.notifyAgentOnSign ?? s.notifyAgentOnSign ?? true);
        setNeedsAgentApproval(initial.needsAgentApproval ?? s.needsAgentApproval ?? true);
        setTemplateName(initial.templateName || s.templateName || initial.fileName || '');
        setSelectedDbDocId(initial.selectedDbDocId || s.selectedDbDocId || '');

        // Approval & Rejection actions (Send Email & Send Notification)
        setApprovalSendEmail(initial.approvalSendEmail ?? s.approvalSendEmail ?? false);
        setApprovalEmailTemplateId(initial.approvalEmailTemplateId || s.approvalEmailTemplateId || '');
        setApprovalSendNotification(initial.approvalSendNotification ?? s.approvalSendNotification ?? false);
        setApprovalNotificationTitle(initial.approvalNotificationTitle || s.approvalNotificationTitle || 'Submission Approved');
        setApprovalNotificationDescription(
          initial.approvalNotificationDescription || s.approvalNotificationDescription || 'Your submission has been approved by the agent.'
        );

        setRejectionSendEmail(initial.rejectionSendEmail ?? s.rejectionSendEmail ?? false);
        setRejectionEmailTemplateId(initial.rejectionEmailTemplateId || s.rejectionEmailTemplateId || '');
        setRejectionSendNotification(initial.rejectionSendNotification ?? s.rejectionSendNotification ?? false);
        setRejectionNotificationTitle(initial.rejectionNotificationTitle || s.rejectionNotificationTitle || 'Submission Rejected');
        setRejectionNotificationDescription(
          initial.rejectionNotificationDescription || s.rejectionNotificationDescription || 'Your submission was rejected by the agent. Please review feedback and resubmit.'
        );

        setOutcomes(initial.outcomes && initial.outcomes.length > 0 ? initial.outcomes : typeDef.defaultOutcomes);
        setConditions(initial.conditions && initial.conditions.length > 0 ? initial.conditions : INITIAL_CONDITIONS);
      } else {
        // Add Mode
        const firstKind = STEP_TYPES[0];
        setSelectedKind(firstKind.key);
        setTitle(firstKind.defaultTitle);
        setHtmlContent('');
        setStepDescription('');
        setConfirmationButtonText('I have completed this');
        setAccessFields([]);
        setAssignValuesNow(false);
        setAddLinkNow(true);
        setAllowCannotAttend(false);
        setUploadFilesNow(false);
        setAllowedFileTypes(['Zip', 'Videos', 'Images', 'PDF']);
        setRequireAgentApproval(true);
        setQuizQuestions(DEFAULT_QUIZ_QUESTIONS);
        setAssignAgentNow(false);
        setAssignedAgentId('');
        setAlsoAssignAgent(false);
        setNotifyAgentOnSign(true);
        setNeedsAgentApproval(true);
        setTemplateName('');
        setSelectedDbDocId('');

        setApprovalSendEmail(false);
        setApprovalEmailTemplateId('');
        setApprovalSendNotification(false);
        setApprovalNotificationTitle('Submission Approved');
        setApprovalNotificationDescription('Your submission has been approved by the agent.');

        setRejectionSendEmail(false);
        setRejectionEmailTemplateId('');
        setRejectionSendNotification(false);
        setRejectionNotificationTitle('Submission Rejected');
        setRejectionNotificationDescription('Your submission was rejected by the agent. Please review feedback and resubmit.');

        setOutcomes(firstKind.defaultOutcomes);
        setConditions(INITIAL_CONDITIONS);
      }
    }
  }, [open, mode, initial]);

  const selectedType = STEP_TYPES.find((t) => t.key === selectedKind) || STEP_TYPES[0];

  function handleSelectKind(typeObj) {
    setSelectedKind(typeObj.key);
    setSelectedDocFile(null);
    setSelectedResourceFile(null);
    if (mode === 'add' || title === selectedType.defaultTitle) {
      setTitle(typeObj.defaultTitle);
    }
    setStepDescription(typeObj.defaultSecondFieldValue || '');
    if (typeObj.key === 'calendly') {
      setHtmlContent('https://calendly.com/...');
    } else if (typeObj.key === 'vimeo') {
      setHtmlContent('https://vimeo.com/...');
    } else {
      setHtmlContent(typeObj.defaultFieldValue || '');
    }
    setOutcomes(typeObj.defaultOutcomes);
  }

  // --- Provide Access Field Handlers ---
  function handleAddAccessField() {
    setAccessFields((prev) => [
      ...prev,
      {
        id: `f-${Date.now()}`,
        name: '',
        type: 'text',
        value: '',
      },
    ]);
  }

  function handleUpdateAccessField(id, key, val) {
    setAccessFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: val } : f))
    );
  }

  function handleRemoveAccessField(id) {
    setAccessFields((prev) => prev.filter((f) => f.id !== id));
  }

  // --- Allowed File Types for Upload Files ---
  function toggleAllowedFileType(typeStr) {
    setAllowedFileTypes((prev) =>
      prev.includes(typeStr) ? prev.filter((t) => t !== typeStr) : [...prev, typeStr]
    );
  }

  // --- Quiz Question Handlers ---
  function handleAddQuizQuestion() {
    setQuizQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        questionText: '',
        answerType: 'short',
        options: ['Option 1', 'Option 2'],
        required: true,
      },
    ]);
  }

  function handleUpdateQuizQuestion(id, key, val) {
    setQuizQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const updated = { ...q, [key]: val };
        if (key === 'answerType') {
          if ((val === 'multiple_choice' || val === 'single_choice') && (!q.options || q.options.length === 0)) {
            updated.options = ['Option 1', 'Option 2'];
          } else if (val === 'true_false') {
            updated.options = ['True', 'False'];
          }
        }
        return updated;
      })
    );
  }

  function handleRemoveQuizQuestion(id) {
    setQuizQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  function handleAddQuizOption(questionId) {
    setQuizQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const currentOpts = q.options || [];
        return {
          ...q,
          options: [...currentOpts, `Option ${currentOpts.length + 1}`],
        };
      })
    );
  }

  function handleUpdateQuizOption(questionId, optIdx, val) {
    setQuizQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const newOpts = [...(q.options || [])];
        newOpts[optIdx] = val;
        return { ...q, options: newOpts };
      })
    );
  }

  function handleRemoveQuizOption(questionId, optIdx) {
    setQuizQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const newOpts = (q.options || []).filter((_, idx) => idx !== optIdx);
        return { ...q, options: newOpts };
      })
    );
  }

  // --- Dropbox Docs & Files Handlers ---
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
      ...templateResult,
      status: templateResult.status || 'not found',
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

  // --- Dynamic Sign Document Approval Outcome Sync ---
  function handleToggleNeedsAgentApproval(checked) {
    setNeedsAgentApproval(checked);
    if (checked) {
      setOutcomes((prev) => {
        const hasApprove = prev.some((o) => o.id === 'out-sign-appr' || o.title.toLowerCase().includes('approve'));
        const hasReject = prev.some((o) => o.id === 'out-sign-rej' || o.title.toLowerCase().includes('reject'));
        let nextOutcomes = [...prev];
        if (!hasApprove) {
          nextOutcomes.push({
            id: 'out-sign-appr',
            title: 'Approve document',
            checked: true,
            actions: ['Record approval date', 'Complete the stage — the next stage opens automatically'],
          });
        }
        if (!hasReject) {
          nextOutcomes.push({
            id: 'out-sign-rej',
            title: 'Reject document',
            checked: true,
            actions: ["Capture the agent's reason (required)", 'Send email with the reason', 'Reopen this step for the talent'],
          });
        }
        return nextOutcomes;
      });
    } else {
      setOutcomes((prev) =>
        prev.filter((o) => o.id !== 'out-sign-appr' && o.id !== 'out-sign-rej' && !o.title.toLowerCase().includes('approve') && !o.title.toLowerCase().includes('reject'))
      );
    }
  }



  // --- Form Submission ---
  const isSignDocReady =
    selectedKind !== 'sign_document' ||
    (Boolean(dropboxTemplateInfo?.templateId) && dropboxTemplateInfo?.status === 'active');

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Step name is required.');
      return;
    }
    if (!isSignDocReady) {
      setError('Please create/verify a Dropbox Sign template (status must be Active) before saving.');
      return;
    }
    setSubmitting(true);
    try {
      const settings = {
        stepDescription,
        // sign_document
        notifyAgentOnSign,
        needsAgentApproval,
        templateName,
        selectedDbDocId,
        dropboxTemplateId: dropboxTemplateInfo?.templateId || '',
        // provide_access
        accessFields,
        assignValuesNow,
        // talent_confirmation
        confirmationButtonText,
        // calendly & vimeo
        addLinkNow,
        allowCannotAttend,
        // view_resources
        uploadFilesNow,
        selectedResourceFileName: selectedResourceFile ? selectedResourceFile.name : (htmlContent || ''),
        // upload_files
        allowedFileTypes,
        requireAgentApproval,
        // complete_quiz
        quizQuestions,
        quizApprovalNeeded: requireAgentApproval,
        // assign_agent
        assignAgentNow,
        assignedAgentId,
        // agent_approval
        alsoAssignAgent,

        // Approval & Rejection action configs (Send Email & Send Notification)
        approvalSendEmail,
        approvalEmailTemplateId,
        approvalSendNotification,
        approvalNotificationTitle,
        approvalNotificationDescription,

        rejectionSendEmail,
        rejectionEmailTemplateId,
        rejectionSendNotification,
        rejectionNotificationTitle,
        rejectionNotificationDescription,
      };

      // Compile updated outcomes reflecting approval and rejection action settings
      let compiledOutcomes = outcomes && outcomes.length > 0 ? [...outcomes] : [...(selectedType.defaultOutcomes || [])];

      const apprTmpl = emailTemplatesList.find((t) => String(t.id) === String(approvalEmailTemplateId));
      const rejTmpl = emailTemplatesList.find((t) => String(t.id) === String(rejectionEmailTemplateId));

      compiledOutcomes = compiledOutcomes.map((o) => {
        const titleLower = (o.title || '').toLowerCase();
        if (titleLower.includes('approve') || o.id === 'out-sign-appr' || o.id === 'out-ap-1') {
          const acts = ['Record approval date'];
          if (approvalSendEmail) {
            acts.push(apprTmpl ? `Send email "${apprTmpl.title}"` : 'Send email notification');
          }
          if (approvalSendNotification) {
            acts.push(approvalNotificationTitle ? `Send notification "${approvalNotificationTitle}"` : 'Send in-app notification');
          }
          acts.push('Complete the stage — the next stage opens automatically');
          return { ...o, actions: acts };
        }
        if (titleLower.includes('reject') || o.id === 'out-sign-rej' || o.id === 'out-ap-2') {
          const acts = ["Capture the agent's reason (required)"];
          if (rejectionSendEmail) {
            acts.push(rejTmpl ? `Send email "${rejTmpl.title}"` : 'Send email with the reason');
          }
          if (rejectionSendNotification) {
            acts.push(rejectionNotificationTitle ? `Send notification "${rejectionNotificationTitle}"` : 'Send in-app notification');
          }
          acts.push('Return the talent to previous step');
          return { ...o, actions: acts };
        }
        return o;
      });

      let noteValue = htmlContent;
      if (selectedKind === 'provide_access') {
        noteValue = stepDescription || 'Provide access details';
      } else if (selectedKind === 'upload_files') {
        noteValue = allowedFileTypes.join(' · ');
      } else if (selectedKind === 'complete_quiz') {
        noteValue = `${quizQuestions.length} question${quizQuestions.length === 1 ? '' : 's'}`;
      } else if (selectedKind === 'talent_confirmation') {
        noteValue = stepDescription;
      } else if (selectedKind === 'sign_document') {
        noteValue = templateName || htmlContent || 'Dropbox Document';
      }

      await onSubmit({
        kind: selectedKind,
        type: selectedKind,
        title: title.trim(),
        actor: selectedType.actor,
        note: noteValue,
        outcomes: compiledOutcomes,
        conditions,
        settings,
        ...settings,
      });
      toasts.step.saved(mode === 'edit');
    } catch {
      toasts.step.error();
    } finally {
      setSubmitting(false);
    }
  }

  const talentSteps = STEP_TYPES.filter((t) => t.actor === 'talent');
  const agentSteps = STEP_TYPES.filter((t) => t.actor === 'agent');

  const approvalActionProps = {
    approvalSendEmail,
    setApprovalSendEmail,
    approvalEmailTemplateId,
    setApprovalEmailTemplateId,
    approvalSendNotification,
    setApprovalSendNotification,
    approvalNotificationTitle,
    setApprovalNotificationTitle,
    approvalNotificationDescription,
    setApprovalNotificationDescription,
    rejectionSendEmail,
    setRejectionSendEmail,
    rejectionEmailTemplateId,
    setRejectionEmailTemplateId,
    rejectionSendNotification,
    setRejectionSendNotification,
    rejectionNotificationTitle,
    setRejectionNotificationTitle,
    rejectionNotificationDescription,
    setRejectionNotificationDescription,
    emailTemplatesList,
  };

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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={1200}
      disableClose={submitting}
      footer={
        <div className="d-flex align-items-center justify-content-between w-100">
          <div className="text-muted" style={{ fontSize: '12px', color: '#64748b' }}>
            Saved to draft v1.5 · live talent are unaffected until you publish
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-light"
              onClick={onClose}
              disabled={submitting}
              style={{ borderRadius: '8px', fontWeight: 500, padding: '8px 20px', fontSize: '13.5px' }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting || !isSignDocReady}
              title={!isSignDocReady ? 'Create and activate a Dropbox Sign template first' : undefined}
              style={{
                backgroundColor: '#0066fe',
                borderColor: '#0066fe',
                borderRadius: '8px',
                fontWeight: 600,
                padding: '8px 24px',
                fontSize: '13.5px',
                opacity: submitting || !isSignDocReady ? 0.6 : 1,
                cursor: submitting || !isSignDocReady ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Processing…' : mode === 'edit' ? 'Save changes' : 'Add step'}
            </button>
          </div>
        </div>
      }
    >
      {error && <div className="alert alert-danger py-2 mb-4 fs-8 rounded-3">{error}</div>}

      <div
        className="d-flex rounded-3 overflow-hidden border"
        style={{
          height: '670px',
          maxHeight: 'calc(85vh - 70px)',
          borderColor: '#e2e8f0',
          backgroundColor: '#fff',
        }}
      >
        {/* LEFT COLUMN: Step Type Selector */}
        <div
          className="border-end"
          style={{
            width: '300px',
            flexShrink: 0,
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderColor: '#e2e8f0',
            padding: '20px 16px',
          }}
        >
          {/* TALENT SIDE SECTION */}
          <div className="mb-4">
            <div
              className="text-uppercase fw-bold mb-2 px-1"
              style={{ color: '#64748b', letterSpacing: '0.07em', fontSize: '11px' }}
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
                      border: isSelected ? '2px solid #0066fe' : '1px solid #e2e8f0',
                      backgroundColor: isSelected ? '#f0f7ff' : '#ffffff',
                      boxShadow: isSelected ? '0 2px 8px rgba(0, 102, 254, 0.08)' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className={`fs-7 ${isSelected ? 'fw-bold text-primary' : 'fw-semibold text-dark'}`} style={{ fontSize: '13px' }}>
                        {st.title}
                      </span>
                      <span
                        className="badge rounded-pill"
                        style={{
                          backgroundColor: '#e0eeff',
                          color: '#0066fe',
                          fontWeight: 600,
                          padding: '3px 8px',
                          fontSize: '10.5px',
                        }}
                      >
                        {st.badge}
                      </span>
                    </div>
                    <div className="text-muted" style={{ fontSize: '12px', lineHeight: '1.4', color: '#64748b' }}>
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
              className="text-uppercase fw-bold mb-2 px-1 pt-3 border-top"
              style={{ color: '#64748b', letterSpacing: '0.07em', fontSize: '11px', borderColor: '#f1f5f9' }}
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
                      border: isSelected ? '2px solid #0066fe' : '1px solid #e2e8f0',
                      backgroundColor: isSelected ? '#f0f7ff' : '#ffffff',
                      boxShadow: isSelected ? '0 2px 8px rgba(0, 102, 254, 0.08)' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className={`fs-7 ${isSelected ? 'fw-bold text-primary' : 'fw-semibold text-dark'}`} style={{ fontSize: '13px' }}>
                        {st.title}
                      </span>
                      <span
                        className="badge rounded-pill"
                        style={{
                          backgroundColor: '#f1f5f9',
                          color: '#475569',
                          fontWeight: 600,
                          padding: '3px 8px',
                          fontSize: '10.5px',
                        }}
                      >
                        {st.badge}
                      </span>
                    </div>
                    <div className="text-muted" style={{ fontSize: '12px', lineHeight: '1.4', color: '#64748b' }}>
                      {st.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Configuration Form */}
        <div
          className="flex-grow-1"
          style={{
            padding: '28px 36px',
            overflowY: 'auto',
            backgroundColor: '#ffffff',
          }}
        >
          {/* Header Banner for Selected Type */}
          <div className="mb-4 pb-3 border-bottom" style={{ borderColor: '#f1f5f9' }}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h4 className="fw-bold text-dark m-0" style={{ fontSize: '20px' }}>{selectedType.title}</h4>
              <span
                className="badge rounded-pill"
                style={{
                  backgroundColor: selectedType.actor === 'talent' ? '#e0eeff' : '#f1f5f9',
                  color: selectedType.actor === 'talent' ? '#0066fe' : '#475569',
                  fontWeight: 600,
                  padding: '3px 9px',
                  fontSize: '11px',
                }}
              >
                {selectedType.badge}
              </span>
            </div>
            <div className="text-muted" style={{ fontSize: '13px', color: '#64748b', marginTop: '3px' }}>{selectedType.description}</div>
          </div>

          <div>

            {/* 1) STEP NAME (COMMON TO ALL) */}
            <div className="mb-4">
              <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                Step name <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control px-3"
                placeholder={`e.g. ${selectedType.defaultTitle}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
              />
            </div>

            {/* --- SPECIFIC FORM FIELDS PER STEP TYPE --- */}

            {/* 1. VIEW CONTENT */}
            {selectedKind === 'view_content' && (
              <div className="mb-4">
                <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                  HTML Content
                </label>
                <div className="text-muted mb-2" style={{ fontSize: '12px', color: '#64748b' }}>
                  Enter rich formatted text that the talent will read directly inside the app.
                </div>
                <RichTextEditor
                  value={htmlContent}
                  onChange={(html) => setHtmlContent(html)}
                  placeholder="Enter HTML / rich text content here..."
                  height={220}
                />
              </div>
            )}

            {/* 2. SIGN DOCUMENT */}
            {selectedKind === 'sign_document' && (
              <div className="row g-3 mb-4">
                {/* 2) Upload Document (Dropbox Process) */}
                <div className="col-md-6">
                  <div className="h-100 p-3 rounded-3 border d-flex flex-column justify-content-between" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                    <div>
                      <label className="form-label text-dark mb-2 d-flex align-items-center justify-content-between" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600 }}>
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
                        className="form-select px-3 bg-white"
                        value={selectedDbDocId}
                        onChange={handleSelectDbDoc}
                        style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13px', height: '38px', color: '#334155' }}
                      >
                        <option value="">-- Select saved template list ({dbDocs.length}) --</option>
                        {dbDocs.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            📄 {doc.name} ({doc.status || 'draft'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mt-3 text-muted" style={{ fontSize: '12px', color: '#64748b', lineHeight: '1.4' }}>
                      💡 Select an existing document template from the database list to automatically attach it to this step.
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="p-3 rounded-3 border bg-white" style={{ borderColor: '#e2e8f0' }}>
                    <div className="mb-3">
                      <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                        Template Name
                      </label>
                      <input
                        type="text"
                        className="form-control px-3"
                        placeholder="e.g. Standard NDA Document"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                      />
                    </div>

                    <div>
                      <label className="form-label text-dark mb-1 d-flex align-items-center justify-content-between" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600 }}>
                        <span>Upload Document File & Dropbox Sign</span>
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
                        <div
                          className="border rounded-3 p-3 bg-light d-flex align-items-center justify-content-between gap-2"
                          style={{ borderColor: '#e2e8f0' }}
                        >
                          <div className="d-flex align-items-center gap-2 overflow-hidden">
                            <div
                              className="d-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
                              style={{ width: '36px', height: '36px', backgroundColor: '#eff6ff', color: '#0061fe', fontSize: '16px' }}
                            >
                              📄
                            </div>
                            <div className="overflow-hidden">
                              <div className="fw-bold text-dark text-truncate mb-1" style={{ fontSize: '13px' }}>
                                {templateName || (selectedDocFile ? selectedDocFile.name : (dropboxTemplateInfo.fileName || 'Wilhelmina NDA Document'))}
                              </div>
                              <span
                                className="badge rounded-pill text-capitalize px-2 py-1"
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

                          <div className="d-flex align-items-center gap-2 flex-shrink-0">
                            {dropboxTemplateInfo.templateId && (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary px-3 py-1"
                                onClick={() => setDropboxEditorOpen(true)}
                                style={{ backgroundColor: '#0061fe', borderColor: '#0061fe', borderRadius: '6px', fontSize: '12px', fontWeight: 600, height: '34px' }}
                              >
                                ✍️ Edit Template
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline-primary px-3 py-1 d-flex align-items-center gap-1"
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
                              {checkingStatus ? 'Checking...' : '🔍 Check Status'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="form-control px-3 d-flex align-items-center justify-content-between flex-grow-1 cursor-pointer bg-white"
                            onClick={() => docFileInputRef.current?.click()}
                            style={{
                              borderColor: '#cbd5e1',
                              borderRadius: '8px',
                              fontSize: '13px',
                              cursor: 'pointer',
                              height: '38px',
                            }}
                          >
                            <span className={selectedDocFile ? 'text-dark fw-medium text-truncate' : 'text-muted'} style={{ fontSize: '13px' }}>
                              {selectedDocFile ? `📄 ${selectedDocFile.name}` : 'Choose Document File...'}
                            </span>
                            <span className="btn btn-sm btn-light border py-1 px-2 text-dark flex-shrink-0 ms-2" style={{ fontSize: '11.5px', borderRadius: '4px', fontWeight: 500 }}>
                              Browse
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn px-3 flex-shrink-0 d-flex align-items-center gap-1"
                            disabled={!selectedDocFile}
                            onClick={() => setDropboxEditorOpen(true)}
                            style={{
                              backgroundColor: selectedDocFile ? '#0061fe' : '#e2e8f0',
                              borderColor: selectedDocFile ? '#0061fe' : '#cbd5e1',
                              borderRadius: '8px',
                              fontSize: '13px',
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

                {/* Checkboxes: 3) Notify Agent Once Document Signed & 4) Need Agent Approval */}
                <div className="col-12 mt-2">
                  <div className="d-flex flex-column gap-3 mb-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                    <div className="d-flex align-items-start gap-3">
                      <input
                        className="form-check-input mt-1 flex-shrink-0"
                        type="checkbox"
                        id="notifyAgentOnSign"
                        checked={notifyAgentOnSign}
                        onChange={(e) => setNotifyAgentOnSign(e.target.checked)}
                        style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                      />
                      <div>
                        <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="notifyAgentOnSign" style={{ fontSize: '13.5px' }}>
                          Notify Agent Once Document Signed
                        </label>
                        <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          Dropbox webhook triggers notification immediately upon signature completion
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-3 pt-3 border-top" style={{ borderColor: '#edf2f7' }}>
                      <input
                        className="form-check-input mt-1 flex-shrink-0"
                        type="checkbox"
                        id="needsAgentApproval"
                        checked={needsAgentApproval}
                        onChange={(e) => handleToggleNeedsAgentApproval(e.target.checked)}
                        style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                      />
                      <div>
                        <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="needsAgentApproval" style={{ fontSize: '13.5px' }}>
                          Need Agent Approval
                        </label>
                        <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          If selected, includes Approve and Reject actions requiring agent review
                        </div>
                      </div>
                    </div>
                  </div>

                  {needsAgentApproval && (
                    <div className="mb-2">
                      <ApprovalRejectionActionConfig idPrefix="sign-doc" {...approvalActionProps} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. PROVIDE ACCESS */}
            {selectedKind === 'provide_access' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Use these details to log in to Portfolio Pad"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Add Multiple Fields with types with Value */}
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div>
                      <label className="form-label text-dark mb-0" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600 }}>
                        Multiple Access Fields (with types & values)
                      </label>
                      <div className="text-muted" style={{ fontSize: '12px', color: '#64748b' }}>
                        Add as many credentials or details as needed (e.g. Username, Password, URL)
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary px-3 py-1 d-flex align-items-center gap-1"
                      onClick={handleAddAccessField}
                      style={{ borderRadius: '6px', fontSize: '12.5px', fontWeight: 600, height: '32px' }}
                    >
                      <span>+ Add Field</span>
                    </button>
                  </div>

                  <div className="d-flex flex-column gap-2">
                    {accessFields.map((field, fIdx) => (
                      <div
                        key={field.id}
                        className="p-3 border rounded-3 bg-white d-flex align-items-end gap-2"
                        style={{ borderColor: '#e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}
                      >
                        <div className="pb-2 text-center" style={{ width: '28px', flexShrink: 0 }}>
                          <span className="badge rounded-pill bg-light text-muted px-2 py-1" style={{ fontSize: '11px', fontWeight: 600 }}>
                            #{fIdx + 1}
                          </span>
                        </div>

                        <div className="flex-grow-1" style={{ minWidth: '150px' }}>
                          <label className="form-label mb-1 text-muted" style={{ fontSize: '11.5px', fontWeight: 500 }}>Field Name</label>
                          <input
                            type="text"
                            className="form-control px-3"
                            placeholder="e.g. Username, Portal URL"
                            value={field.name}
                            onChange={(e) => handleUpdateAccessField(field.id, 'name', e.target.value)}
                            style={{ borderColor: '#cbd5e1', borderRadius: '6px', height: '36px', fontSize: '13px' }}
                          />
                        </div>

                        <div style={{ width: '130px', flexShrink: 0 }}>
                          <label className="form-label mb-1 text-muted" style={{ fontSize: '11.5px', fontWeight: 500 }}>Type</label>
                          <select
                            className="form-select px-3"
                            value={field.type}
                            onChange={(e) => handleUpdateAccessField(field.id, 'type', e.target.value)}
                            style={{ borderColor: '#cbd5e1', borderRadius: '6px', height: '36px', fontSize: '13px' }}
                          >
                            <option value="text">Text</option>
                            <option value="password">Password</option>
                            <option value="email">Email</option>
                            <option value="url">URL / Link</option>
                            <option value="number">Number</option>
                          </select>
                        </div>

                        <div className="flex-grow-1" style={{ minWidth: '160px' }}>
                          <label className="form-label mb-1 text-muted" style={{ fontSize: '11.5px', fontWeight: 500 }}>Value</label>
                          <input
                            type={field.type === 'password' ? 'password' : 'text'}
                            className="form-control px-3"
                            placeholder={assignValuesNow ? 'Enter value...' : '(Agent assigns per talent later)'}
                            value={field.value}
                            disabled={!assignValuesNow}
                            onChange={(e) => handleUpdateAccessField(field.id, 'value', e.target.value)}
                            style={{
                              borderColor: '#cbd5e1',
                              borderRadius: '6px',
                              height: '36px',
                              fontSize: '13px',
                              backgroundColor: assignValuesNow ? '#ffffff' : '#f8fafc',
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          className="btn btn-icon btn-light-danger btn-sm flex-shrink-0"
                          title="Remove field"
                          onClick={() => handleRemoveAccessField(field.id)}
                          style={{ height: '36px', width: '36px', borderRadius: '6px' }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                    {accessFields.length === 0 && (
                      <div className="text-center p-4 border border-dashed rounded-3 text-muted" style={{ fontSize: '12.5px', borderColor: '#cbd5e1' }}>
                        No fields added yet. Click "+ Add Field" above to add access credentials.
                      </div>
                    )}
                  </div>
                </div>

                {/* 4) Checkbox - Assign Now / Agent Assign it Later */}
                <div className="d-flex align-items-start gap-3 mb-4 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="assignValuesNow"
                    checked={assignValuesNow}
                    onChange={(e) => setAssignValuesNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="assignValuesNow" style={{ fontSize: '13.5px' }}>
                      Assign Now / Agent Assign it Later
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {assignValuesNow
                        ? 'Assigning values now directly in this form template'
                        : 'Agent will fill in the values per talent later when the workflow runs'}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 4. TALENT CONFIRMATION */}
            {selectedKind === 'talent_confirmation' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <textarea
                    rows={3}
                    className="form-control px-3 py-2"
                    placeholder="e.g. Confirm your profile is complete and photo is uploaded"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px' }}
                  />
                  <div className="text-muted mt-1" style={{ fontSize: '12px', color: '#64748b' }}>
                    Explains what external task the talent must confirm they have completed.
                  </div>
                </div>

                {/* 3) Confirmation Button Text */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Confirmation Button Text
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. I have completed this"
                    value={confirmationButtonText}
                    onChange={(e) => setConfirmationButtonText(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                  <div className="text-muted mt-1" style={{ fontSize: '12px', color: '#64748b' }}>
                    Label shown on the confirmation button in the talent app.
                  </div>
                </div>
              </>
            )}

            {/* 5. CALENDLY */}
            {selectedKind === 'calendly' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Pick the seminar session that suits you"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Link */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Calendly Link
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="https://calendly.com/your-org/session"
                    value={htmlContent}
                    disabled={!addLinkNow}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      fontSize: '13.5px',
                      height: '38px',
                      backgroundColor: addLinkNow ? '#ffffff' : '#f8fafc',
                    }}
                  />
                  {!addLinkNow && (
                    <div className="text-primary mt-1" style={{ fontSize: '12px' }}>
                      ℹ️ Link will be added by the assigned agent per talent later.
                    </div>
                  )}
                </div>

                {/* 4) Checkbox - Add Link Now / Agent Add Link Later */}
                <div className="d-flex align-items-start gap-3 mb-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="addCalendlyLinkNow"
                    checked={addLinkNow}
                    onChange={(e) => setAddLinkNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="addCalendlyLinkNow" style={{ fontSize: '13.5px' }}>
                      Add Link Now / Agent Add Link Later
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {addLinkNow
                        ? 'Providing the Calendly link now'
                        : 'Agent will add the personalized Calendly booking link per talent later'}
                    </div>
                  </div>
                </div>

                {/* 5) Check Box - Allow User to Select Not Attend Option */}
                <div className="d-flex align-items-start gap-3 mb-4 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="allowCalendlyCannotAttend"
                    checked={allowCannotAttend}
                    onChange={(e) => setAllowCannotAttend(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="allowCalendlyCannotAttend" style={{ fontSize: '13.5px' }}>
                      Allow User to Select Not Attend Option
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      Allows talent to submit a "Cannot attend" reason directly to their assigned agent
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 6. VIMEO */}
            {selectedKind === 'vimeo' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Watch the full orientation recording"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Link */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Vimeo Link
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="https://vimeo.com/123456789"
                    value={htmlContent}
                    disabled={!addLinkNow}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    style={{
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      fontSize: '13.5px',
                      height: '38px',
                      backgroundColor: addLinkNow ? '#ffffff' : '#f8fafc',
                    }}
                  />
                  {!addLinkNow && (
                    <div className="text-primary mt-1" style={{ fontSize: '12px' }}>
                      ℹ️ Video link will be assigned by the agent per talent later.
                    </div>
                  )}
                </div>

                {/* 4) Checkbox - Add Link Now / Agent Add Link Later */}
                <div className="d-flex align-items-start gap-3 mb-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="addVimeoLinkNow"
                    checked={addLinkNow}
                    onChange={(e) => setAddLinkNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="addVimeoLinkNow" style={{ fontSize: '13.5px' }}>
                      Add Link Now / Agent Add Link Later
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {addLinkNow
                        ? 'Providing the Vimeo link now'
                        : 'Agent will add the video link per talent later'}
                    </div>
                  </div>
                </div>

                {/* 5) Check Box - Allow User to Select Not Attend Option */}
                <div className="d-flex align-items-start gap-3 mb-4 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="allowVimeoCannotAttend"
                    checked={allowCannotAttend}
                    onChange={(e) => setAllowCannotAttend(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="allowVimeoCannotAttend" style={{ fontSize: '13.5px' }}>
                      Allow User to Select Not Attend Option
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      Allows talent to select they cannot attend or complete this video session
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 7. VIEW RESOURCES */}
            {selectedKind === 'view_resources' && (
              <>
                {/* 2) Upload Files (Folder, Images, Videos, PDF) */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Upload Files (Folder, Images, Videos, PDF)
                  </label>

                  <div className="d-flex align-items-center gap-2">
                    <div
                      className={`form-control px-3 d-flex align-items-center justify-content-between flex-grow-1 cursor-pointer ${uploadFilesNow ? 'bg-white' : 'bg-light'}`}
                      onClick={() => {
                        if (!uploadFilesNow) setUploadFilesNow(true);
                        resourceFileInputRef.current?.click();
                      }}
                      style={{
                        borderColor: '#cbd5e1',
                        borderRadius: '8px',
                        fontSize: '13px',
                        cursor: 'pointer',
                        height: '42px',
                      }}
                    >
                      <span className={selectedResourceFile || htmlContent ? 'text-dark fw-medium text-truncate' : 'text-muted'} style={{ fontSize: '13px' }}>
                        {selectedResourceFile ? `📁 ${selectedResourceFile.name}` : (htmlContent ? `📁 ${htmlContent}` : (uploadFilesNow ? 'Select Resource File (Folder, Images, Videos, PDF)...' : 'Choose files to upload now (or check below to let agent upload later)'))}
                      </span>
                      <span className="btn btn-sm btn-light border py-1 px-3 text-dark flex-shrink-0 ms-2" style={{ fontSize: '12px', borderRadius: '6px', fontWeight: 600 }}>
                        Browse Files
                      </span>
                    </div>

                    {(selectedResourceFile || htmlContent) && (
                      <button
                        type="button"
                        className="btn btn-light-danger btn-icon flex-shrink-0"
                        title="Clear file"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedResourceFile(null);
                          setHtmlContent('');
                          if (resourceFileInputRef.current) resourceFileInputRef.current.value = '';
                        }}
                        style={{ height: '42px', width: '42px', borderRadius: '8px' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <input
                    ref={resourceFileInputRef}
                    type="file"
                    className="d-none"
                    onChange={(e) => {
                      setUploadFilesNow(true);
                      handleResourceFileChange(e);
                    }}
                  />
                  <div className="text-muted mt-2" style={{ fontSize: '12px', color: '#64748b' }}>
                    Supported resources: ZIP Folder, Images (PNG/JPG), Videos (MP4), PDF Documents.
                  </div>
                </div>

                {/* 3) Checkbox - Upload Now / Agent Upload Later */}
                <div className="d-flex align-items-start gap-3 mb-4 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="uploadFilesNow"
                    checked={uploadFilesNow}
                    onChange={(e) => setUploadFilesNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="uploadFilesNow" style={{ fontSize: '13.5px' }}>
                      Upload Now / Agent Upload Later
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {uploadFilesNow
                        ? 'Uploading resource files now directly in this form'
                        : 'Agent will upload resource files per talent later'}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 8. UPLOAD FILES */}
            {selectedKind === 'upload_files' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Follow the guide before shooting your digitals"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Allowed Options (Zip, Videos, Images, PDF) */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Allowed Options (Zip, Videos, Images, PDF)
                  </label>
                  <div className="text-muted mb-2" style={{ fontSize: '12px', color: '#64748b' }}>
                    Select which file formats the talent is permitted to submit:
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {[
                      { key: 'Zip', label: 'Zip', icon: '📦' },
                      { key: 'Videos', label: 'Videos', icon: '🎥' },
                      { key: 'Images', label: 'Images', icon: '🖼️' },
                      { key: 'PDF', label: 'PDF', icon: '📄' },
                    ].map((opt) => {
                      const isAllowed = allowedFileTypes.includes(opt.key);
                      return (
                        <div
                          key={opt.key}
                          onClick={() => toggleAllowedFileType(opt.key)}
                          className="d-flex align-items-center gap-2 px-3 py-2 rounded-3 border cursor-pointer transition-all"
                          style={{
                            borderColor: isAllowed ? '#0066fe' : '#e2e8f0',
                            backgroundColor: isAllowed ? '#eff6ff' : '#ffffff',
                            color: isAllowed ? '#0066fe' : '#334155',
                            fontWeight: isAllowed ? 600 : 500,
                            fontSize: '13px',
                            cursor: 'pointer',
                          }}
                        >
                          <span>{opt.icon}</span>
                          <span>{opt.label}</span>
                          <span
                            className="badge rounded-pill ms-1"
                            style={{
                              backgroundColor: isAllowed ? '#0066fe' : '#f1f5f9',
                              color: isAllowed ? '#ffffff' : '#64748b',
                              fontSize: '10px',
                              padding: '2px 7px',
                            }}
                          >
                            {isAllowed ? '✓ Allowed' : 'Disabled'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4) Checkbox - Require Agent Approval */}
                <div className="mb-4">
                  <div className="d-flex align-items-start gap-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                    <input
                      className="form-check-input mt-1 flex-shrink-0"
                      type="checkbox"
                      id="requireUploadApproval"
                      checked={requireAgentApproval}
                      onChange={(e) => setRequireAgentApproval(e.target.checked)}
                      style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                    />
                    <div>
                      <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="requireUploadApproval" style={{ fontSize: '13.5px' }}>
                        Require Agent Approval
                      </label>
                      <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        Approve completes the step, reject reopens the upload for talent to reshoot / re-upload
                      </div>
                    </div>
                  </div>

                  {requireAgentApproval && (
                    <div className="mt-3">
                      <ApprovalRejectionActionConfig idPrefix="upload-files" {...approvalActionProps} />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 9. COMPLETE QUIZ */}
            {selectedKind === 'complete_quiz' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Answer these questions after completing the workshop"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Add Questions (Short, Long, Multiple Choice, Single Choice, True / False, File Upload) */}
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div>
                      <label className="form-label text-dark mb-0" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600 }}>
                        Quiz Questions ({quizQuestions.length})
                      </label>
                      <div className="text-muted" style={{ fontSize: '12px', color: '#64748b' }}>
                        Answer types: Short, Long, Multiple Choice, Single Choice, True / False, File Upload
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary px-3 py-1 d-flex align-items-center gap-1"
                      onClick={handleAddQuizQuestion}
                      style={{ borderRadius: '6px', fontSize: '12.5px', fontWeight: 600, height: '32px' }}
                    >
                      <span>+ Add Question</span>
                    </button>
                  </div>

                  <div className="d-flex flex-column gap-3">
                    {quizQuestions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-3 border rounded-3 bg-white"
                        style={{ borderColor: '#e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}
                      >
                        <div className="d-flex align-items-center justify-content-between mb-3">
                          <div className="d-flex align-items-center gap-2">
                            <span className="badge rounded-pill bg-primary px-2 py-1 text-white" style={{ fontSize: '11px', fontWeight: 600 }}>
                              Q{qIdx + 1}
                            </span>
                            <span className="fw-bold text-dark" style={{ fontSize: '13.5px' }}>
                              Question #{qIdx + 1}
                            </span>
                          </div>

                          <div className="d-flex align-items-center gap-2">
                            <select
                              className="form-select form-select-sm py-1 px-3"
                              value={q.answerType}
                              onChange={(e) => handleUpdateQuizQuestion(q.id, 'answerType', e.target.value)}
                              style={{ width: '170px', borderRadius: '6px', borderColor: '#cbd5e1', height: '34px', fontSize: '12.5px' }}
                            >
                              <option value="short">✏️ Short Answer</option>
                              <option value="long">📝 Long Answer</option>
                              <option value="multiple_choice">☑️ Multiple Choice</option>
                              <option value="single_choice">🔘 Single Choice</option>
                              <option value="true_false">⚖️ True / False</option>
                              <option value="file_upload">📎 File Upload</option>
                            </select>

                            <button
                              type="button"
                              className="btn btn-icon btn-light-danger btn-sm"
                              title="Delete question"
                              onClick={() => handleRemoveQuizQuestion(q.id)}
                              style={{ height: '34px', width: '34px', borderRadius: '6px' }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {/* Question Text */}
                        <div className="mb-3">
                          <input
                            type="text"
                            className="form-control px-3"
                            placeholder="Type question prompt here..."
                            value={q.questionText}
                            onChange={(e) => handleUpdateQuizQuestion(q.id, 'questionText', e.target.value)}
                            style={{ borderColor: '#cbd5e1', borderRadius: '6px', fontSize: '13.5px', height: '38px' }}
                          />
                        </div>

                        {/* Choice Options for Multiple & Single Choice */}
                        {(q.answerType === 'multiple_choice' || q.answerType === 'single_choice') && (
                          <div className="p-3 rounded-2 border mb-3" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                            <div className="d-flex align-items-center justify-content-between mb-2">
                              <span className="fw-bold text-uppercase text-muted" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>
                                Choices ({q.answerType === 'multiple_choice' ? 'Checkboxes' : 'Radio'}):
                              </span>
                              <span
                                className="text-primary cursor-pointer fw-semibold"
                                onClick={() => handleAddQuizOption(q.id)}
                                style={{ fontSize: '12px', cursor: 'pointer' }}
                              >
                                + Add Option
                              </span>
                            </div>
                            <div className="d-flex flex-column gap-2">
                              {(q.options || []).map((opt, optIdx) => (
                                <div key={optIdx} className="d-flex align-items-center gap-2">
                                  <span className="text-muted" style={{ fontSize: '12px' }}>{q.answerType === 'multiple_choice' ? '☑' : '🔘'}</span>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm px-3 bg-white"
                                    value={opt}
                                    placeholder={`Option ${optIdx + 1}`}
                                    onChange={(e) => handleUpdateQuizOption(q.id, optIdx, e.target.value)}
                                    style={{ borderColor: '#cbd5e1', borderRadius: '6px', height: '32px', fontSize: '12.5px' }}
                                  />
                                  <span
                                    className="text-muted cursor-pointer px-1"
                                    onClick={() => handleRemoveQuizOption(q.id, optIdx)}
                                    title="Remove option"
                                    style={{ fontSize: '14px', cursor: 'pointer' }}
                                  >
                                    ✕
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* True / False Preview */}
                        {q.answerType === 'true_false' && (
                          <div className="d-flex align-items-center gap-2 mb-3 text-muted" style={{ fontSize: '12px' }}>
                            <span className="badge bg-light text-dark border px-2 py-1">True</span>
                            <span className="badge bg-light text-dark border px-2 py-1">False</span>
                            <span className="text-muted ms-1" style={{ fontSize: '11.5px' }}>(Talent selects True or False)</span>
                          </div>
                        )}

                        {/* File Upload Preview */}
                        {q.answerType === 'file_upload' && (
                          <div className="mb-3 p-3 border border-dashed rounded text-muted" style={{ fontSize: '12px', backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }}>
                            📎 Talent will be prompted to upload a file (document/media) as the answer.
                          </div>
                        )}

                        {/* Question Required Toggle */}
                        <div className="d-flex align-items-center gap-2 pt-1">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id={`req-${q.id}`}
                            checked={q.required}
                            onChange={(e) => handleUpdateQuizQuestion(q.id, 'required', e.target.checked)}
                            style={{ cursor: 'pointer', width: '16px', height: '16px', borderRadius: '4px' }}
                          />
                          <label className="form-check-label text-muted cursor-pointer" htmlFor={`req-${q.id}`} style={{ fontSize: '12.5px' }}>
                            Required response
                          </label>
                        </div>
                      </div>
                    ))}

                    {quizQuestions.length === 0 && (
                      <div className="text-center p-4 border border-dashed rounded-3 text-muted" style={{ fontSize: '12.5px', borderColor: '#cbd5e1' }}>
                        No questions added yet. Click "+ Add Question" above to build the quiz.
                      </div>
                    )}
                  </div>
                </div>

                {/* 4) Check Box - Agent Approval Needed */}
                <div className="mb-4">
                  <div className="d-flex align-items-start gap-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                    <input
                      className="form-check-input mt-1 flex-shrink-0"
                      type="checkbox"
                      id="requireQuizApproval"
                      checked={requireAgentApproval}
                      onChange={(e) => setRequireAgentApproval(e.target.checked)}
                      style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                    />
                    <div>
                      <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="requireQuizApproval" style={{ fontSize: '13.5px' }}>
                        Agent Approval Needed
                      </label>
                      <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        Agent must review quiz answers; approve completes the step, reject reopens the quiz
                      </div>
                    </div>
                  </div>

                  {requireAgentApproval && (
                    <div className="mt-3">
                      <ApprovalRejectionActionConfig idPrefix="complete-quiz" {...approvalActionProps} />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 10. ASSIGN AGENT */}
            {selectedKind === 'assign_agent' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Pick the agent who will guide the talent"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Check box - Assign Agent Now or Assign Later */}
                <div className="d-flex align-items-start gap-3 mb-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="assignAgentNow"
                    checked={assignAgentNow}
                    onChange={(e) => setAssignAgentNow(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="assignAgentNow" style={{ fontSize: '13.5px' }}>
                      Assign Agent Now or Assign Later
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {assignAgentNow
                        ? 'Select a specific agent now from the dropdown below'
                        : 'Agent will be assigned per talent later when the stage is activated'}
                    </div>
                  </div>
                </div>

                {assignAgentNow && (
                  <div className="mb-4 p-3 border rounded-3 bg-white" style={{ borderColor: '#e2e8f0' }}>
                    <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                      Select Assigned Agent
                    </label>
                    <select
                      className="form-select px-3"
                      value={assignedAgentId}
                      onChange={(e) => setAssignedAgentId(e.target.value)}
                      style={{ borderColor: '#cbd5e1', borderRadius: '8px', height: '38px', fontSize: '13.5px' }}
                    >
                      <option value="">-- Choose agent ({agentsList.length} available) --</option>
                      {agentsList.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          👤 {ag.first_name} {ag.last_name} ({ag.email}) {ag.duty?.name ? `· ${ag.duty.name}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            {/* 11. MARK ATTENDANCE */}
            {selectedKind === 'mark_attendance' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Record attendance after the session"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Attend / Not Attend */}
                <div className="mb-4 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <div className="fw-bold text-dark mb-1" style={{ fontSize: '14px' }}>
                    Attend / Not Attend Outcomes
                  </div>
                  <div className="text-muted mb-3" style={{ fontSize: '12px', color: '#64748b' }}>
                    This agent step provides two distinct outcomes. Configure their automated actions below:
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-white" style={{ borderColor: '#bbf7d0', borderLeft: '4px solid #16a34a' }}>
                        <div className="fw-bold text-success mb-1" style={{ fontSize: '13.5px' }}>🟢 Attended</div>
                        <div className="text-muted" style={{ fontSize: '12px', lineHeight: '1.4' }}>
                          Triggers completion, dates recorded, and advances workflow to the next step.
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-white" style={{ borderColor: '#fecaca', borderLeft: '4px solid #dc2626' }}>
                        <div className="fw-bold text-danger mb-1" style={{ fontSize: '13.5px' }}>🔴 Not Attend / Absent</div>
                        <div className="text-muted" style={{ fontSize: '12px', lineHeight: '1.4' }}>
                          Notifies the agent, sends reminder email, or holds talent in this stage.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 12. AGENT APPROVAL */}
            {selectedKind === 'agent_approval' && (
              <>
                {/* 2) Description */}
                <div className="mb-4">
                  <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-control px-3"
                    placeholder="e.g. Confirm the homework is acceptable"
                    value={stepDescription}
                    onChange={(e) => setStepDescription(e.target.value)}
                    style={{ borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '13.5px', height: '38px' }}
                  />
                </div>

                {/* 3) Approve / Reject Option with Actions */}
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <label className="form-label text-dark mb-0" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600 }}>
                      Approve & Reject Actions (Email & Notification)
                    </label>
                  </div>
                  <div className="text-muted mb-3" style={{ fontSize: '12px', color: '#64748b' }}>
                    Configure automated notifications and emails triggered when the agent reviews this step:
                  </div>

                  <ApprovalRejectionActionConfig idPrefix="agent-approval" {...approvalActionProps} />
                </div>

                {/* 4) Optional - Assign Agent */}
                <div className="d-flex align-items-start gap-3 mb-3 p-3 rounded-3 border" style={{ borderColor: '#e2e8f0', backgroundColor: '#f8fafc' }}>
                  <input
                    className="form-check-input mt-1 flex-shrink-0"
                    type="checkbox"
                    id="alsoAssignAgent"
                    checked={alsoAssignAgent}
                    onChange={(e) => setAlsoAssignAgent(e.target.checked)}
                    style={{ cursor: 'pointer', width: '18px', height: '18px', borderRadius: '4px' }}
                  />
                  <div>
                    <label className="form-check-label fw-bold text-dark cursor-pointer mb-0" htmlFor="alsoAssignAgent" style={{ fontSize: '13.5px' }}>
                      Optional - Assign Agent
                    </label>
                    <div className="text-muted" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      Routes this approval decision directly to a named agent
                    </div>
                  </div>
                </div>

                {alsoAssignAgent && (
                  <div className="mb-4 p-3 border rounded-3 bg-white" style={{ borderColor: '#e2e8f0' }}>
                    <label className="form-label text-dark mb-1" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, display: 'block' }}>
                      Select Approving Agent
                    </label>
                    <select
                      className="form-select px-3"
                      value={assignedAgentId}
                      onChange={(e) => setAssignedAgentId(e.target.value)}
                      style={{ borderColor: '#cbd5e1', borderRadius: '8px', height: '38px', fontSize: '13.5px' }}
                    >
                      <option value="">-- Choose agent ({agentsList.length} available) --</option>
                      {agentsList.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          👤 {ag.first_name} {ag.last_name} ({ag.email}) {ag.duty?.name ? `· ${ag.duty.name}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <DropboxSignEmbeddedEditorModal
        open={dropboxEditorOpen}
        fileName={templateName || (selectedDocFile ? selectedDocFile.name : (title || 'Wilhelmina NDA Document'))}
        docFile={selectedDocFile}
        existingDocId={dropboxTemplateInfo?.docId || selectedDbDocId || null}
        existingTemplateId={dropboxTemplateInfo?.templateId || null}
        onClose={() => setDropboxEditorOpen(false)}
        onSaveTemplate={handleSaveDropboxTemplate}
      />
    </Modal>
  );
}
