<<<<<<< HEAD
export default function Modal({ open, onClose, title, children, footer, width = 650 }) {
  if (!open) return null;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
=======
import { useEffect } from 'react';

export default function Modal({ open, onClose, title, children, footer, width = 650, drawer = false, disableClose = false, zIndex, backdropZIndex, bodyClassName }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
    } else {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    }
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    };
  }, [open]);

  if (!open) return null;

  const modalZIndex = zIndex || (drawer ? 1055 : 1050);
  const bgZIndex = backdropZIndex || (drawer ? 1050 : 1040);

  if (drawer) {
    return (
      <>
        <div
          style={{
            position: 'fixed', top: 0, right: 0, bottom: 0,
            width, maxWidth: '100vw', zIndex: modalZIndex,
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
          <div className={`modal-body ${bodyClassName || 'px-7 py-8'}`} style={{ overflowY: 'auto', flex: 1 }}>{children}</div>
          {footer && <div className="modal-footer px-7 py-5" style={{ borderTop: '1px solid #e9ecef', gap: '12px' }}>{footer}</div>}
        </div>
        <div className="modal-backdrop fade show" style={{ zIndex: bgZIndex }} onClick={disableClose ? undefined : onClose}></div>
      </>
    );
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog" style={{ zIndex: modalZIndex }}>
>>>>>>> staging
        <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: width }}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="fw-bold m-0">{title}</h2>
              <div
<<<<<<< HEAD
                className="btn btn-icon btn-sm btn-active-icon-primary"
                onClick={onClose}
=======
                className={`btn btn-icon btn-sm btn-active-icon-primary ${disableClose ? 'disabled opacity-50' : ''}`}
                onClick={disableClose ? undefined : onClose}
>>>>>>> staging
                role="button"
                aria-label="Close"
              >
                <i className="ki-duotone ki-cross fs-1">
                  <span className="path1"></span>
                  <span className="path2"></span>
                </i>
              </div>
            </div>
<<<<<<< HEAD
            <div className="modal-body px-5 my-7">{children}</div>
=======
            <div className={`modal-body ${bodyClassName || 'px-5 my-7'}`}>{children}</div>
>>>>>>> staging
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
<<<<<<< HEAD
      <div className="modal-backdrop fade show" onClick={onClose}></div>
=======
      <div className="modal-backdrop fade show" style={{ zIndex: bgZIndex }} onClick={disableClose ? undefined : onClose}></div>
>>>>>>> staging
    </>
  );
}
