import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import { toasts } from '../../utils/toasts';
import DataTable from '../../components/tables/DataTable';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import AddAgentModal from './AddAgentModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import { useAuth } from '../../context/AuthContext';
import CalendlyEmbed from '../../components/calendly/CalendlyEmbed';

export default function Agents() {
  const { auth } = useAuth();
  const isAdmin = auth?.user?.type === 'admin';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editAgent, setEditAgent] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [passwordAgent, setPasswordAgent] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ── fetch ──
  useEffect(() => {
    fetch('/api/agents')
      .then((r) => r.json())
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // ── add ──
  async function handleAdd(formData) {
    const res = await fetch('/api/agents', { method: 'POST', body: formData });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.message || 'Unable to add agent.');
    }
    const agent = await res.json();
    setRows((r) => [agent, ...r]);
    setAddOpen(false);
  }

  // ── edit ──
  async function handleEdit(formData) {
    const res = await fetch(`/api/agents/${editAgent.id}`, { method: 'PUT', body: formData });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.message || 'Unable to update agent.');
    }
    const updated = await res.json();
    setRows((r) => r.map((x) => (x.id === updated.id ? updated : x)));
    setEditAgent(null);
  }

  // ── delete ──
  async function handleDelete(id) {
    await fetch(`/api/agents/${id}`, { method: 'DELETE' });
    setRows((r) => r.filter((x) => x.id !== id));
    toasts.agent.deleted();
  }

  function openPasswordModal(agent) {
    setPasswordAgent(agent);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  }

  async function handleChangePassword() {
    if (!passwordAgent || !isAdmin) return;
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    setPasswordError('');
    try {
      const res = await fetch(`/api/agents/${passwordAgent.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(auth?.access_token ? { Authorization: `Bearer ${auth.access_token}` } : {}),
        },
        body: JSON.stringify({
          password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Unable to change password (HTTP ${res.status}).`);
      }
      toasts.success(`Password updated for ${passwordAgent.first_name || ''} ${passwordAgent.last_name || ''}`.trim() || 'Password updated.');
      setPasswordAgent(null);
    } catch (err) {
      setPasswordError(err.message || 'Unable to change password.');
    } finally {
      setPasswordSaving(false);
    }
  }

  const columns = [
    {
      key: 'name', label: 'Name', render: (row) => (
        <div className="d-flex align-items-center">
          <Avatar name={`${row.first_name} ${row.last_name}`} src={row.profile_photo_url} size={35} className="me-3" />
          <span className="fw-semibold text-dark">{row.first_name} {row.last_name}</span>
        </div>
      ),
    },
    { key: 'division', label: 'Division', render: (row) => row.division?.name ?? '—' },
    { key: 'duty', label: 'Duty', render: (row) => row.duty?.name ?? '—' },
    { key: 'agency_number', label: 'Agency #', render: (row) => row.agency_number ?? '—' },
    { key: 'email', label: 'Email', render: (row) => row.email ?? '—' },
    { key: 'phone_number', label: 'Phone', render: (row) => row.phone_number ?? '—' },
    {
      key: 'actions', label: '', headerClassName: 'text-end px-3', className: 'text-end px-3', render: (row) => (
        <div className="d-flex gap-2 justify-content-end">
          {isAdmin && (
            <button
              type="button"
              className="btn btn-icon border-0 p-0"
              style={{ width: '28px', height: '28px', backgroundColor: '#fff8dd', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              title="Change Password"
              onClick={() => openPasswordModal(row)}
            >
              <i className="ki-duotone ki-key fs-7 text-warning"><span className="path1" /><span className="path2" /></i>
            </button>
          )}
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{ width: '28px', height: '28px', backgroundColor: '#f1f8ff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            title="Edit"
            onClick={() => setEditAgent(row)}
          >
            <i className="ki-duotone ki-pencil fs-7 text-primary"><span className="path1" /><span className="path2" /></i>
          </button>
          <button
            type="button"
            className="btn btn-icon border-0 p-0"
            style={{ width: '28px', height: '28px', backgroundColor: '#fff0f3', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            title="Delete"
            onClick={() => setConfirmId(row.id)}
          >
            <i className="ki-duotone ki-trash fs-7 text-danger"><span className="path1" /><span className="path2" /><span className="path3" /><span className="path4" /><span className="path5" /></i>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Agents"
        description="Everyone who works talent, bookings and accounts across the agency."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
            + Add Agent
          </button>
        }
      />

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-10 text-muted">Loading…</div>
          ) : (
            <DataTable
              columns={columns}
              data={rows}
              searchable
              searchKeys={['first_name', 'last_name']}
              searchPlaceholder="Search agents"
            />
          )}
        </div>
      </div>

      {/* Calendly Inline Widget */}
      {/* <CalendlyEmbed url="https://calendly.com/testuserdd123" />2 */}

      <AddAgentModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />
      <AddAgentModal open={!!editAgent} onClose={() => setEditAgent(null)} onSubmit={handleEdit} agent={editAgent} />
      <ConfirmDialog
        open={!!confirmId}
        onConfirm={() => { handleDelete(confirmId); setConfirmId(null); }}
        onCancel={() => setConfirmId(null)}
      />

      <Modal
        open={!!passwordAgent}
        onClose={() => !passwordSaving && setPasswordAgent(null)}
        title={
          passwordAgent
            ? `Change Password — ${`${passwordAgent.first_name || ''} ${passwordAgent.last_name || ''}`.trim() || passwordAgent.email}`
            : 'Change Password'
        }
        width={460}
        disableClose={passwordSaving}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setPasswordAgent(null)}
              disabled={passwordSaving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleChangePassword}
              disabled={passwordSaving}
            >
              {passwordSaving ? 'Saving…' : 'Update Password'}
            </button>
          </>
        }
      >
        {passwordError && (
          <div className="alert alert-danger py-2 px-3 mb-3 fs-7">{passwordError}</div>
        )}
        <div className="mb-3">
          <label className="form-label fw-semibold">New Password</label>
          <div className="input-group">
            <input
              type={showNewPassword ? 'text' : 'password'}
              className="form-control"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (passwordError) setPasswordError('');
              }}
              placeholder="Minimum 6 characters"
            />
            <button
              type="button"
              className="btn btn-light border"
              onClick={() => setShowNewPassword((v) => !v)}
              aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              title={showNewPassword ? 'Hide password' : 'Show password'}
            >
              <i className={`ki-duotone ${showNewPassword ? 'ki-eye-slash' : 'ki-eye'} fs-5`}>
                <span className="path1" /><span className="path2" /><span className="path3" />
                {showNewPassword && <span className="path4" />}
              </i>
            </button>
          </div>
        </div>
        <div>
          <label className="form-label fw-semibold">Confirm Password</label>
          <div className="input-group">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              className="form-control"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (passwordError) setPasswordError('');
              }}
              placeholder="Re-enter new password"
            />
            <button
              type="button"
              className="btn btn-light border"
              onClick={() => setShowConfirmPassword((v) => !v)}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              title={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              <i className={`ki-duotone ${showConfirmPassword ? 'ki-eye-slash' : 'ki-eye'} fs-5`}>
                <span className="path1" /><span className="path2" /><span className="path3" />
                {showConfirmPassword && <span className="path4" />}
              </i>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
