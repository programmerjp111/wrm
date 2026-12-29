import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { toasts } from '../../utils/toasts';
import { talentFullName } from '../../utils/talent';

function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function normalizeFields(list = []) {
  return (Array.isArray(list) ? list : [])
    .filter((f) => !/^contact$/i.test(String(f?.name || '').trim()))
    .map((f, idx) => ({
      id: f.id || `f-${idx + 1}`,
      name: f.name || `Field ${idx + 1}`,
      type: f.type || 'text',
      value: f.value != null ? String(f.value) : '',
    }));
}

function fieldInputType(field) {
  const name = String(field.name || '').toLowerCase();
  const type = String(field.type || 'text').toLowerCase();
  if (/date.*time|datetime/.test(name)) return 'datetime-local';
  if (type === 'password') return 'password';
  if (type === 'email') return 'email';
  if (type === 'url') return 'url';
  if (type === 'number') return 'number';
  return 'text';
}

export default function AdminActionModal({
  open,
  record,
  talentId,
  actionType = null,
  onClose,
  onSaved,
}) {
  const { auth } = useAuth();
  const user = auth?.user;
  const stepType = record?.step_type || record?.step?.type || record?.metadata?.step_type || null;
  const actor = record?.metadata?.actor || record?.step?.actor || (stepType === 'agent_approval' || stepType === 'mark_attendance' || stepType === 'assign_agent' ? 'agent' : 'talent');
  const settings = {
    ...(parseJson(record?.step?.settings, {}) || {}),
    ...(parseJson(record?.metadata?.settings, {}) || {}),
    ...(parseJson(record?.settings, {}) || {}),
  };

  const rawAction = actionType
    || record?.action_type
    || (stepType === 'provide_access' ? 'provide_info'
      : stepType === 'view_resources' ? 'upload_document'
      : stepType === 'assign_agent' ? 'assign_agent'
      : stepType === 'mark_attendance' ? 'mark_attendance'
      : 'complete_agent_step');
  const resolvedAction = rawAction === 'review_approval' ? 'complete_agent_step' : rawAction;

  const [fields, setFields] = useState([]);
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState('Resource');
  const [completeAfterUpload, setCompleteAfterUpload] = useState(true);
  const [agents, setAgents] = useState([]);
  const [assignedAgentId, setAssignedAgentId] = useState('');
  const [notes, setNotes] = useState('');
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attended, setAttended] = useState(true);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const existingAttachments = Array.isArray(record?.metadata?.attachments)
    ? record.metadata.attachments
    : (Array.isArray(record?.admin_files) ? record.admin_files : []);

  useEffect(() => {
    if (!open || !record) return;
    setError('');
    setFiles([]);
    setCategory(record?.metadata?.admin_document_category || 'Resource');
    setCompleteAfterUpload(true);
    setAssignedAgentId(record?.metadata?.assigned_agent_id ? String(record.metadata.assigned_agent_id) : '');
    setNotes(record?.metadata?.admin_notes || '');
    setRecordDate((record?.metadata?.recorded_date || new Date().toISOString().slice(0, 10)));
    setAttended(true);
    setReason('');

    const existingFields =
      (Array.isArray(record?.submission_data?.accessFields) && record.submission_data.accessFields.length > 0 && record.submission_data.accessFields) ||
      (Array.isArray(record?.metadata?.accessFields) && record.metadata.accessFields.length > 0 && record.metadata.accessFields) ||
      (Array.isArray(settings.accessFields) && settings.accessFields) ||
      [];
    const normalized = normalizeFields(existingFields);
    setFields(normalized.length > 0 ? normalized : [
      { id: 'f1', name: 'Date & Time', type: 'text', value: '' },
      { id: 'f2', name: 'Location', type: 'text', value: '' },
    ]);

    if (resolvedAction === 'assign_agent') {
      fetch('/api/agents')
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => setAgents(Array.isArray(rows) ? rows : []))
        .catch(() => setAgents([]));
    }
  }, [open, record, resolvedAction]);

  function reviewerPayload() {
    const name = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email : 'Agent';
    return {
      actor_id: user?.id || null,
      actor_name: name,
      actor_role: user?.type || 'agent',
    };
  }

  function updateFieldValue(idx, value) {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, value } : f)));
  }

  async function handleSubmit() {
    if (!record || !talentId) return;
    setError('');

    if (resolvedAction === 'provide_info') {
      const missing = fields.filter((f) => !String(f.value || '').trim());
      if (missing.length > 0) {
        setError(`Please fill in: ${missing.map((f) => f.name).join(', ')}.`);
        return;
      }
    }
    if (resolvedAction === 'upload_document' && files.length === 0) {
      setError('Please choose at least one file to upload.');
      return;
    }
    if (resolvedAction === 'assign_agent') {
      if (!assignedAgentId && !notes.trim()) {
        setError('Select an agent or enter the required details.');
        return;
      }
      if (settings.askDetails && !notes.trim()) {
        setError('Please enter the session details for the talent.');
        return;
      }
    }
    if (resolvedAction === 'mark_attendance' && !attended && !reason.trim()) {
      setError('Please explain why the talent did not attend.');
      return;
    }

    setSubmitting(true);
    try {
      const reviewer = reviewerPayload();
      let res;
      let url;

      if (resolvedAction === 'provide_info') {
        url = `/api/talents/${talentId}/records/${record.id}/provide-access`;
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_fields: fields,
            provided_by: reviewer.actor_id,
            provided_by_name: reviewer.actor_name,
            provided_by_role: reviewer.actor_role,
          }),
        });
      } else if (resolvedAction === 'upload_document') {
        url = `/api/talents/${talentId}/records/${record.id}/resource-files`;
        const fd = new FormData();
        files.forEach((f) => fd.append('files', f));
        fd.append('category', category);
        fd.append('complete', completeAfterUpload ? 'true' : 'false');
        fd.append('actor_id', reviewer.actor_id || '');
        fd.append('actor_name', reviewer.actor_name);
        fd.append('actor_role', reviewer.actor_role);
        if (notes.trim()) fd.append('notes', notes.trim());
        res = await fetch(url, { method: 'POST', body: fd });
      } else if (resolvedAction === 'complete_agent_step' && stepType === 'view_resources' && files.length > 0) {
        url = `/api/talents/${talentId}/records/${record.id}/resource-files`;
        const fd = new FormData();
        files.forEach((f) => fd.append('files', f));
        fd.append('category', category);
        fd.append('complete', 'true');
        fd.append('actor_id', reviewer.actor_id || '');
        fd.append('actor_name', reviewer.actor_name);
        fd.append('actor_role', reviewer.actor_role);
        if (notes.trim()) fd.append('notes', notes.trim());
        res = await fetch(url, { method: 'POST', body: fd });
      } else {
        url = `/api/talents/${talentId}/records/${record.id}/admin-action`;
        let payload;
        if (resolvedAction === 'assign_agent') {
          payload = {
            action: 'complete',
            action_type: 'assign_agent',
            decision: 'complete',
            assigned_agent_id: assignedAgentId ? Number(assignedAgentId) : null,
            notes: notes.trim() || null,
            date: recordDate || null,
          };
        } else if (resolvedAction === 'mark_attendance') {
          payload = {
            action: attended ? 'complete' : 'reject',
            action_type: 'mark_attendance',
            decision: attended ? 'attended' : 'not_attended',
            notes: notes.trim() || null,
            rejection_reason: attended ? null : reason.trim(),
            date: recordDate || null,
          };
        } else {
          const fieldsPayload = fields
            .filter((f) => String(f.value || '').trim())
            .map((f) => ({ ...f, value: String(f.value).trim() }));
          payload = {
            action: 'complete',
            action_type: stepType === 'mark_attendance' ? 'mark_attendance' : (stepType === 'assign_agent' ? 'assign_agent' : 'complete_agent_step'),
            decision: 'complete',
            notes: notes.trim() || null,
            date: recordDate || null,
            fields: fieldsPayload,
          };
        }
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, ...reviewer }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to complete action.');

      if (resolvedAction === 'provide_info') {
        toasts.success('Information saved and sent to talent.');
      } else if (resolvedAction === 'upload_document') {
        toasts.success('Document(s) uploaded and shared with talent.');
      } else if (resolvedAction === 'mark_attendance') {
        toasts.success(attended ? 'Marked as attended.' : 'Marked as not attended.');
      } else if (resolvedAction === 'assign_agent') {
        toasts.success('Agent / details recorded.');
      } else {
        toasts.success('Step completed.');
      }

      if (onSaved) onSaved(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Action failed.');
      toasts.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const title = record
    ? `${resolvedAction === 'provide_info' ? 'Provide Information'
      : resolvedAction === 'upload_document' ? 'Upload Document'
      : resolvedAction === 'assign_agent' ? 'Assign Agent / Record Details'
      : resolvedAction === 'mark_attendance' ? 'Mark Attendance'
      : 'Complete Step'}: ${record.title}`
    : 'Admin Action';

  const talentName = record?.talent ? talentFullName(record.talent, '') : (record?.talent_name || null);
  const stageName = record?.stage?.name || record?.stage_name || record?.metadata?.stage_name || null;

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title={title}
      width={620}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-light me-auto" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting
              ? 'Saving…'
              : resolvedAction === 'provide_info' ? 'Save & Send to Talent'
              : resolvedAction === 'upload_document' ? (completeAfterUpload ? 'Upload & Complete' : 'Upload Documents')
              : resolvedAction === 'mark_attendance' ? (attended ? 'Mark Attended' : 'Mark Not Attended')
              : resolvedAction === 'assign_agent' ? 'Save & Notify Talent'
              : 'Mark Complete'}
          </button>
        </>
      }
    >
      {record && (
        <div className="d-flex flex-column gap-4">
          {error && <div className="alert alert-danger py-2 px-3 fs-7 mb-0">{error}</div>}

          <div className="p-3 rounded border bg-light">
            <div className="fw-bold text-dark">{talentName || 'Talent'}</div>
            <div className="text-muted fs-8">
              {stageName || 'Stage'}
              {' · '}
              <span className="text-capitalize">{String(stepType || '').replace(/_/g, ' ')}</span>
            </div>
            <div className="d-flex align-items-center gap-2 mt-2 flex-wrap">
              <Badge tone="primary">{String(actor) === 'agent' ? 'Admin / Agent Action' : 'Talent Step'}</Badge>
              <Badge tone={record.approval_status === 'approved' ? 'success' : record.approval_status === 'rejected' ? 'danger' : 'warning'}>
                {String(record.approval_status || 'pending').replace(/_/g, ' ')}
              </Badge>
            </div>
            {record.description && (
              <div
                className="text-muted fs-8 mt-2"
                dangerouslySetInnerHTML={{ __html: record.description }}
              />
            )}
          </div>

          {resolvedAction === 'provide_info' && (
            <div className="d-flex flex-column gap-3">
              <div className="alert alert-info py-2 px-3 fs-7 mb-0">
                Enter the details the talent needs. Required fields are validated before saving.
              </div>
              {fields.map((field, idx) => {
                const isTextarea = /location|address|notes|description|details/i.test(field.name || '');
                return (
                  <div key={field.id || idx}>
                    <label className="form-label fs-7 fw-semibold text-dark">{field.name}</label>
                    {isTextarea ? (
                      <textarea
                        rows={3}
                        className="form-control form-control-sm"
                        value={field.value}
                        onChange={(e) => updateFieldValue(idx, e.target.value)}
                        placeholder={`Enter ${field.name}`}
                      />
                    ) : (
                      <input
                        type={fieldInputType(field)}
                        className="form-control form-control-sm"
                        value={field.value}
                        onChange={(e) => updateFieldValue(idx, e.target.value)}
                        placeholder={`Enter ${field.name}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {resolvedAction === 'upload_document' && (
            <div className="d-flex flex-column gap-3">
              {existingAttachments.length > 0 && (
                <div>
                  <div className="fw-semibold fs-7 mb-2">Files Already Shared With Talent</div>
                  <div className="d-flex flex-column gap-2">
                    {existingAttachments.map((f, idx) => (
                      <div key={f.id || idx} className="p-2 px-3 rounded border bg-light fs-7 d-flex justify-content-between align-items-center gap-2">
                        <span>{f.name || f.file_name || 'Document'}</span>
                        {(f.url || f.file_url) && (
                          <a href={f.url || f.file_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-light">
                            View
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Document Category</label>
                <select className="form-select form-select-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Resource">Resource</option>
                  <option value="Call Sheet">Call Sheet</option>
                  <option value="Payment Receipt">Payment Receipt</option>
                  <option value="Mood Board">Mood Board</option>
                  <option value="Signed Document">Signed Document</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Select Files</label>
                <input
                  type="file"
                  multiple
                  className="form-control form-control-sm"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                />
                {files.length > 0 && (
                  <div className="text-muted fs-8 mt-1">
                    {files.map((f) => f.name).join(', ')}
                  </div>
                )}
              </div>
              <label className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={completeAfterUpload}
                  onChange={(e) => setCompleteAfterUpload(e.target.checked)}
                />
                <span className="form-check-label fs-7">
                  Mark this step complete after upload (unlocks the next step)
                </span>
              </label>
            </div>
          )}

          {resolvedAction === 'assign_agent' && (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Assign Agent (optional)</label>
                <select
                  className="form-select form-select-sm"
                  value={assignedAgentId}
                  onChange={(e) => setAssignedAgentId(e.target.value)}
                >
                  <option value="">-- Keep current agent --</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {`${ag.first_name || ''} ${ag.last_name || ''}`.trim()} {ag.email ? `(${ag.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">
                  {settings.askDetails ? 'Session Details (sent to talent)' : 'Details / Notes'}
                </label>
                <textarea
                  rows={3}
                  className="form-control form-control-sm"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Workshop date, time, location, division placement…"
                />
                {settings.askDetails && (
                  <div className="text-muted fs-8 mt-1">Required for this step.</div>
                )}
              </div>
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Record Date (optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>
            </div>
          )}

          {resolvedAction === 'mark_attendance' && (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex gap-3">
                <button
                  type="button"
                  className={`btn btn-sm ${attended ? 'btn-success' : 'btn-light'}`}
                  onClick={() => setAttended(true)}
                >
                  Attended
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${!attended ? 'btn-danger' : 'btn-light'}`}
                  onClick={() => setAttended(false)}
                >
                  Not Attended
                </button>
              </div>
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Attendance Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>
              {!attended && (
                <div>
                  <label className="form-label fs-7 fw-semibold text-dark">Reason (required when not attended)</label>
                  <textarea
                    rows={2}
                    className="form-control form-control-sm"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
              )}
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Notes (optional)</label>
                <textarea
                  rows={2}
                  className="form-control form-control-sm"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          )}

          {resolvedAction === 'complete_agent_step' && (
            <div className="d-flex flex-column gap-3">
              {stepType === 'view_resources' && (
                <>
                  {existingAttachments.length > 0 && (
                    <div className="d-flex flex-column gap-2">
                      {existingAttachments.map((f, idx) => (
                        <div key={f.id || idx} className="p-2 px-3 rounded border bg-light fs-7 d-flex justify-content-between align-items-center gap-2">
                          <span>{f.name || f.file_name || 'Document'}</span>
                          {(f.url || f.file_url) && (
                            <a href={f.url || f.file_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-light">
                              View
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <label className="form-label fs-7 fw-semibold text-dark">Attach Files (optional)</label>
                    <input
                      type="file"
                      multiple
                      className="form-control form-control-sm"
                      onChange={(e) => setFiles(Array.from(e.target.files || []))}
                    />
                  </div>
                </>
              )}
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">
                  {stepType === 'agent_approval' ? 'Decision Notes' : 'Completion Notes / Date'}
                </label>
                <textarea
                  rows={3}
                  className="form-control form-control-sm"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any details for the talent or audit trail…"
                />
              </div>
              {settings.accessFields?.length > 0 && (
                <div className="d-flex flex-column gap-2">
                  {fields.map((field, idx) => (
                    <div key={field.id || idx}>
                      <label className="form-label fs-7 fw-semibold text-dark">{field.name}</label>
                      <input
                        type={fieldInputType(field)}
                        className="form-control form-control-sm"
                        value={field.value}
                        onChange={(e) => updateFieldValue(idx, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div>
                <label className="form-label fs-7 fw-semibold text-dark">Date (optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
