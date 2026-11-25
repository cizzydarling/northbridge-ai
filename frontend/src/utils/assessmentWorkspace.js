export const assessmentTabs = ['overview', 'eligibility', 'crs', 'noc', 'pathways', 'simulations', 'strategy'];
export function assessmentTab(location) {
  const requested = new URLSearchParams(location.search).get('assessment');
  return assessmentTabs.includes(requested) ? requested : location.pathname.endsWith('/simulator') ? 'simulations' : 'overview';
}
export function assessmentLink(location, tab) {
  const params = new URLSearchParams(location.search);
  params.set('assessment', tab);
  return `${location.pathname}?${params}#assess-my-options`;
}
export function assessmentEntry(location) {
  return location.pathname.endsWith('/simulator') || location.hash === '#assess-my-options' || assessmentTabs.includes(new URLSearchParams(location.search).get('assessment'));
}
export function scenarioFacts(facts, changes) {
  const next = {
    ...facts
  };
  for (const key of ['age', 'education', 'canadian_work_years', 'foreign_work_years', 'spouse_status', 'provincial_nomination']) {
    if (changes[key] == null || changes[key] === '') continue;
    if (key.endsWith('_work_years') && facts.work_periods != null) continue;
    next[key] = ['age', 'canadian_work_years', 'foreign_work_years'].includes(key) ? Number(changes[key]) : key === 'provincial_nomination' ? changes[key] === 'true' : changes[key];
  }
  return next;
}
