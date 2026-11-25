export function discoveryDestination(location, target) {
  const next = new URL(target, 'https://local.invalid'),
    params = new URLSearchParams(location.search);
  for (const key of ['content', 'context', 'additional_instructions', 'discovery', 'learning', 'section', 'tab', 'provider', 'target_language']) params.delete(key);
  for (const [key, value] of next.searchParams) params.set(key, value);
  return next.pathname + (params.size ? '?' + params : '') + next.hash;
}
export function safeOfficialLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
export function careerRecordKind(link) {
  if (link.kind === 'posting' || link.source === 'Job Bank XML') return 'posting';
  return link.kind === 'occupation_reference' ? 'occupation_reference' : 'official_search';
}
export function practiceSummary(sessions) {
  if (!Array.isArray(sessions)) return null;
  return {
    recorded: sessions.length,
    english: sessions.filter(s => s.target_language === 'en').length,
    french: sessions.filter(s => s.target_language === 'fr').length
  };
}
