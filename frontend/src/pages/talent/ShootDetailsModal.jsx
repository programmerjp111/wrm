import { useEffect, useState } from 'react';
import Modal from '../../components/modals/Modal';
import { useAuth } from '../../context/AuthContext';
import { toasts } from '../../utils/toasts';

export default function ShootDetailsModal({ open, record, talentId, onClose, onSaved }) {
  const { auth } = useAuth();
  const [photographer, setPhotographer] = useState('');
  const [packageName, setPackageName] = useState('');
  const [shootDate, setShootDate] = useState('');
  const [shootTime, setShootTime] = useState('');
  const [location, setLocation] = useState('');
  const [milestone, setMilestone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !record) return;
    const sub = record.submission_data || {};
    setPhotographer(sub.photographer || '');
    setPackageName(sub.package_name || '');
    setShootDate(sub.shoot_date || '');
    setShootTime(sub.shoot_time || '');
    setLocation(sub.location || '');
    setMilestone(sub.milestone || '');
  }, [open, record]);

  async function handleSave() {
    if (!record || !talentId) return;
    setSubmitting(true);
    try {
      const user = auth?.user;
      const actorName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Agent';
      const res = await fetch(`/api/talents/${talentId}/records/${record.id}/shoot-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photographer: photographer.trim(),
          package_name: packageName.trim(),
          shoot_date: shootDate,
          shoot_time: shootTime.trim(),
          location: location.trim(),
          milestone,
          actor_id: user?.id || null,
          actor_name: actorName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to update shoot details.');

      toasts.success(
        data.journeyAdvance?.advanced
          ? `Shoot updated & stage "${data.journeyAdvance.completedStage}" completed!`
          : 'Shoot details saved.'
      );
      if (onSaved) onSaved(data);
      onClose();
    } catch (err) {
      toasts.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={record ? `Shoot Details — ${record.title}` : 'Shoot Details'}
      width={580}
      drawer
      disableClose={submitting}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save Shoot Details'}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="form-label fw-semibold">Photographer</label>
          <input
            className="form-control"
            value={photographer}
            onChange={(e) => setPhotographer(e.target.value)}
            placeholder="e.g. Jen Lobo"
          />
        </div>
        <div>
          <label className="form-label fw-semibold">Package</label>
          <input
            className="form-control"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder="e.g. Portfolio test — half day ($450)"
          />
        </div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Shoot Date</label>
            <input
              type="date"
              className="form-control"
              value={shootDate}
              onChange={(e) => setShootDate(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Shoot Time</label>
            <input
              className="form-control"
              value={shootTime}
              onChange={(e) => setShootTime(e.target.value)}
              placeholder="e.g. 10:00 AM"
            />
          </div>
        </div>
        <div>
          <label className="form-label fw-semibold">Location / Studio</label>
          <input
            className="form-control"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Studio B, Denver CO"
          />
        </div>
        <div>
          <label className="form-label fw-semibold">Shoot Milestone (optional)</label>
          <select className="form-select" value={milestone} onChange={(e) => setMilestone(e.target.value)}>
            <option value="">Confirmed / Scheduled</option>
            <option value="photoshoot_complete">Photoshoot Complete</option>
            <option value="images_received">Images Received</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
