// Original link-directory metadata. No third-party descriptions, imagery or datasets.
export const canadaDestinations = [['AB', 'Alberta', 'Alberta', 'alberta', 'Prairies', 'Prairies'], ['BC', 'British Columbia', 'Colombie-Britannique', 'british-columbia', 'Pacific', 'Pacifique'], ['MB', 'Manitoba', 'Manitoba', 'manitoba', 'Prairies', 'Prairies'], ['NB', 'New Brunswick', 'Nouveau-Brunswick', 'new-brunswick', 'Atlantic', 'Atlantique'], ['NL', 'Newfoundland and Labrador', 'Terre-Neuve-et-Labrador', 'newfoundland-labrador', 'Atlantic', 'Atlantique'], ['NS', 'Nova Scotia', 'Nouvelle-Écosse', 'nova-scotia', 'Atlantic', 'Atlantique'], ['NT', 'Northwest Territories', 'Territoires du Nord-Ouest', 'northwest-territories', 'North', 'Nord'], ['NU', 'Nunavut', 'Nunavut', 'nunavut', 'North', 'Nord'], ['ON', 'Ontario', 'Ontario', 'ontario', 'Central', 'Centre'], ['PE', 'Prince Edward Island', 'Île-du-Prince-Édouard', 'prince-edward-island', 'Atlantic', 'Atlantique'], ['QC', 'Québec', 'Québec', 'quebec', 'Central', 'Centre'], ['SK', 'Saskatchewan', 'Saskatchewan', 'saskatchewan', 'Prairies', 'Prairies'], ['YT', 'Yukon', 'Yukon', 'yukon', 'North', 'Nord']].map(([code, en, fr, slug, regionEn, regionFr]) => ({
  code,
  en,
  fr,
  slug,
  regionEn,
  regionFr,
  territory: ['NT', 'NU', 'YT'].includes(code),
  source: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/provinces-territories/' + slug + '.html'
}));
export function destinationFor(value) {
  const input = String(value || '').trim().toLocaleLowerCase();
  return canadaDestinations.find(p => [p.code, p.en, p.fr, p.slug].some(v => v.toLocaleLowerCase() === input)) || null;
}
export const discoverySources = {
  provinces: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/provinces-territories.html',
  programs: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html',
  quebec: 'https://www.quebec.ca/en/immigration',
  language: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/language-skills.html',
  citizenship: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/test.html',
  credentials: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessment.html'
};
