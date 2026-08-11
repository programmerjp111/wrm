// Keenicons (the demo1/Metronic icon font) ships three families: outline,
// duotone and solid. Single-glyph icons render with just the family class;
// duotone icons are built from stacked <span class="pathN"> layers, and the
// path count differs per icon, so callers can't just guess a number of
// spans. This table is the subset of icons this app actually uses, checked
// against demo1's plugins.bundle.css.
const DUOTONE_PATHS = {
  magnifier: 2, cross: 2, filter: 2, sms: 2, 'notification-bing': 3,
  'abstract-14': 2, 'element-11': 4, people: 5, document: 2, dollar: 3,
  calendar: 2, 'chart-simple': 4, 'graph-up': 6, 'setting-2': 2,
  'profile-circle': 3, 'exit-up': 2, 'check-circle': 2, time: 2, send: 2,
  'message-text-2': 3, 'arrow-left': 2, 'arrow-right': 2,
  'black-left-line': 2, 'black-right-line': 2, 'search-list': 3, pencil: 2,
  trash: 5, eye: 3, picture: 2, file: 2, folder: 2, user: 2, 'user-tick': 3,
  tag: 3, briefcase: 2, route: 4, speaker: 3, 'check-square': 2,
  'dots-square': 4, 'dots-vertical': 3,
};

export default function Icon({ name, className = '' }) {
  const pathCount = DUOTONE_PATHS[name];

  if (!pathCount) {
    return <i className={`ki-solid ki-${name} ${className}`}></i>;
  }

  return (
    <i className={`ki-duotone ki-${name} ${className}`}>
      {Array.from({ length: pathCount }, (_, i) => (
        <span className={`path${i + 1}`} key={i}></span>
      ))}
    </i>
  );
}
