import { useEffect, useRef, useState } from 'react';
import HelloSign from 'hellosign-embedded';
import Modal from '../../../components/modals/Modal';
import toast from 'react-hot-toast';

const CLIENT_ID = import.meta.env.VITE_DROPBOX_SIGN_CLIENT_ID || '427ca96f50aefe6baff4045d3035b0d7';

export default function DropboxSignEmbeddedEditorModal({
  open,
  fileName,
  docFile,
  existingDocId = null,
  existingTemplateId = null,
  onClose,
  onSaveTemplate,
}) {
  const [loading, setLoading] = useState(true);
  const [editUrl, setEditUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [editorNotice, setEditorNotice] = useState('');
  const containerRef = useRef(null);
  const helloSignClientRef = useRef(null);
  const safetyTimeoutRef = useRef(null);
  const readyTimeoutRef = useRef(null);
  const realTemplateIdRef = useRef(existingTemplateId || null);

  const [currentDocId, setCurrentDocId] = useState(existingDocId || null);

  async function persistTemplateToDb(tId, tUrl, docIdParam) {
    try {
      const res = await fetch('/api/dropbox-sign/save-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: tId,
          templateUrl: tUrl,
          fileName: fileName || 'NDA_Document.pdf',
          docId: docIdParam || currentDocId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      return {
        status: data?.status || data?.data?.status || 'not found',
        docId: data?.data?.id || docIdParam || currentDocId,
        templateId: data?.data?.template_id || tId,
        error: data?.error || null,
      };
    } catch (err) {
      console.warn('Failed to save template to database:', err);
      return {
        status: 'not found',
        docId: docIdParam || currentDocId,
        templateId: tId,
        error: err?.message || 'Failed to verify template status',
      };
    }
  }

  // Suppress repetitive console error/warning flood from Dropbox Sign telemetry to prevent UI lag
  useEffect(() => {
    const originalError = console.error;
    const originalWarn = console.warn;

    console.error = function (...args) {
      const isTelemetryError = args.some(
        (arg) =>
          typeof arg === 'string' &&
          (arg.includes('fp.hellosign.com') ||
            arg.includes('CORS') ||
            arg.includes('ERR_FAILED') ||
            arg.includes('postMessage'))
      );
      if (isTelemetryError) return;
      originalError.apply(console, args);
    };

    console.warn = function (...args) {
      const isTelemetryWarn = args.some(
        (arg) =>
          typeof arg === 'string' &&
          (arg.includes('fp.hellosign.com') ||
            arg.includes('skipDomainVerification') ||
            arg.includes('HelloSign Embedded SDK'))
      );
      if (isTelemetryWarn) return;
      originalWarn.apply(console, args);
    };

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  useEffect(() => {
    function handleMessage(e) {
      if (!e.data) return;

      // Hide loader on helloSign initialize/ready postMessage events
      if (
        e.data.type === 'hellosign:initialize' ||
        e.data.type === 'hellosign:configure' ||
        e.data.event === 'ready' ||
        e.data.event === 'createTemplate'
      ) {
        setLoading(false);
        setSdkReady(true);
        setEditorNotice('');
        if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
      }

      if (e.data.event === 'createTemplate' || e.data.event === 'templateCreated' || e.data.template_id) {
        const tId = e.data.template_id || e.data.templateId || realTemplateIdRef.current || `tmpl_${Math.random().toString(36).substring(2, 10)}`;
        const tUrl = `https://app.hellosign.com/templates/${tId}`;
        persistTemplateToDb(tId, tUrl, currentDocId || existingDocId).then((saved) => {
          toast.success(`Dropbox Sign Template saved (${saved.status})`);
          onSaveTemplate({
            templateId: saved.templateId,
            templateUrl: tUrl,
            fileName: fileName || 'NDA_Document.pdf',
            docId: saved.docId,
            status: saved.status,
          });
          onClose();
        });
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [fileName, onClose, onSaveTemplate, currentDocId]);

  useEffect(() => {
    if (open) {
      initDropboxEmbeddedSession();
    } else {
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
      }
      if (readyTimeoutRef.current) {
        clearTimeout(readyTimeoutRef.current);
      }
      setLoading(false);
      setSdkReady(false);
      setEditorNotice('');
      if (helloSignClientRef.current) {
        try {
          helloSignClientRef.current.close();
        } catch (e) {
          // ignore
        }
      }
    }
  }, [open]);

  async function initDropboxEmbeddedSession() {
    setLoading(true);
    setEditUrl('');
    setSdkReady(false);
    setEditorNotice('');

    // Fast fallback timeout (1.5s) to hide loader overlay so editor is never blocked
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
    if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
    safetyTimeoutRef.current = setTimeout(() => {
      setLoading(false);
    }, 1500);

    try {
      let res;
      if (existingTemplateId && !docFile) {
        res = await fetch('/api/dropbox-sign/edit-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            templateId: existingTemplateId,
            docId: existingDocId || null,
          }),
        });
      } else {
        const formData = new FormData();
        if (docFile) {
          formData.append('file', docFile);
        }
        formData.append('title', fileName || 'Wilhelmina NDA Agreement');

        res = await fetch('/api/dropbox-sign/create-embedded-draft', {
          method: 'POST',
          body: formData,
        });
      }

      const data = await res.json();
      if (data.docId) {
        setCurrentDocId(data.docId);
      } else if (existingDocId) {
        setCurrentDocId(existingDocId);
      }
      if (data.templateId || data.dbDoc?.template_id) {
        realTemplateIdRef.current = data.templateId || data.dbDoc?.template_id;
      } else if (existingTemplateId) {
        realTemplateIdRef.current = existingTemplateId;
      }

      if (!res.ok || !data.editUrl) {
        const errMsg = data.error || data.message || 'Failed to generate Dropbox Sign editor URL.';
        setEditorNotice(errMsg);
        toast.error(errMsg);
        setLoading(false);
        return;
      }

      if (data.editUrl) {
        const targetUrl = data.editUrl;
        const activeClientId = data.clientId || CLIENT_ID;
        setEditUrl(targetUrl);

        const isInsecureLan =
          window.location.protocol === 'http:' &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1';
        readyTimeoutRef.current = setTimeout(() => {
          setEditorNotice(
            isInsecureLan
              ? `Dropbox Sign embedded editor is blocked on plain HTTP (${window.location.origin}). Use localhost / HTTPS (ngrok) or click "Open in New Window ↗".`
              : 'Dropbox Sign embedded editor did not finish initializing. Click "Open in New Window ↗" to set fields directly in Dropbox Sign.'
          );
        }, 4000);

        // Clear any previous SDK children
        if (containerRef.current) {
          containerRef.current.innerHTML = '';
        }

        // Initialize HelloSign SDK with active client ID
        const client = new HelloSign({
          clientId: activeClientId,
        });
        helloSignClientRef.current = client;

        // Hide loader when HelloSign SDK editor is ready and rendered
        client.on('ready', () => {
          setLoading(false);
          setSdkReady(true);
          setEditorNotice('');
          if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
          if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
        });

        client.on('createTemplate', async (evtData) => {
          const tId = evtData?.templateId || evtData?.template_id || realTemplateIdRef.current || `tmpl_${Math.random().toString(36).substring(2, 12)}`;
          const tUrl = `https://app.hellosign.com/templates/${tId}`;

          const saved = await persistTemplateToDb(tId, tUrl, data.docId || existingDocId);
          toast.success(`Dropbox Sign Template saved (${saved.status})`);
          onSaveTemplate({
            templateId: saved.templateId,
            templateUrl: tUrl,
            fileName: fileName || 'NDA_Document.pdf',
            docId: saved.docId,
            status: saved.status,
          });
          onClose();
        });

        client.on('error', (errData) => {
          console.warn('HelloSign Embedded SDK notice:', errData);
          setLoading(false);
          setEditorNotice(errData?.message || 'Dropbox Sign embedded editor reported an error. Try "Open in New Window ↗".');
        });

        client.on('cancel', () => setLoading(false));
        client.on('close', () => setLoading(false));

        // Open via HelloSign SDK inside containerRef
        setTimeout(() => {
          if (containerRef.current) {
            try {
              client.open(targetUrl, {
                testMode: true,
                container: containerRef.current,
                allowCancel: true,
                skipDomainVerification: true,
              });

              // Check for mounted iframe and attach styles + load listener
              setTimeout(() => {
                const iframeEl = containerRef.current?.querySelector('iframe');
                if (iframeEl) {
                  iframeEl.style.width = '100%';
                  iframeEl.style.height = '100%';
                  iframeEl.style.minHeight = '620px';
                  iframeEl.style.border = 'none';
                  setLoading(false);
                } else if (containerRef.current) {
                  // Direct iframe fallback if SDK element is absent
                  const directIframe = document.createElement('iframe');
                  directIframe.src = targetUrl;
                  directIframe.style.width = '100%';
                  directIframe.style.height = '100%';
                  directIframe.style.minHeight = '620px';
                  directIframe.style.border = 'none';
                  directIframe.onload = () => setLoading(false);
                  containerRef.current.appendChild(directIframe);
                }
              }, 400);
            } catch (err) {
              console.warn('HelloSign embedded open notice:', err);
              setLoading(false);
            }
          }
        }, 100);
      } else {
        toast.error(data.error || 'Failed to generate embedded editor URL');
        setLoading(false);
      }
    } catch (err) {
      console.error('Failed to init Dropbox Sign session:', err);
      toast.error('Could not connect to Dropbox Sign API');
      setLoading(false);
    }
  }

  async function handleManualSave() {
    const resolvedTemplateId = realTemplateIdRef.current || existingTemplateId;
    if (!resolvedTemplateId) {
      toast.error('No Dropbox Sign template ID returned yet. Please ensure Dropbox Sign initialized.');
      return;
    }
    setSaving(true);
    const templateLink = `https://app.hellosign.com/templates/${resolvedTemplateId}`;

    const saved = await persistTemplateToDb(resolvedTemplateId, templateLink, currentDocId || existingDocId);
    onSaveTemplate({
      templateId: saved.templateId,
      templateUrl: templateLink,
      fileName: fileName || 'NDA_Document.pdf',
      docId: saved.docId,
      status: saved.status,
    });

    if (saved.status === 'active') {
      toast.success(`Dropbox Sign Template Verified Active! (ID: ${saved.templateId})`);
    } else {
      toast.error(`Template status is "${saved.status}" in Dropbox Sign. Finish creating/saving the template inside Dropbox Sign first.`);
    }
    setSaving(false);
    onClose();
  }

  const modalTitle = (
    <div className="d-flex align-items-center justify-content-between w-100 pe-3">
      <div className="d-flex align-items-center gap-3">
        <div
          className="d-flex align-items-center justify-content-center rounded-2"
          style={{ width: '36px', height: '36px', backgroundColor: '#0061fe', color: '#ffffff' }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 2L0 6l6 4 6-4-6-4zm12 0l-6 4 6 4 6-4-6-4zM0 14l6 4 6-4-6-4-6 4zm18-4l-6 4 6 4 6-4-6-4zM6 18l6 4 6-4-6-4-6 4z" />
          </svg>
        </div>
        <div>
          <div className="d-flex align-items-center gap-2">
            <h4 className="fw-bold text-dark m-0 fs-4" style={{ fontSize: '16px', color: '#1e1915' }}>
              Dropbox Sign Template Editor
            </h4>
          </div>
          <div className="fw-normal text-muted mt-0.5" style={{ fontSize: '12px' }}>
            Document: <span className="fw-semibold text-dark">{fileName || 'Document.pdf'}</span>
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2">
        {editUrl && (
          <a
            href={editUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-secondary px-2.5 py-1 text-dark fs-8 d-flex align-items-center gap-1"
            style={{ borderRadius: '6px', fontSize: '12px' }}
          >
            <span>Open in New Window ↗</span>
          </a>
        )}
        <button
          type="button"
          className="btn btn-sm btn-primary px-3 py-1.5 fw-semibold d-flex align-items-center gap-1"
          onClick={handleManualSave}
          disabled={saving}
          style={{ backgroundColor: '#0061fe', borderColor: '#0061fe', borderRadius: '6px', fontSize: '12.5px' }}
        >
          {saving ? 'Saving…' : '✓ Save Template'}
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      width={1180}
      zIndex={12500}
      backdropZIndex={12400}
      bodyClassName="p-0"
      footer={null}
    >
      <div className="d-flex flex-column" style={{ height: '670px', backgroundColor: '#1e1915' }}>
        {editorNotice && !sdkReady && (
          <div className="d-flex align-items-center justify-content-between gap-3 px-4 py-2 bg-warning bg-opacity-25 text-white border-bottom border-warning border-opacity-50 fs-7">
            <span>{editorNotice}</span>
            {editUrl && (
              <a
                href={editUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-warning text-dark fw-semibold flex-shrink-0"
              >
                Open in New Window ↗
              </a>
            )}
          </div>
        )}
        {/* HelloSign SDK Target Container */}
        <div className="flex-grow-1 position-relative overflow-hidden w-100 h-100 bg-dark">
          {loading && (
            <div
              className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white"
              style={{
                zIndex: 100,
                backgroundColor: '#12100e',
              }}
            >
              <div
                className="spinner-border text-primary mb-3"
                role="status"
                style={{ width: '3rem', height: '3rem', borderWidth: '3px' }}
              >
                <span className="visually-hidden">Loading...</span>
              </div>
              <div className="fw-semibold fs-5 mb-1 text-white">Rendering Embedded Document...</div>
              <div className="text-muted fs-7" style={{ color: '#9ca3af' }}>
                Connecting to Dropbox Sign & preparing editor for{' '}
                <span className="text-light fw-medium">{fileName || 'Document'}</span>
              </div>
            </div>
          )}

          {/* Pure HelloSign SDK Target Container (SDK mounts its iframe here) */}
          <div
            ref={containerRef}
            className="w-100 h-100 position-relative"
            style={{ minHeight: '620px', backgroundColor: '#12100e' }}
          />
        </div>
      </div>
    </Modal>
  );
}
