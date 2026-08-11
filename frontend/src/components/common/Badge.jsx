const TONE_ALIASES = { muted: 'secondary', pink: 'danger' };

export default function Badge({ tone = 'primary', children, className = '' }) {
  const resolved = TONE_ALIASES[tone] || tone;
  return (
    <span className={`badge badge-light-${resolved} fw-bold ${className}`}>
      {children}
    </span>
  );
}
