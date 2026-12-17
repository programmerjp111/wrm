import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import Badge from '../../components/common/Badge';
import { toasts } from '../../utils/toasts';

export default function TalentSubmissionModal({ open, record, talentId, onClose, onSubmitted }) {
  const [notes, setNotes] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [audits, setAudits] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isLocked =
    record?.approval_status === 'approved' && !record?.metadata?.allow_edit_after_approval;

  useEffect(() => {
    if (!open || !record) return;
    setError('');
    setSelectedFile(null);
    setNotes(record.submission_data?.notes || '');
    setVerificationCode(record.submission_data?.verification_details || '');

    if (talentId && record.id) {
      fetch(`/api/talents/${talentId}/records/${record.id}/audit`)
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => setAudits(Array.isArray(rows) ? rows : []))
        .catch(() => setAudits([]));
    }
  }, [open, record, talentId]);

  async function handleSubmit() {
    if (!record || !talentId || isLocked) return;
    if (!notes.trim() && !selectedFile && !record.file_path && !verificationCode.trim()) {
      setError('Please enter submission details or upload a file.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const submissionData = {
        notes: notes.trim(),
        verification_details: verificationCode.trim() || undefined,
      };

      const fd = new FormData();
      fd.append('submission_data', JSON.stringify(submissionData));
      fd.append('actor_type', 'talent');
      if (selectedFile) fd.append('file', selectedFile);

      const res = await fetch(`/api/talents/${talentId}/records/${record.id}/submit`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Submission failed.');

      toasts.success('Submitted for agent approval.');
      if (onSubmitted) onSubmitted(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Submission failed.');
      toasts.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={record ? `Submit: ${record.title}` : 'Submit Action'}
      width={660}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Close
          </button>
          {!isLocked && (
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting
                ? 'Submitting…'
                : record?.submission_status === 'rejected' || record?.submission_status === 'changes_requested'
                  ? 'Resubmit for Approval'
                  : 'Submit for Approval'}
            </button>
          )}
        </>
      }
    >
      {record && (
        <div className="d-flex flex-column gap-4">
          {error && <div className="alert alert-danger py-2 px-3 fs-7 mb-0">{error}</div>}

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Badge tone="primary">{record.submission_status?.replace('_', ' ')}</Badge>
            <Badge tone={record.approval_status === 'approved' ? 'success' : record.approval_status === 'rejected' ? 'danger' : 'warning'}>
              Approval: {record.approval_status?.replace('_', ' ')}
            </Badge>
            {record.is_mandatory && <Badge tone="info">Mandatory</Badge>}
          </div>

          {record.description && (
            <div className="p-3 rounded bg-light fs-7 text-gray-700" dangerouslySetInnerHTML={{ __html: record.description }} />
          )}

          {(record.rejection_reason || record.reviewer_notes) && (
            <div className="alert alert-warning mb-0">
              <div className="fw-bold fs-7 mb-1">Agent Feedback</div>
              {record.rejection_reason && <div className="fs-7"><strong>Rejection reason:</strong> {record.rejection_reason}</div>}
              {record.reviewer_notes && <div className="fs-7"><strong>Instructions:</strong> {record.reviewer_notes}</div>}
            </div>
          )}

          <div>
            <label className="form-label fw-semibold">Submission Details / Response</label>
            <textarea
              className="form-control"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isLocked}
              placeholder="Enter form details, confirmation notes, or response…"
            />
          </div>

          <div>
            <label className="form-label fw-semibold">Verification / Reference Details (optional)</label>
            <input
              className="form-control"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              disabled={isLocked}
              placeholder="e.g. Profile URL, confirmation ID, or reference"
            />
          </div>

          <div>
            <label className="form-label fw-semibold">Upload Document / File (optional)</label>
            {record.file_name && (
              <div className="fs-7 text-muted mb-2">
                Current file: <strong>{record.file_name}</strong>
              </div>
            )}
            {!isLocked && (
              <input
                type="file"
                className="form-control"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            )}
          </div>

          {audits.length > 0 && (
            <div className="border-top pt-3">
              <div className="fw-bold fs-7 mb-2">Audit History</div>
              <div className="d-flex flex-column gap-2">
                {audits.map((a) => (
                  <div key={a.id} className="p-2 rounded bg-light fs-8">
                    <div className="d-flex justify-content-between">
                      <span className="fw-semibold text-dark text-capitalize">{a.action.replace('_', ' ')}</span>
                      <span className="text-muted">
                        {a.actor_name || a.actor_type} · {new Date(a.created_at).toLocaleString()}
                      </span>
                    </div>
                    {a.comment && <div className="text-gray-700 mt-1">{a.comment}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
