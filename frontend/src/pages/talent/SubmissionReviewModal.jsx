import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { toasts } from '../../utils/toasts';
import { talentFullName } from '../../utils/talent';

export default function SubmissionReviewModal({ open, record, onClose, onReviewed }) {
  const { auth } = useAuth();
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [agentFile, setAgentFile] = useState(null);
  const [documentCategory, setDocumentCategory] = useState('Signed Document');
  const [audits, setAudits] = useState([]);
  const [sourceRecord, setSourceRecord] = useState(null);
  const [syncedRecord, setSyncedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [syncingPdf, setSyncingPdf] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState('');

  const talentId = record?.talent_id || record?.talent?.id;
  const isMarkAttendance =
    record?.step_type === 'mark_attendance' ||
    record?.step?.type === 'mark_attendance' ||
    record?.metadata?.step_type === 'mark_attendance';

  useEffect(() => {
    if (!open || !record) return;
    const isRejectedState =
      record.submission_status === 'rejected' || record.approval_status === 'rejected';
    setRejectionReason(isRejectedState ? (record.rejection_reason || '') : '');
    setReviewerNotes(record.submission_status === 'changes_requested' ? (record.reviewer_notes || '') : '');
    setAgentFile(null);
    setDocumentCategory('Signed Document');
    setPreviewOpen(false);
    setError('');
    setSyncedRecord(null);
    setSourceRecord(record.source_record || null);

    if (talentId && record.id) {
      fetch(`/api/talents/${talentId}/records/${record.id}/audit`)
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => setAudits(Array.isArray(rows) ? rows : []))
        .catch(() => setAudits([]));

      const srcId = record.metadata?.source_record_id || record.metadata?.auto_completed_from_record_id;
      if (!record.source_record && srcId) {
        fetch(`/api/talents/${talentId}/records/${srcId}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((row) => setSourceRecord(row))
          .catch(() => {});
      }
    }
  }, [open, record, talentId]);

  async function submitDecision(decision) {
    if (!record || !talentId) return;
    if (needsSignedPdfSync) {
      setError('Please sync the signed PDF first, review the document, and then approve or reject.');
      return;
    }
    if (decision === 'reject' && !rejectionReason.trim()) {
      setError('A rejection reason is required.');
      return;
    }
    if (decision === 'request_changes' && !reviewerNotes.trim()) {
      setError('Please enter instructions for the requested changes.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const user = auth?.user;
      const reviewerName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Agent';
      let res;

      if (agentFile) {
        const fd = new FormData();
        fd.append('decision', decision);
        if (rejectionReason.trim()) fd.append('rejection_reason', rejectionReason.trim());
        if (reviewerNotes.trim()) fd.append('reviewer_notes', reviewerNotes.trim());
        if (user?.id) fd.append('reviewer_id', String(user.id));
        fd.append('reviewer_name', reviewerName);
        fd.append('reviewer_role', user?.type || 'admin');
        fd.append('document_category', documentCategory);
        fd.append('agent_file', agentFile);

        res = await fetch(`/api/talents/${talentId}/records/${record.id}/review`, {
          method: 'POST',
          body: fd,
        });
      } else {
        res = await fetch(`/api/talents/${talentId}/records/${record.id}/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision,
            rejection_reason: rejectionReason.trim() || null,
            reviewer_notes: reviewerNotes.trim() || null,
            reviewer_id: user?.id || null,
            reviewer_name: reviewerName,
            reviewer_role: user?.type || 'admin',
          }),
        });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to submit review.');

      if (decision === 'approve') {
        const msg = data.journeyAdvance?.advanced
          ? `${isMarkAttendance ? 'Marked Attended' : 'Approved'}! Stage "${data.journeyAdvance.completedStage}" completed.`
          : (isMarkAttendance ? 'Marked as Attended.' : 'Submission approved.');
        toasts.success(msg);
      } else if (decision === 'reject') {
        toasts.success(isMarkAttendance ? 'Marked as Not Attended.' : 'Submission rejected.');
      } else {
        toasts.success('Changes requested from talent.');
      }

      if (onReviewed) onReviewed(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Review failed.');
      toasts.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const activeRecord = syncedRecord || record;
  const subData = (activeRecord?.submission_data && Object.keys(activeRecord.submission_data).length > 0)
    ? activeRecord.submission_data
    : (sourceRecord?.submission_data || {});
  const submittedFileRecord = activeRecord?.file_name ? activeRecord : (sourceRecord?.file_name ? sourceRecord : null);

  useEffect(() => {
    if (!previewOpen || !talentId || !submittedFileRecord?.id) {
      setPreviewUrl('');
      return undefined;
    }
    let active = true;
    let objectUrl = '';
    setPreviewLoading(true);
    fetch(`/api/talents/${talentId}/records/${submittedFileRecord.id}/download?inline=1`, {
      cache: 'no-store',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load document.');
        const buf = await r.arrayBuffer();
        const isImage =
          /\.(png|jpe?g|gif|webp|svg)$/i.test(submittedFileRecord.file_name || '') ||
          String(submittedFileRecord.file_type || '').startsWith('image/');
        const mime = submittedFileRecord.file_type || (isImage ? 'image/png' : 'application/pdf');
        return new Blob([buf], { type: mime });
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch((err) => {
        if (active) toasts.error(err.message || 'Could not preview document.');
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [previewOpen, talentId, submittedFileRecord?.id, submittedFileRecord?.file_name, submittedFileRecord?.file_type]);
  const signatureRequestId =
    subData?.signature_request_id ||
    activeRecord?.metadata?.signature_request_id ||
    sourceRecord?.metadata?.signature_request_id ||
    null;
  const targetPdfRecord = sourceRecord || activeRecord;
  const isViewOnly = activeRecord?.approval_status === 'not_required';
  const needsSignedPdfSync = Boolean(signatureRequestId) && !submittedFileRecord?.file_name;

  async function handleSyncSignedPdf() {
    if (!talentId || !targetPdfRecord?.id || !signatureRequestId) return;
    setSyncingPdf(true);
    setError('');
    try {
      const res = await fetch('/api/dropbox-sign/sync-signed-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          talent_id: talentId,
          record_id: targetPdfRecord.id,
          signature_request_id: signatureRequestId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.record) throw new Error(data.message || 'Signed PDF not available yet.');
      if (sourceRecord && targetPdfRecord.id === sourceRecord.id) {
        setSourceRecord(data.record);
      } else {
        setSyncedRecord(data.record);
      }
      if (onReviewed) {
        onReviewed(data);
      }
      toasts.success('Signed PDF synced. Please review the document and then approve or reject.');
    } catch (err) {
      toasts.error(err.message || 'Failed to sync signed PDF.');
    } finally {
      setSyncingPdf(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        record
          ? `${isViewOnly ? 'View Submission' : isMarkAttendance ? 'Mark Attendance' : 'Review'}: ${record.title}`
          : 'Review Submission'
      }
      width={700}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-light me-auto" onClick={onClose} disabled={submitting}>
            Close
          </button>
          {!isViewOnly && (
            <>
              <button
                type="button"
                className="btn btn-light-danger"
                onClick={() => submitDecision('reject')}
                disabled={submitting || needsSignedPdfSync}
                title={needsSignedPdfSync ? 'Sync the signed PDF first before rejecting.' : undefined}
              >
                {isMarkAttendance ? 'Mark Not Attended' : 'Reject'}
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => submitDecision('approve')}
                disabled={submitting || needsSignedPdfSync}
                title={needsSignedPdfSync ? 'Sync the signed PDF first before approving.' : undefined}
              >
                {submitting ? 'Processing…' : isMarkAttendance ? 'Mark Attended' : 'Approve'}
              </button>
            </>
          )}
        </>
      }
    >
      {record && (
        <div className="d-flex flex-column gap-4">
          {error && <div className="alert alert-danger py-2 px-3 fs-7 mb-0">{error}</div>}
          {isViewOnly && (
            <div className="alert alert-info py-2 px-3 fs-7 mb-0">
              Talent-only submission — no agent approval is required. You can view the submitted document below.
            </div>
          )}

          <div className="p-3 rounded border bg-light">
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div>
                <div className="fw-bold text-dark">{talentFullName(record.talent, 'Talent')}</div>
                <div className="text-muted fs-8">
                  {record.workflow?.name || record.talent?.workflow?.name || 'Workflow'}
                  {record.stage?.name ? ` · ${record.stage.name}` : ''}
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <Badge tone="primary">{record.submission_status?.replace('_', ' ')}</Badge>
                <Badge tone={record.approval_status === 'approved' ? 'success' : record.approval_status === 'rejected' ? 'danger' : 'warning'}>
                  {record.approval_status?.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </div>

          <div>
            <div className="fw-semibold fs-7 mb-2">
              {sourceRecord?.title ? `Submitted Information (${sourceRecord.title})` : 'Submitted Information'}
            </div>
            <div className="p-3 rounded border">
              {subData && Object.keys(subData).length > 0 ? (
                Object.entries(subData).map(([k, v]) => (
                  // <div key={k} className="mb-2 fs-7">
                  //   <span className="text-muted text-capitalize">{k.replace(/_/g, ' ')}: </span>
                  //   <span className="text-dark fw-semibold">{String(v)}</span>
                  // </div>
                  <div></div>
                ))
              ) : !submittedFileRecord ? (
                <div className="text-muted fs-7">No form data submitted yet.</div>
              ) : null}

              {signatureRequestId && (
                <div className="mb-3 p-2 px-3 rounded border bg-light-success">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="fs-8">
                      <span className="fw-bold text-success">Dropbox Sign</span>{' '}
                      <span className="text-muted">Request ID:</span>{' '}
                      <code className="text-dark">{signatureRequestId}</code>
                      {subData?.signed && <Badge tone="success" className="ms-2">Signed</Badge>}
                    </div>
                    {!submittedFileRecord?.file_name && (
                      <button
                        type="button"
                        className="btn btn-sm btn-light-primary"
                        onClick={handleSyncSignedPdf}
                        disabled={syncingPdf}
                      >
                        {syncingPdf ? 'Syncing PDF…' : 'Sync Signed PDF'}
                      </button>
                    )}
                  </div>
                  {needsSignedPdfSync && (
                    <div className="text-warning-emphasis fs-8 mt-2 fw-semibold">
                      Please sync the signed PDF first, review the document, and then approve or reject.
                    </div>
                  )}
                </div>
              )}

              {submittedFileRecord?.file_name && (
                <div className={subData && Object.keys(subData).length > 0 ? 'mt-3 pt-2 border-top' : ''}>
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                    <span className="fs-7">
                      <strong>Document Submitted by Talent:</strong> {submittedFileRecord.file_name}
                    </span>
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-light-primary"
                        onClick={() => setPreviewOpen(true)}
                      >
                        View
                      </button>
                      {/* <a
                        href={`/api/talents/${talentId}/records/${submittedFileRecord.id}/download`}
                        download={submittedFileRecord.file_name}
                        className="btn btn-sm btn-light"
                      >
                        Download
                      </a> */}
                    </div>
                  </div>
                  {(/\.(png|jpe?g|gif|webp|svg)$/i.test(submittedFileRecord.file_name) ||
                    String(submittedFileRecord.file_type || '').startsWith('image/')) && (
                    <div className="rounded border bg-light p-2 text-center">
                      <img
                        src={`/api/talents/${talentId}/records/${submittedFileRecord.id}/download?inline=1`}
                        alt={submittedFileRecord.file_name}
                        className="img-fluid rounded"
                        style={{ maxHeight: 280, objectFit: 'contain' }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="form-label fw-semibold">Attach Agent Document (optional — visible to talent)</label>
            {record.metadata?.agent_file_name && (
              <div className="mb-2 p-2 rounded bg-light d-flex align-items-center justify-content-between fs-7">
                <span>
                  <strong>{record.metadata.agent_document_category || 'Document'}:</strong> {record.metadata.agent_file_name}
                </span>
                {record.metadata.agent_file_url && (
                  <a
                    href={record.metadata.agent_file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-light-primary"
                  >
                    View
                  </a>
                )}
              </div>
            )}
            {!isViewOnly && (
              <div className="row g-2">
                <div className="col-md-5">
                  <select
                    className="form-select form-select-sm"
                    value={documentCategory}
                    onChange={(e) => setDocumentCategory(e.target.value)}
                  >
                    <option value="Signed Document">Signed Document</option>
                    <option value="Payment Receipt">Payment Receipt</option>
                    <option value="Call Sheet">Call Sheet</option>
                    <option value="Mood Board">Mood Board</option>
                    <option value="Portfolio Export">Portfolio Export</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="col-md-7">
                  <input
                    type="file"
                    className="form-control form-control-sm"
                    onChange={(e) => setAgentFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
            )}
          </div>

          {!isViewOnly && (
            <>
              {!isMarkAttendance && (
                <div>
                  <label className="form-label fw-semibold">Reviewer Notes (optional)</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={reviewerNotes}
                    onChange={(e) => setReviewerNotes(e.target.value)}
                    placeholder="Optional notes for the talent…"
                  />
                </div>
              )}

              <div>
                <label className="form-label fw-semibold">
                  {isMarkAttendance ? 'Not Attended Reason (mandatory when marking Not Attended)' : 'Rejection Reason (mandatory when rejecting)'}
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder={isMarkAttendance ? 'Explain why the talent did not attend…' : 'Explain why this submission is rejected…'}
                />
              </div>
            </>
          )}

          {audits.length > 0 && (
            <div className="border-top pt-3">
              <div className="fw-bold fs-7 mb-2">Audit Trail</div>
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

      <Modal
        open={previewOpen && !!submittedFileRecord?.file_name}
        onClose={() => setPreviewOpen(false)}
        title={submittedFileRecord?.file_name || 'Document Preview'}
        width={900}
        zIndex={12000}
        backdropZIndex={11900}
        bodyClassName="p-0"
        footer={
          <>
            <button type="button" className="btn btn-light" onClick={() => setPreviewOpen(false)}>
              Close
            </button>
            {submittedFileRecord && (
              <a
                href={`/api/talents/${talentId}/records/${submittedFileRecord.id}/download`}
                download={submittedFileRecord.file_name}
                className="btn btn-primary"
              >
                Download
              </a>
            )}
          </>
        }
      >
        {submittedFileRecord && (
          previewLoading ? (
            <div className="d-flex align-items-center justify-content-center text-muted" style={{ height: '62vh' }}>
              Loading document preview…
            </div>
          ) : !previewUrl ? (
            <div className="d-flex align-items-center justify-content-center text-muted" style={{ height: '62vh' }}>
              Unable to preview document. Use Download instead.
            </div>
          ) : (/\.(png|jpe?g|gif|webp|svg)$/i.test(submittedFileRecord.file_name) ||
            String(submittedFileRecord.file_type || '').startsWith('image/')) ? (
            <div className="text-center bg-light p-3" style={{ maxHeight: '65vh', overflow: 'auto' }}>
              <img
                src={previewUrl}
                alt={submittedFileRecord.file_name}
                className="img-fluid rounded"
                style={{ maxHeight: '60vh', objectFit: 'contain' }}
              />
            </div>
          ) : (
            <iframe
              src={previewUrl}
              title={submittedFileRecord.file_name}
              style={{ width: '100%', height: '65vh', border: 0, display: 'block' }}
            />
          )
        )}
      </Modal>
    </Modal>
  );
}
