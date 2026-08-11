export default function Modal({ open, onClose, title, children, footer, width = 650 }) {
  if (!open) return null;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: width }}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="fw-bold m-0">{title}</h2>
              <div
                className="btn btn-icon btn-sm btn-active-icon-primary"
                onClick={onClose}
                role="button"
                aria-label="Close"
              >
                <i className="ki-duotone ki-cross fs-1">
                  <span className="path1"></span>
                  <span className="path2"></span>
                </i>
              </div>
            </div>
            <div className="modal-body px-5 my-7">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" onClick={onClose}></div>
    </>
  );
}
