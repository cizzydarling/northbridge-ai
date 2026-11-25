export function evidenceDifferences(profile, facts) {
  if (!profile || !facts) return [];
  return ['age', 'education'].filter(key => profile[key] != null && facts[key] != null && profile[key] !== facts[key]).map(key => ({
    key,
    profile: profile[key],
    declaration: facts[key]
  }));
}
export const educationName = (value, fr = false) => ({
  less_than_secondary: ['Below secondary', 'Avant le secondaire'],
  secondary: ['Secondary', 'Secondaire'],
  one_year: ['One-year credential', 'Diplôme d’un an'],
  two_year: ['Two-year credential', 'Diplôme de deux ans'],
  bachelor: ['Bachelor / three-year credential', 'Baccalauréat / diplôme de trois ans'],
  two_or_more: ['Two or more credentials', 'Deux diplômes ou plus'],
  master: ['Master / professional credential', 'Maîtrise / diplôme professionnel'],
  doctorate: ['Doctorate', 'Doctorat']
})[value]?.[fr ? 1 : 0] ?? value ?? (fr ? 'Non ajouté' : 'Not added');
