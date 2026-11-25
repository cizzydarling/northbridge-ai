import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from './Layout';
import PreparationNavigation from './PreparationNavigation';
import useCommandOverview from '../hooks/useCommandOverview';
import { NextActionPanel } from './PremiumWorkspacePrimitives';
import { workspaceText } from '../content/premiumWorkspaceCopy';
import { commandObjective, commandRoadmap } from '../utils/commandCentre';
import { participantCounts, preparationDestination } from '../utils/preparationWorkspace';
export default function PreparationWorkspace() {
  const location = useLocation(),
    {
      i18n,
      t
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en;
  const requested = new URLSearchParams(location.search).get('case_id') || undefined;
  const {
      view,
      ready,
      retry
    } = useCommandOverview(requested),
    roadmap = new URLSearchParams(location.search).get('preparation') === 'roadmap';
  const f = ready ? view.facts : null,
    counts = ready ? participantCounts(view.context) : null;
  const objective = f ? commandObjective(f.caseType) : null;
  const labels = {
    residence: tr('Permanent residence', 'Résidence permanente'),
    study: tr('Study permit', 'Permis d’études'),
    work: tr('Work permit', 'Permis de travail'),
    visit: tr('Visitor visa', 'Visa de visiteur'),
    family: tr('Family sponsorship', 'Parrainage familial'),
    explore: tr('Explore', 'Explorer')
  };
  const unavailable = tr('Unavailable', 'Indisponible');
  return <Layout><div className="preparation-workspace" data-testid="preparation-workspace" data-state={ready ? 'ready' : view.state}><header><p className="assessment-eyebrow">{tr('Your personal case workspace', 'Votre espace de préparation personnel')}</p><h1>{tr('My Preparation', 'Ma préparation')}</h1><p>{tr('Your saved answers, participants, evidence and drafts — connected to the case you choose.', 'Vos réponses, participants, preuves et brouillons enregistrés — reliés au dossier choisi.')}</p></header><PreparationNavigation caseId={f?.caseId} />{!ready ? view.state === 'error' ? <p role="alert">{tr('Preparation could not be loaded. Existing records have not changed.', 'La préparation n’a pas pu être chargée. Les dossiers existants n’ont pas changé.')} <button onClick={retry}>{tr('Retry', 'Réessayer')}</button></p> : <p role="status">{tr('Loading your preparation…', 'Chargement de votre préparation…')}</p> : <>
  <section className="prep-case" aria-label={tr('Preparation case', 'Dossier de préparation')}><div><span>{view.context.case.is_active ? tr('Active case', 'Dossier actif') : tr('Selected case', 'Dossier sélectionné')} #{f.caseId}</span><h2>{view.context.case.case_title || labels[objective.key]}</h2><p>{labels[objective.key]} · {tr('Participants selected for this case', 'Participants sélectionnés pour ce dossier')} : {counts?.selected ?? unavailable}</p></div><nav><Link to={'/applications?case_id=' + f.caseId}>{tr('Manage case participants', 'Gérer les participants du dossier')}</Link><Link to={"/household?case_id=" + f.caseId}>{tr('Manage household', 'Gérer le ménage')}</Link></nav></section>
  <p className="preparation-caption">{tr('Household membership, selected participants and accompanying status are different. These counts do not determine legal family size or dependency eligibility.', 'Les membres du ménage, les participants sélectionnés et le statut d’accompagnement sont distincts. Ces nombres ne déterminent ni la taille légale de la famille ni l’admissibilité comme personne à charge.')}</p>
  {view.partial && <p role="status">{tr('Some records are unavailable. They are not treated as empty or completed.', 'Certains dossiers sont indisponibles. Ils ne sont pas considérés comme vides ou terminés.')}</p>}
  {roadmap ? <section className="prep-panel"><h2>{tr('Your preparation roadmap', 'Votre feuille de route de préparation')}</h2><p>{tr('Suggested organization activities, not mandatory immigration requirements or deadlines.', 'Activités d’organisation suggérées, pas des exigences obligatoires d’immigration ni des échéances.')}</p><ol className="prep-roadmap">{commandRoadmap(f).map(step => <li key={step.id}><Link to={preparationDestination(location, step.path, f.caseId)}>{t('command.steps.' + step.id)}</Link><span>{t('command.state.' + step.state)}</span></li>)}</ol><NextActionPanel facts={f} /></section> : <>
   <div className="prep-summary-grid">{[[tr('Saved Forms', 'Formulaires enregistrés'), f.saved ? tr('Recorded', 'Enregistrés') : f.savedState === 'absent' ? tr('Not started', 'Non commencés') : unavailable, '/forms?case_id=' + f.caseId], [tr('Document records', 'Fiches documentaires'), f.documents === null ? unavailable : f.documents.length, '/documents?case_id=' + f.caseId], [tr('Saved case drafts', 'Brouillons du dossier'), f.drafts === null ? unavailable : f.drafts.length, '/documents/generator?case_id=' + f.caseId]].map(([title, value, path]) => <section className="prep-panel" key={title}><h2>{title}</h2><strong className="prep-value">{value}</strong><Link to={path}>{tr('Continue', 'Continuer')} →</Link></section>)}</div>
   <div className="prep-main-grid"><section className="prep-panel"><h2>{tr('Continue the next activity', 'Poursuivre la prochaine activité')}</h2><NextActionPanel facts={f} copy={{
                ...workspaceText(i18n.language),
                specificActions: true
              }} /><p className="preparation-caption">{tr('Organization suggestions only. A saved record is not proof of submission readiness.', 'Suggestions d’organisation seulement. Un enregistrement ne prouve pas que la demande est prête au dépôt.')}</p></section><section className="prep-panel"><h2>{tr('Case participants', 'Participants du dossier')}</h2><dl>{[[tr('Accompanying', 'Accompagnants'), counts?.accompanying], [tr('Not accompanying', 'Non accompagnants'), counts?.nonAccompanying], [tr('Participation unknown', 'Participation inconnue'), counts?.unknown]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? unavailable}</dd></div>)}</dl><Link to={'/applications?case_id=' + f.caseId}>{tr('Review participation', 'Vérifier la participation')}</Link><h3>{tr('Assessment evidence', 'Preuves d’évaluation')}</h3><p>{f.languageState === 'recorded' ? tr('Selected language results recorded; validity still needs review.', 'Résultats linguistiques sélectionnés enregistrés ; leur validité reste à vérifier.') : f.languageState === 'unknown' ? tr('Language evidence unavailable.', 'Preuves linguistiques indisponibles.') : tr('Language evidence missing or needs review.', 'Preuves linguistiques manquantes ou à vérifier.')}</p><Link to={'/strategy?case_id=' + f.caseId + '&assessment=crs#assess-my-options'}>{tr('Review this case’s assessment', 'Vérifier l’évaluation de ce dossier')}</Link></section></div>
   <section className="prep-panel"><h2>{tr('Recorded work', 'Travail enregistré')}</h2><p>{tr('Only existing saved timestamps are shown. No activity or deadline is inferred.', 'Seules les dates des enregistrements existants sont affichées. Aucune activité ni échéance n’est déduite.')}</p><ul>{f.saved && <li><Link to={'/forms?case_id=' + f.caseId}>{tr('Saved Forms answers', 'Réponses des formulaires enregistrées')}</Link> · {new Date(f.saved.updated_at).toLocaleDateString(i18n.language)}</li>}{f.drafts?.slice(0, 5).map(d => <li key={'draft' + d.id}><Link to={'/documents/generator?case_id=' + f.caseId + '#case-drafts'}>{d.title}</Link> · {tr('Draft revision', 'Version du brouillon')} {d.revision}{d.updated_at && ' · ' + new Date(d.updated_at).toLocaleDateString(i18n.language)}</li>)}{f.documents?.slice(0, 5).map(d => <li key={'document' + d.id}><Link to={'/documents?case_id=' + f.caseId}>{d.document_name}</Link> · {d.file_name ? tr('Uploaded file recorded', 'Fichier téléversé enregistré') : tr('Checklist record; no uploaded file', 'Fiche de suivi ; aucun fichier téléversé')}</li>)}</ul>{!f.saved && f.drafts?.length === 0 && f.documents?.length === 0 && <p>{tr('No saved preparation yet. Begin with your recorded profile or Forms.', 'Aucune préparation enregistrée. Commencez par votre profil ou les formulaires.')}</p>}</section>
  </>}
  <nav className="prep-related"><Link to={'/self/application?case_id=' + f.caseId + '&preparation=tools'}>{tr('Saved preparation options', 'Options de préparation enregistrée')}</Link><Link to="/chat">{tr('Ask the Assistant about preparation', 'Interroger l’Assistant sur la préparation')}</Link><Link to={"/strategy?case_id=" + f.caseId}>{tr('Explore official references', 'Explorer les références officielles')}</Link></nav><p className="preparation-caption">{tr('Worksheets and generated drafts are not official government forms or a submitted application. Review all facts and applicable official instructions.', 'Les fiches de préparation et les brouillons générés ne sont ni des formulaires gouvernementaux officiels ni une demande soumise. Vérifiez tous les faits et les instructions officielles applicables.')}</p>
 </>}</div></Layout>;
}
