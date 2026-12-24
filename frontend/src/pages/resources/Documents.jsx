import { useState, useEffect, useRef } from 'react';
import { toasts } from '../../utils/toasts';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import { useAuth } from '../../context/AuthContext';

function formatSize(bytes) {
  if (!bytes) return '—';
  const b = Number(bytes);
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
}

function fileIcon(name = '') {
  const ext = name.split('.').pop().toLowerCase();
  if (['mp4', 'mov', 'avi'].includes(ext)) return 'ki-media';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'ki-picture';
  if (['doc', 'docx'].includes(ext)) return 'ki-document';
  return 'ki-file';
}

function ActionBtn({ icon, title, onClick, tone = 'primary' }) {
  const isDanger = tone === 'danger';
  return (
    <button
      type="button"
      title={title}
      className="btn btn-icon border-0 p-0"
      style={{
        width: '28px',
        height: '28px',
        backgroundColor: isDanger ? '#fff0f3' : '#f1f8ff',
        borderRadius: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      <i className={`ki-duotone ${icon} fs-7 ${isDanger ? 'text-danger' : 'text-primary'}`}>
        <span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" />
      </i>
    </button>
  );
}

function RenameInput({ value, onDone }) {
  const [val, setVal] = useState(value);
  return (
    <input
      autoFocus
      className="form-control form-control-sm d-inline-block"
      style={{ width: 200 }}
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => onDone(val.trim() || value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onDone(val.trim() || value);
        if (e.key === 'Escape') onDone(value);
      }}
    />
  );
}

export default function Documents() {
  const { auth, can, authHeader } = useAuth();
  const userId = auth?.user?.id;


  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [path, setPath] = useState([]);           // [{id, name}]
  const [renaming, setRenaming] = useState(null);
  const [newFolderMode, setNewFolderMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const uploadRef = useRef(null);
  const replaceRef = useRef(null);
  const replaceIdRef = useRef(null);

  const currentParentId = path.length ? path[path.length - 1].id : null;

  async function load(parentId) {
    setLoading(true);
    try {
      const qs = parentId != null ? `?parent_id=${parentId}` : '';
      const res = await fetch(`/api/documents${qs}`, { headers: authHeader });
      setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(currentParentId); }, [currentParentId]);

  const folders = items.filter((n) => n.type === 'folder');
  const files = items.filter((n) => n.type === 'file');

  function openFolder(node) {
    setPath((p) => [...p, { id: node.id, name: node.name }]);
  }

  function navigateTo(idx) {
    setPath((p) => p.slice(0, idx + 1));
  }

  async function commitNewFolder() {
    const name = newFolderName.trim();
    if (!name) { setNewFolderMode(false); return; }
    const body = new FormData();
    body.append('name', name);
    body.append('type', 'folder');
    if (currentParentId != null) body.append('parent_id', currentParentId);
    if (userId) body.append('created_by', userId);
    await fetch('/api/documents', { method: 'POST', body, headers: authHeader });
    setNewFolderMode(false);
    setNewFolderName('');
    load(currentParentId);
    toasts.document.folderCreated();
  }

  async function handleUpload(e) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!picked.length) return;
    try {
      for (const file of picked) {
        const body = new FormData();
        body.append('name', file.name);
        body.append('type', 'file');
        body.append('file', file);
        if (currentParentId != null) body.append('parent_id', currentParentId);
        if (userId) body.append('created_by', userId);
        const res = await fetch(`/api/documents${currentParentId != null ? `?parent_id=${currentParentId}` : ''}`, { method: 'POST', body, headers: authHeader });
        if (!res.ok) {
          const text = await res.text();
          let msg; try { msg = JSON.parse(text).error; } catch { msg = 'Upload failed'; }
          throw new Error(msg);
        }
      }
      load(currentParentId);
      toasts.document.uploaded();
    } catch (err) {
      toasts.document.error(err.message);
    }
  }

  async function handleReplace(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replaceIdRef.current) return;
    try {
      const body = new FormData();
      body.append('name', file.name);
      body.append('file', file);
      const res = await fetch(`/api/documents/${replaceIdRef.current}/replace`, { method: 'PUT', body, headers: authHeader });
      if (!res.ok) {
        const text = await res.text();
        let msg; try { msg = JSON.parse(text).error; } catch { msg = 'Upload failed'; }
        throw new Error(msg);
      }
      load(currentParentId);
      toasts.document.uploaded();
    } catch (err) {
      toasts.document.error(err.message);
    } finally {
      replaceIdRef.current = null;
    }
  }

  function triggerReplace(id) {
    replaceIdRef.current = id;
    replaceRef.current?.click();
  }

  async function commitRename(id, name) {
    setRenaming(null);
    await fetch(`/api/documents/${id}`, {
      method: 'PUT',
      headers: { ...authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    load(currentParentId);
    toasts.document.renamed();
  }

  async function deleteNode(id) {
    await fetch(`/api/documents/${id}`, { method: 'DELETE', headers: authHeader });
    toasts.document.deleted();
    // if we deleted a folder we're inside, pop back
    if (path.some((p) => p.id === id)) {
      setPath((p) => p.filter((x) => x.id !== id));
    } else {
      load(currentParentId);
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Agency-wide resource library — decks, guides and signed documents."
        actions={
          <div className="d-flex gap-2">
            {can('documents', 'can_create') && (
              <button
                type="button"
                className="btn btn-light-primary"
                onClick={() => { setNewFolderMode(true); setNewFolderName(''); }}
              >
                <i className="ki-duotone ki-folder-add fs-4 me-1"><span className="path1" /><span className="path2" /></i>
                New Folder
              </button>
            )}
            {can('documents', 'can_create') && (
              <button type="button" className="btn btn-primary" onClick={() => uploadRef.current?.click()}>
                <i className="ki-duotone ki-cloud-add fs-4 me-1"><span className="path1" /><span className="path2" /></i>
                Upload File
              </button>
            )}
          </div>
        }
      />

      <input ref={uploadRef} type="file" multiple style={{ display: 'none' }} onChange={handleUpload} />
      <input ref={replaceRef} type="file" style={{ display: 'none' }} onChange={handleReplace} />

      {/* breadcrumb */}
      {path.length > 0 && (
        <nav className="mb-5">
          <ol className="breadcrumb breadcrumb-dot fw-semibold fs-6 mb-0">
            <li className="breadcrumb-item">
              <span className="text-primary cursor-pointer" onClick={() => setPath([])}>
                Documents
              </span>
            </li>
            {path.map((p, i) => (
              <li key={p.id} className="breadcrumb-item">
                {i < path.length - 1 ? (
                  <span className="text-primary cursor-pointer" onClick={() => navigateTo(i)}>
                    {p.name}
                  </span>
                ) : (
                  <span className="text-dark">{p.name}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* new folder inline input */}
      {newFolderMode && (
        <div className="mb-4 d-flex align-items-center gap-2">
          <i className="ki-duotone ki-folder fs-2 text-warning"><span className="path1" /><span className="path2" /></i>
          <input
            autoFocus
            className="form-control form-control-sm"
            style={{ width: 240 }}
            placeholder="Folder name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitNewFolder();
              if (e.key === 'Escape') { setNewFolderMode(false); setNewFolderName(''); }
            }}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={commitNewFolder}>Create</button>
          <button type="button" className="btn btn-sm btn-light" onClick={() => { setNewFolderMode(false); setNewFolderName(''); }}>Cancel</button>
        </div>
      )}

      {loading && <div className="text-muted fs-6 mb-4">Loading…</div>}

      {/* folders grid */}
      {folders.length > 0 && (
        <div className="row g-4 mb-6">
          {folders.map((f) => (
            <div className="col-sm-6 col-lg-3" key={f.id}>
              <div className="card h-100 cursor-pointer card-hover" onClick={() => openFolder(f)}>
                <div className="card-body d-flex align-items-center gap-3 py-4">
                  <i className="ki-duotone ki-folder text-warning" style={{ fontSize: '1.75rem', lineHeight: 1 }}>
                    <span className="path1" /><span className="path2" /><span className="path3" />
                  </i>
                  <div className="flex-grow-1 min-w-0">
                    {renaming === f.id ? (
                      <RenameInput value={f.name} onDone={(name) => commitRename(f.id, name)} />
                    ) : (
                      <div className="fw-semibold text-dark text-truncate fs-7">{f.name}</div>
                    )}
                  </div>
                  <div className="d-flex gap-1 align-items-center" onClick={(e) => e.stopPropagation()}>
                    {can('documents', 'can_update') && <ActionBtn icon="ki-pencil" title="Rename" onClick={() => setRenaming(f.id)} />}
                    {can('documents', 'can_delete') && <ActionBtn icon="ki-trash" title="Delete" tone="danger" onClick={() => setConfirmId(f.id)} />}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* files table */}
      {files.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title fw-bold">Files</h3>
          </div>
          <div className="card-body p-0">
            <table className="table align-middle table-row-dashed fs-6 gy-3 mb-0 px-6">
              <thead>
                <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
                  <th className="ps-6">Name</th>
                  <th>Size</th>
                  <th className="pe-6" />
                </tr>
              </thead>
              <tbody className="text-gray-600 fw-semibold">
                {files.map((f) => (
                  <tr key={f.id}>
                    <td className="ps-6">
                      <div className="d-flex align-items-center gap-2">
                        <i className={`ki-duotone ${fileIcon(f.name)} fs-2 text-primary`}>
                          <span className="path1" /><span className="path2" />
                        </i>
                        {renaming === f.id ? (
                          <RenameInput value={f.name} onDone={(name) => commitRename(f.id, name)} />
                        ) : (
                          <a
                            href={f.file_url}
                            className="text-dark"
                            onClick={(e) => { e.preventDefault(); setPreviewFile(f); }}
                          >
                            {f.name}
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="text-muted">{formatSize(f.size)}</td>
                    <td className="pe-6">
                      <div className="d-flex gap-1 justify-content-end">
                        {can('documents', 'can_update') && <ActionBtn icon="ki-cloud-add" title="Replace file" onClick={() => triggerReplace(f.id)} />}
                        {can('documents', 'can_delete') && <ActionBtn icon="ki-trash" title="Delete" tone="danger" onClick={() => setConfirmId(f.id)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmId}
        onConfirm={() => { deleteNode(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />

      <Modal
        open={!!previewFile}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name || 'Document'}
        width={900}
        footer={previewFile && (
          <div className="d-flex gap-2">
            <a href={previewFile.file_url} target="_blank" rel="noreferrer" className="btn btn-light-primary">
              Open in new tab
            </a>
            <a href={previewFile.file_url} download={previewFile.name} className="btn btn-primary">
              Download
            </a>
          </div>
        )}
      >
        {previewFile && (() => {
          const ext = (previewFile.name || '').split('.').pop().toLowerCase();
          if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
            return (
              <div className="text-center bg-light p-3" style={{ maxHeight: '65vh', overflow: 'auto' }}>
                <img src={previewFile.file_url} alt={previewFile.name} className="img-fluid rounded" style={{ maxHeight: '60vh', objectFit: 'contain' }} />
              </div>
            );
          }
          if (['mp4', 'webm', 'mov'].includes(ext)) {
            return (
              <video src={previewFile.file_url} controls style={{ width: '100%', maxHeight: '65vh', display: 'block' }} />
            );
          }
          return (
            <iframe
              src={previewFile.file_url}
              title={previewFile.name}
              style={{ width: '100%', height: '65vh', border: 0, display: 'block' }}
            />
          );
        })()}
      </Modal>

      {/* empty state */}
      {!loading && folders.length === 0 && files.length === 0 && !newFolderMode && (
        <div className="text-center py-20 text-muted">
          <div className="fs-3x mb-4">📁</div>
          <div className="fs-5 fw-semibold">This folder is empty</div>
          <div className="fs-7 mt-1">Create a folder or upload files to get started.</div>
        </div>
      )}
    </div>
  );
}
