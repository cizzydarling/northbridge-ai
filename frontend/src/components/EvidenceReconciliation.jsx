import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { assessmentLink } from '../utils/assessmentWorkspace';
import { evidenceDifferences, educationName } from '../utils/assessmentEvidence';
export default function EvidenceReconciliation({
  profile,
  facts,
  calculated = false
}) {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en;
  const location = useLocation();
  const review = assessmentLink(location, 'crs').replace('#assess-my-options', '#crs-declarations');
  const differences = evidenceDifferences(profile, facts);
  if (!differences.length) return null;
  return <section className="evidence-reconciliation" aria-label={tr('Profile and CRS differences', 'Différences entre le profil et le SCG')}><h3>{tr('Different information to review', 'Des renseignements différents à vérifier')}</h3><p>{tr('Your general profile and CRS-specific declarations are separate. A difference can be intentional; it is not automatically an error.', 'Votre profil général et vos déclarations SCG sont distincts. Une différence peut être intentionnelle ; ce n’est pas automatiquement une erreur.')}</p><dl>{differences.map(item => <div key={item.key}><dt>{item.key === 'age' ? tr('Age', 'Âge') : tr('Education', 'Études')}</dt><dd>{tr('Profile', 'Profil')} : {item.key === 'education' ? educationName(item.profile, fr) : item.profile} · {calculated ? tr('Used in calculation', 'Utilisé pour le calcul') : tr('CRS declaration', 'Déclaration SCG')} : {item.key === 'education' ? educationName(item.declaration, fr) : item.declaration}</dd></div>)}</dl><p>{tr('Credential qualification still needs explicit evidence. General education alone does not qualify a CRS credential. Nothing is overwritten.', 'La qualification du diplôme nécessite des preuves explicites. Les études générales ne suffisent pas à qualifier un diplôme SCG. Aucun renseignement n’est remplacé.')}</p><nav><Link to="/profile">{tr('Review my profile', 'Vérifier mon profil')}</Link><Link to={review}>{tr('Review CRS declarations', 'Vérifier les déclarations SCG')}</Link></nav></section>;
}
