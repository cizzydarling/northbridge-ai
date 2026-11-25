import WorkspaceContext from './WorkspaceContext';
import EvidenceReconciliation from './EvidenceReconciliation';
import StrategyInsights from './StrategyInsights';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useAssessmentContext from '../hooks/useAssessmentContext';
import { assessmentTabs, assessmentTab, assessmentLink } from '../utils/assessmentWorkspace';
import { getCurrentUserLocal, getToken, getApplicationContext, getMyStrategy, suggestNOC, sendAIMessage } from '../api';
import { commandObjective } from '../utils/commandCentre';
import ProgramReferences from './ProgramReferences';
import CommercialCrsWorkspace from './CommercialCrsWorkspace';
import CrsReadiness from './CrsReadiness';
import { NocMatchQualification } from './NocMatchPresentation';
import '../styles/assessment-workspace.css';
const names = {
  en: ['Overview', 'Eligibility', 'CRS', 'Occupation / NOC', 'Pathways / PNP', 'Simulations', 'Strategy'],
  fr: ['Vue d’ensemble', 'Admissibilité', 'SCG', 'Profession / CNP', 'Parcours / PCP', 'Simulations', 'Stratégie']
};
function OwnedAction({
  view,
  kind,
  fr
}) {
  const [state, setState] = useState({}),
    epoch = useRef(0),
    active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const tr = (en, french) => fr ? french : en;
  const actionLocation = useLocation();
  async function run() {
    const generation = ++epoch.current;
    setState({
      busy: true
    });
    const valid = () => active.current && generation === epoch.current && getToken() === view.token && getCurrentUserLocal()?.id === view.owner;
    try {
      const profile = view.facts.profile;
      const response = kind === 'noc' ? await suggestNOC({
        occupation: profile?.occupation,
        duties: profile?.job_duties?.split(/\n|;/).filter(Boolean),
        job_description: profile?.job_description,
        language: fr ? 'fr' : 'en'
      }) : kind === 'strategy' ? await getMyStrategy(fr ? 'fr' : 'en') : await sendAIMessage({
        language: fr ? 'fr' : 'en',
        message: tr('Explain the difference between a deterministic CRS ranking estimate and program eligibility, and how to organize missing evidence. Do not calculate a score or recommend a best immigration pathway.', 'Explique la différence entre une estimation déterministe du classement SCG et l’admissibilité à un programme, et comment organiser les preuves manquantes. Ne calcule pas de score et ne recommande pas de meilleur parcours d’immigration.')
      });
      const latest = (await getApplicationContext()).data;
      if (latest.case_id !== view.context.case_id) throw new Error('Active case changed');
      if (kind === 'strategy' && response.data.case_context?.case_id !== view.context.case_id) throw new Error('Strategy case changed');
      if (valid()) setState({
        data: response.data
      });
    } catch {
      if (valid()) setState({
        error: true
      });
    }
  }
  return <div className="assessment-action"><button type="button" disabled={state.busy || kind === 'noc' && !view.facts.profile?.occupation} onClick={run}>{kind === 'noc' ? tr('Suggest a NOC from my occupation', 'Suggérer une CNP à partir de ma profession') : kind === 'strategy' ? tr('Load existing strategy information', 'Charger les renseignements de stratégie') : tr('Explain ranking and evidence with AI', 'Comprendre le classement et les preuves avec l’IA')}</button>
  {state.busy && <p role="status">{tr('Loading…', 'Chargement…')}</p>}{state.error && <p role="alert">{tr('Information unavailable. No profile changed.', 'Renseignements indisponibles. Aucun profil modifié.')}</p>}
  {state.data && kind === 'noc' && <div role="status"><h3>{state.data.suggested_noc} · {state.data.suggested_title}</h3><p>{tr('Suggestion only. Compare your actual duties with the official classification. Your recorded NOC has not changed; no separate confirmation is inferred.', 'Suggestion seulement. Comparez vos tâches réelles avec la classification officielle. La CNP enregistrée n’a pas changé ; aucune confirmation distincte n’est présumée.')}</p><p>{tr('The suggestion uses heuristic text and duties similarity. It is not a probability that the classification is correct.', 'La suggestion utilise une similarité heuristique du texte et des tâches. Ce n’est pas une probabilité que la classification soit correcte.')}</p><NocMatchQualification language={fr ? 'fr' : 'en'} /><p>{Array.isArray(state.data.why) ? state.data.why.join(" · ") : state.data.why}</p><Link to="/profile">{tr('Review occupation and duties', 'Vérifier la profession et les tâches')}</Link></div>}
  {state.data && kind === 'strategy' && <section className="strategy-service-output" role="status"><h3>{tr('Available planning information', 'Renseignements de préparation disponibles')}</h3><p>{tr('The current service intentionally returns informational preparation. Personalized eligibility, pathway rankings and approval predictions are withheld by the server for all plans; this is not an AI-provider error.', 'Le service actuel fournit volontairement une préparation informative. Le serveur ne fournit pas d’admissibilité personnalisée, de classement des parcours ni de prédiction d’approbation, quel que soit le forfait ; ce n’est pas une erreur du fournisseur d’IA.')}</p><p>{tr('Analytical export is unavailable for every plan. Existing paid drafting and document access keep their own access rules.', 'L’export analytique est indisponible pour tous les forfaits. Les droits existants de rédaction et de documents payants conservent leurs propres règles.')}</p><dl><div><dt>{tr('Planning jurisdiction', 'Lieu de préparation')}</dt><dd>{state.data.program_registry?.jurisdiction || tr('Unknown', 'Inconnu')}</dd></div><div><dt>{tr('Household participants', 'Participants du ménage')}</dt><dd>{state.data.household_context?.family_size ?? tr('Unavailable', 'Indisponible')}</dd></div></dl><Link to={assessmentLink(actionLocation, 'pathways')}>{tr('Explore source-reviewed pathway references', 'Explorer les références de parcours vérifiées à la source')}</Link></section>}
  {state.data && kind === 'strategy' && state.data.family_document_requirements?.length > 0 && <section><h3>{tr('Family evidence to review', 'Preuves familiales à vérifier')}</h3><ul>{state.data.family_document_requirements.filter(item => item.case_id === view.context.case_id).map(item => <li key={item.id}>{item.label}</li>)}</ul><p>{tr('Organization suggestions only. Applicability and official requirements still need verification.', 'Suggestions d’organisation seulement. L’applicabilité et les exigences officielles restent à vérifier.')}</p></section>}
  {state.data && kind === 'ai' && <div role="status"><p>{state.data.ai_status === 'unavailable' || state.data.response_mode === 'fallback' ? tr('AI unavailable — informational fallback', 'IA indisponible — information de secours') : state.data.ai_status === 'available' ? tr('AI explanation — verify against the authoritative result', 'Explication de l’IA — vérifier avec le résultat faisant autorité') : tr('Informational response — no AI calculation', 'Réponse informative — aucun calcul par l’IA')}</p><p>{typeof state.data.reply === 'string' && state.data.reply || tr('Open the Assistant for the supported response.', 'Ouvrez l’Assistant pour la réponse prise en charge.')}</p></div>}
 </div>;
}
function Content({
  view,
  tab,
  location,
  fr
}) {
  const tr = (en, french) => fr ? french : en,
    [result, setResult] = useState(null);
  const f = view.facts,
    p = f.profile,
    objective = commandObjective(f.caseType),
    residence = f.caseType === 'permanent_residence';
  const link = t => assessmentLink(location, t);
  const educationLabels = {
    less_than_secondary: tr('Below secondary', 'Avant le secondaire'),
    secondary: tr('Secondary', 'Secondaire'),
    one_year: tr('One-year credential', 'Diplôme d’un an'),
    two_year: tr('Two-year credential', 'Diplôme de deux ans'),
    bachelor: tr('Bachelor / three-year credential', 'Baccalauréat / diplôme de trois ans'),
    two_or_more: tr('Two or more credentials', 'Deux diplômes ou plus'),
    master: tr('Master / professional credential', 'Maîtrise / diplôme professionnel'),
    doctorate: tr('Doctorate', 'Doctorat')
  };
  const state = (value, known = true) => !known ? tr('Unavailable', 'Indisponible') : value == null || value === '' ? tr('Not added', 'Non ajouté') : String(value);
  const languages = {
    missing: tr('Language results not added', 'Résultats linguistiques non ajoutés'),
    unknown: tr('Language evidence unavailable', 'Preuves linguistiques indisponibles'),
    needs_review: tr('Language evidence needs review', 'Preuves linguistiques à vérifier'),
    recorded: tr('Selected language results added', 'Résultats linguistiques sélectionnés ajoutés')
  };
  return <>
  <WorkspaceContext view={view} />
  {view.partial && <p role="status">{tr('Some information could not be loaded. Unavailable evidence is not treated as an empty answer.', 'Certains renseignements n’ont pas pu être chargés. Une preuve indisponible n’est pas traitée comme une réponse vide.')}</p>}
  {view.invalidated && <p className="assessment-notice" role="status">{tr('Context or evidence refreshed. Any earlier result is no longer shown; calculate again from current evidence.', 'Contexte ou preuves actualisés. Tout résultat antérieur n’est plus affiché ; recalculez avec les preuves actuelles.')}</p>}
  {tab === 'overview' && <>
  <EvidenceReconciliation profile={p} facts={view.preparation?.facts} />
   <section className="assessment-intro"><div><p className="assessment-eyebrow">{tr('Your evidence, connected', 'Vos preuves, reliées')}</p><h2>{tr('Understand what you know. See what is missing.', 'Comprenez vos renseignements. Repérez ce qui manque.')}</h2><p>{tr('Review your recorded facts before exploring criteria or comparing assumptions. A planning case does not establish eligibility.', 'Vérifiez vos renseignements avant de consulter les critères ou de comparer des hypothèses. Un dossier de préparation ne prouve pas l’admissibilité.')}</p><Link className="assessment-primary" to={residence ? link('crs') : objective.resource}>{residence ? tr('View my CRS assessment', 'Voir mon évaluation SCG') : tr('Explore resources for my objective', 'Explorer les ressources pour mon objectif')}</Link></div><aside><h3>{tr('Evidence to review', 'Preuves à vérifier')}</h3><p>{languages[f.languageState]}</p><p>{view.preparation ? tr('Ranking declarations available to review', 'Déclarations de classement à vérifier') : tr('Ranking declarations unavailable', 'Déclarations de classement indisponibles')}</p>{view.preparation && <p>{tr('Saved ranking age', 'Âge de classement enregistré')} : {state(view.preparation.facts?.age)} · {tr('Education', 'Études')} : {state(educationLabels[view.preparation.facts?.education] || view.preparation.facts?.education)}. {tr('These separate declarations may differ from your profile. Review them before calculating.', 'Ces déclarations distinctes peuvent différer de votre profil. Vérifiez-les avant le calcul.')}</p>}<Link to="/profile?section=language#language-evidence">{tr('Add or review language results', 'Ajouter ou vérifier les résultats linguistiques')}</Link></aside></section>
   <div className="assessment-grid"><section className="assessment-card"><h2>{tr('Recorded profile', 'Profil enregistré')}</h2><dl>{[[tr('Age', 'Âge'), p?.age], [tr('Education', 'Études'), educationLabels[p?.education] || p?.education], [tr('Occupation', 'Profession'), p?.occupation], [tr('Recorded NOC', 'CNP enregistrée'), p?.noc_code], [tr('Settlement preference', 'Lieu souhaité'), p?.preferred_province]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{state(value, p !== null)}</dd></div>)}</dl><p>{tr('User-entered facts; qualifications and duties still require verification.', 'Renseignements déclarés ; les qualifications et les tâches restent à vérifier.')}</p></section><section className="assessment-card"><h2>{tr('Ranking is not eligibility', 'Le classement n’est pas l’admissibilité')}</h2><p>{result?.baseline.score != null ? `${tr('Conditional CRS estimate', 'Estimation SCG conditionnelle')} : ${result.baseline.score} / ${result.baseline.maximum_points}` : tr('No current CRS result calculated in this workspace. Missing evidence can withhold the total.', 'Aucun résultat SCG actuel calculé dans cet espace. Les preuves manquantes peuvent empêcher le total.')}</p><p>{residence ? tr('Check source-reviewed program criteria separately. No invitation or approval is predicted.', 'Vérifiez séparément les critères des programmes. Aucune invitation ni approbation n’est prédite.') : tr('Express Entry ranking is optional and may not apply to your objective. Continue with your own study, work, family or visitor preparation.', 'Le classement Entrée express est facultatif et peut ne pas correspondre à votre objectif. Poursuivez votre préparation pour les études, le travail, la famille ou une visite.')}</p><Link to={link('eligibility')}>{tr('Review program criteria', 'Consulter les critères des programmes')}</Link></section></div>
   <nav className="assessment-links"><Link to={link('noc')}>{tr('Review occupation / NOC', 'Vérifier la profession / CNP')}</Link><Link to={link('simulations')}>{tr('Compare hypothetical changes', 'Comparer des changements hypothétiques')}</Link><Link to={link('strategy')}>{tr('Connect to preparation', 'Relier à la préparation')}</Link></nav>
  </>}
  {(tab === 'eligibility' || tab === 'pathways') && <><section className="assessment-card"><h2>{tab === 'eligibility' ? tr('Criteria before conclusions', 'Les critères avant les conclusions') : tr('Explore pathways without assuming intake', 'Explorer les parcours sans présumer leur ouverture')}</h2><p>{tr('Personal eligibility decisions remain unavailable. These dated program references help organize questions and evidence; they are not verified matches. Check the official source for current intake, exceptions and requirements.', 'Les décisions d’admissibilité personnelle restent indisponibles. Ces références datées aident à organiser les questions et les preuves ; ce ne sont pas des correspondances vérifiées. Consultez la source officielle pour l’ouverture, les exceptions et les exigences actuelles.')}</p></section><ProgramReferences /></>}
  {(tab === 'crs' || tab === 'simulations') && <>{!residence && <p className="assessment-notice">{tr('Optional Express Entry ranking tool. This does not assess your selected immigration objective.', 'Outil facultatif de classement Entrée express. Il n’évalue pas l’objectif d’immigration sélectionné.')}</p>}<CrsReadiness caseId={f.caseId} profile={p} connected comparison={tab === 'simulations'} initialResult={result} onResult={setResult} /><details id="crs-declarations" open={location.hash === '#crs-declarations' || undefined} className="assessment-card"><summary>{tr('Review saved CRS declarations', 'Vérifier les déclarations SCG enregistrées')}</summary><CommercialCrsWorkspace /></details></>}
  {tab === 'noc' && <section className="assessment-card"><h2>{tr('Occupation, duties and classification', 'Profession, tâches et classification')}</h2><dl><div><dt>{tr('Recorded occupation', 'Profession enregistrée')}</dt><dd>{state(p?.occupation, p !== null)}</dd></div><div><dt>{tr('Recorded NOC', 'CNP enregistrée')}</dt><dd>{state(p?.noc_code, p !== null)}</dd></div></dl><h3>{tr('Actual duties recorded', 'Tâches réelles enregistrées')}</h3><p className="noc-duties">{p === null ? tr('Duties unavailable because the profile could not be loaded.', 'Tâches indisponibles : le profil n’a pas pu être chargé.') : p?.job_duties?.trim() || tr('Duties not added — compare your actual work with the official reference before using a suggestion.', 'Tâches non ajoutées — comparez votre travail réel à la référence officielle avant d’utiliser une suggestion.')}</p>{p?.job_description && <><h3>{tr('Recorded job description', 'Description du poste enregistrée')}</h3><p className="noc-duties">{p.job_description}</p></>}<a href="https://noc.esdc.gc.ca/" target="_blank" rel="noopener noreferrer">{tr('Official NOC classification reference', 'Référence officielle de la classification CNP')}</a><p>{tr('A recorded code is user-entered, not a verified eligibility finding. A suggestion is a text match, not an authoritative classification. No separate user-confirmation status is available.', 'Une CNP enregistrée est déclarée par l’utilisateur, pas une conclusion d’admissibilité vérifiée. Une suggestion est une correspondance textuelle, pas une classification faisant autorité. Aucun statut distinct de confirmation n’est disponible.')}</p><OwnedAction key={'noc' + fr} view={view} kind="noc" fr={fr} /><Link to="/career-match">{tr('Explore career matches', 'Explorer les correspondances professionnelles')}</Link></section>}
  {tab === 'strategy' && <><StrategyInsights view={view} result={result} link={link} /><section className="assessment-card"><h2>{tr('From evidence to preparation', 'Des preuves à la préparation')}</h2><p>{tr('Use the existing strategy service and your recorded context. No best pathway, eligibility finding or approval probability is generated.', 'Utilisez le service de stratégie existant et votre contexte enregistré. Aucun meilleur parcours, conclusion d’admissibilité ou taux d’approbation n’est généré.')}</p><p>{languages[f.languageState]} · {tr('Recorded occupation', 'Profession enregistrée')} : {state(p?.occupation, p !== null)}</p><p>{result?.scenario ? tr('Your unsaved scenario remains hypothetical. Gather evidence before changing actual declarations.', 'Votre scénario non enregistré reste hypothétique. Rassemblez les preuves avant de modifier vos déclarations réelles.') : tr('Compare hypothetical changes in Simulations; actual evidence stays separate.', 'Comparez les hypothèses dans Simulations ; les preuves réelles restent distinctes.')}</p><OwnedAction key={'strategy' + fr} view={view} kind="strategy" fr={fr} /><ol><li><Link to="/profile?section=language#language-evidence">{tr('Review language evidence where relevant to your objective', 'Vérifier les preuves linguistiques pertinentes pour votre objectif')}</Link></li><li><Link to={link('eligibility')}>{tr('Verify official program requirements', 'Vérifier les exigences officielles des programmes')}</Link></li><li><Link to={'/forms?case_id=' + f.caseId}>{tr('Prepare my Forms', 'Préparer mes formulaires')}</Link></li><li><Link to="/documents">{tr('Organize supporting Documents', 'Organiser les documents justificatifs')}</Link></li></ol><Link to={'/documents/generator?case_id=' + f.caseId}>{tr('Continue drafting — access rules apply', 'Continuer la rédaction — selon vos droits d’accès')}</Link></section></>}
  <aside className="assessment-help"><h2>{tr('Understand the evidence', 'Comprendre les preuves')}</h2><p>{tr('AI can explain terminology. It cannot replace the deterministic calculation or establish eligibility.', 'L’IA peut expliquer les termes. Elle ne remplace pas le calcul déterministe et ne détermine pas l’admissibilité.')}</p><OwnedAction key={'ai' + fr} view={view} kind="ai" fr={fr} /><Link to="/chat">{tr('Open AI Assistant', 'Ouvrir l’Assistant IA')}</Link></aside>
 </>;
}
export default function AssessmentWorkspace() {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    location = useLocation(),
    tab = assessmentTab(location),
    {
      view,
      ready,
      retry
    } = useAssessmentContext();
  return <div className="assessment-workspace" id="assess-my-options"><header className="assessment-heading"><p>{fr ? 'VOTRE ESPACE D’ÉVALUATION' : 'YOUR ASSESSMENT WORKSPACE'}</p><h1>{fr ? 'Évaluer mes options' : 'Assess My Options'}</h1><p>{fr ? 'Profil, critères, classement et préparation — avec des limites claires.' : 'Profile, criteria, ranking and preparation — with clear boundaries.'}</p></header><nav className="assessment-tabs" aria-label={fr ? 'Sections de l’évaluation' : 'Assessment sections'}>{assessmentTabs.map((item, index) => <Link key={item} to={assessmentLink(location, item)} aria-current={item === tab ? 'page' : undefined}>{names[fr ? 'fr' : 'en'][index]}</Link>)}</nav><div className="assessment-content" aria-busy={!ready && view.state !== 'error'}>{ready ? <Content key={view.owner + ':' + view.token + ':' + view.generation} view={view} tab={tab} location={location} fr={fr} /> : view.state === 'error' ? <p role="alert">{fr ? 'Contexte indisponible. Aucun résultat affiché.' : 'Context unavailable. No result displayed.'} <button onClick={retry}>{fr ? 'Réessayer' : 'Retry'}</button></p> : <p role="status">{fr ? 'Chargement de votre contexte…' : 'Loading your context…'}</p>}</div></div>;
}
