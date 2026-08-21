export default function Modal({ open, onClose, title, children, footer, width = 650, drawer = false, disableClose = false }) {
  if (!open) return null;

  if (drawer) {
    return (
      <>
        <div
          style={{
            position: 'fixed', top: 0, right: 0, bottom: 0,
            width, maxWidth: '100vw', zIndex: 1055,
            display: 'flex', flexDirection: 'column',
            background: '#fff', boxShadow: '-4px 0 24px rgba(0,0,0,0.12)',
            animation: 'wrmDrawerIn 0.25s ease',
          }}
          role="dialog"
          aria-modal="true"
        >
          <style>{`@keyframes wrmDrawerIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
          <div className="modal-header px-7 py-5" style={{ borderBottom: '1px solid #e9ecef' }}>
            <h2 className="fw-bold m-0">{title}</h2>
            <div className={`btn btn-icon btn-sm btn-active-icon-primary ${disableClose ? 'disabled opacity-50' : ''}`} onClick={disableClose ? undefined : onClose} role="button" aria-label="Close">
              <i className="ki-duotone ki-cross fs-1"><span className="path1"></span><span className="path2"></span></i>
            </div>
          </div>
          <div className="modal-body px-7 py-8" style={{ overflowY: 'auto', flex: 1 }}>{children}</div>
          {footer && <div className="modal-footer px-7 py-5" style={{ borderTop: '1px solid #e9ecef', gap: '12px' }}>{footer}</div>}
        </div>
        <div className="modal-backdrop fade show" onClick={disableClose ? undefined : onClose}></div>
      </>
    );
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: width }}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="fw-bold m-0">{title}</h2>
              <div
                className={`btn btn-icon btn-sm btn-active-icon-primary ${disableClose ? 'disabled opacity-50' : ''}`}
                onClick={disableClose ? undefined : onClose}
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
      <div className="modal-backdrop fade show" onClick={disableClose ? undefined : onClose}></div>
    </>
  );
}
