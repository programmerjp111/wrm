const TONE_ALIASES = { muted: 'secondary', pink: 'danger' };

export default function Badge({ tone = 'primary', children, className = '' }) {
  const resolved = TONE_ALIASES[tone] || tone;
<<<<<<< HEAD
=======
  if (resolved === 'dark') {
    return (
      <span
        className={`badge rounded-pill fw-semibold ${className}`}
        style={{
          backgroundColor: '#1e293b',
          color: '#ffffff',
          fontWeight: 600,
          padding: '4px 10px',
          fontSize: '12px',
        }}
      >
        {children}
      </span>
    );
  }
  if (resolved === 'primary') {
    return (
      <span
        className={`badge rounded-pill fw-semibold ${className}`}
        style={{
          backgroundColor: '#e0eeff',
          color: '#0066fe',
          fontWeight: 600,
          padding: '4px 10px',
          fontSize: '12px',
        }}
      >
        {children}
      </span>
    );
  }
>>>>>>> staging
  return (
    <span className={`badge badge-light-${resolved} fw-bold ${className}`}>
      {children}
    </span>
  );
}
