import { useHealth } from './HealthProvider';

export default function ConnectionBanner() {
  const { online, checking } = useHealth();

  if (checking || online) return null;

  return (
    <div
      className="d-flex align-items-center gap-3 px-6 py-3"
      style={{ background: '#fff3cd', borderBottom: '1px solid #ffc107' }}
    >
      <span style={{ fontSize: 20 }}>⚠️</span>
      <div>
        <div className="fw-bold text-dark fs-7">Unable to reach the server</div>
        <div className="text-muted fs-8">
          The backend or database may be down. Data shown may be outdated and changes cannot be saved.
          Retrying automatically…
        </div>
      </div>
    </div>
  );
}
