export default function ConfirmDialog({ open, message = 'Are you sure you want to delete this?', onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.45)' }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-body py-8 px-8 text-center">
            <div
              className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-5"
              style={{ width: 40, height: 40, background: '#fff1f1' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="#f1416c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M10 11v5M14 11v5" stroke="#f1416c" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <h4 className="fw-bold mb-2">Are you sure?</h4>
            <p className="text-muted mb-6">{message}</p>
            <div className="d-flex justify-content-center gap-3">
              <button className="btn btn-light" onClick={onCancel}>Cancel</button>
              <button className="btn btn-danger" onClick={onConfirm}>Yes, Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
