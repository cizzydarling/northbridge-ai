import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { commandObjective } from '../utils/commandCentre';
export default function WorkspaceContext({
  view
}) {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    f = view.facts,
    key = commandObjective(f.caseType).key;
  const objective = {
    residence: tr('Permanent residence', 'Résidence permanente'),
    study: tr('Study', 'Études'),
    work: tr('Work', 'Travail'),
    visit: tr('Visit', 'Visite'),
    family: tr('Family sponsorship', 'Parrainage familial'),
    explore: tr('Explore', 'Explorer')
  }[key];
  return <section className="assessment-context assessment-context-compact" aria-label={tr('Assessment context', 'Contexte de l’évaluation')}><div><span>{tr('Active case', 'Dossier actif')} #{f.caseId}</span><h2>{view.context.case.case_title || tr('My preparation', 'Ma préparation')}</h2><p>{tr('Objective', 'Objectif')} : {objective}</p></div><nav><Link to="/applications">{tr('Change case', 'Changer de dossier')}</Link><Link to="/household">{tr('Household', 'Ménage')} · {f.people ?? tr('Unavailable', 'Indisponible')}</Link><Link to="/profile">{tr('Review profile', 'Vérifier le profil')}</Link></nav></section>;
}
