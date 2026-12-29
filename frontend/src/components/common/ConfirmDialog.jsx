export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message = 'Are you sure you want to delete this?',
  confirmText = 'Yes, Delete',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  const isPrimary = variant === 'primary';
  return (
    <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.45)' }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-body py-8 px-8 text-center">
            <div
              className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-5"
              style={{ width: 44, height: 44, background: isPrimary ? '#eff6ff' : '#fff1f1' }}
            >
              {isPrimary ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12l5 5L20 7" stroke="#0d6efd" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="#f1416c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M10 11v5M14 11v5" stroke="#f1416c" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </div>
            <h4 className="fw-bold mb-2">{title}</h4>
            <p className="text-muted mb-6">{message}</p>
            <div className="d-flex justify-content-center gap-3">
              <button type="button" className="btn btn-light" onClick={onCancel}>Cancel</button>
              <button type="button" className={`btn ${isPrimary ? 'btn-primary' : 'btn-danger'}`} onClick={onConfirm}>
                {confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
