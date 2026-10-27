export default function Avatar({ name, src, size = 40, className = '' }) {
  const initials = name
    ? name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <div
      className={`symbol symbol-circle symbol-${size}px ${className}`}
      title={name}
    >
      {src ? (
<<<<<<< HEAD
        <img src={src} alt={name} />
=======
        <img src={src} alt={name} style={{ objectFit: 'cover' }} />
>>>>>>> staging
      ) : (
        <span className="symbol-label bg-light-primary text-primary fw-bold">
          {initials}
        </span>
      )}
    </div>
  );
}
