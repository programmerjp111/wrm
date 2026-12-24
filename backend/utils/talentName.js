function getTalentFullName(talent, fallback = '') {
  if (!talent) return fallback;
  const name = [talent.first_name, talent.last_name]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' ')
    .trim();
  if (name) return name;
  if (typeof talent.full_name === 'string' && talent.full_name.trim()) return talent.full_name.trim();
  return fallback;
}

module.exports = { getTalentFullName };
