export function talentFullName(talent, fallback = 'Talent') {
  if (!talent) return fallback;
  const joined = [talent.first_name, talent.last_name]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' ')
    .trim();
  if (joined) return joined;
  if (typeof talent.full_name === 'string' && talent.full_name.trim()) return talent.full_name.trim();
  return fallback;
}
