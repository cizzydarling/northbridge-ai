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

// Original destination-specific research prompts, not factual suitability claims.
export const destinationQuestions = {
 AB:['Compare the Alberta cities you are considering, then research occupation licensing and newcomer services.','Comparez les villes albertaines envisagées, puis renseignez-vous sur les permis professionnels et les services d’établissement.'],
 BC:['Choose a British Columbia community before researching local work, study and travel requirements.','Choisissez une collectivité britanno-colombienne avant de vérifier les conditions locales de travail, d’études et de déplacement.'],
 MB:['Research the Manitoba community and settlement organization relevant to your intended destination.','Recherchez la collectivité manitobaine et l’organisme d’établissement correspondant à votre destination.'],
 NB:['Consider your preferred service language and research the New Brunswick community you intend to join.','Précisez votre langue de service préférée et renseignez-vous sur la collectivité néo-brunswickoise envisagée.'],
 NL:['Choose the Newfoundland and Labrador community first, then check transport and newcomer-service access.','Choisissez d’abord une collectivité de Terre-Neuve-et-Labrador, puis vérifiez les déplacements et les services d’établissement.'],
 NS:['Research your intended Nova Scotia community and the occupation or institution relevant to your plans.','Renseignez-vous sur la collectivité néo-écossaise visée et la profession ou l’établissement lié à votre projet.'],
 NT:['Research the specific Northwest Territories community, travel arrangements and local services before planning.','Renseignez-vous sur la collectivité des Territoires du Nord-Ouest, les déplacements et les services locaux avant de planifier.'],
 NU:['Start with your intended Nunavut community and research language, travel and essential-service arrangements.','Commencez par la collectivité nunavoise visée et vérifiez les langues, les déplacements et l’accès aux services essentiels.'],
 ON:['Narrow your Ontario research to a city or region, then check occupation and education requirements.','Ciblez une ville ou une région ontarienne, puis vérifiez les exigences professionnelles et scolaires.'],
 PE:['Research your intended Prince Edward Island community and the services relevant to your household.','Renseignez-vous sur la collectivité de l’Île-du-Prince-Édouard visée et les services utiles à votre ménage.'],
 QC:['Review Québec selection requirements separately from federal admission requirements and research French-language needs.','Examinez séparément la sélection québécoise et l’admission fédérale, puis vérifiez les besoins en français.'],
 SK:['Research the Saskatchewan city or community you prefer and verify requirements for your occupation.','Renseignez-vous sur la ville ou la collectivité saskatchewanaise souhaitée et les exigences de votre profession.'],
 YT:['Research your intended Yukon community, travel arrangements and newcomer-service availability.','Renseignez-vous sur la collectivité yukonnaise visée, les déplacements et les services d’établissement disponibles.']
};
