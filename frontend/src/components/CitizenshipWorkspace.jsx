import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from './Layout';
import DiscoveryNavigation from './DiscoveryNavigation';
import PreparationScope from './PreparationScope';
import useBillingAccess from '../hooks/useBillingAccess';
import { getCitizenshipProgress, getCitizenshipStudyGuide } from '../api';
import { discoverySources } from '../content/canadaDestinations';
function CitizenshipContent({
  history
}) {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    {
      access
    } = useBillingAccess();
  const [guide, setGuide] = useState(null),
    [progress, setProgress] = useState(null),
    [error, setError] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      setGuide(null);
      setProgress(null);
      setError(false);
      const reads = [getCitizenshipStudyGuide(fr ? 'fr' : 'en'), ...(access?.can_track_citizenship_progress ? [getCitizenshipProgress()] : [])];
      await Promise.allSettled(reads).then(([g, p]) => {
        if (!active) return;
        if (g.status === 'fulfilled' && Array.isArray(g.value.data?.sections)) setGuide(g.value.data);else setError(true);
        if (p?.status === 'fulfilled' && Number.isInteger(p.value.data?.attempts_count)) setProgress(p.value.data);else if (access?.can_track_citizenship_progress) setError(true);
      });
    }
    load();
    return () => {
      active = false;
    };
  }, [fr, access?.can_track_citizenship_progress, revision]);
  return <Layout><div className="discovery-workspace" data-testid="citizenship-workspace"><header><p className="discovery-eyebrow">{tr('Learn and review', 'Apprendre et réviser')}</p><h1>{history ? tr('Citizenship progress', 'Progression citoyenneté') : tr('Citizenship preparation', 'Préparation à la citoyenneté')}</h1><p className="discovery-lead">{tr('Practice with the existing question bank, review saved attempts and explore the official study guide.', 'Pratiquez avec les questions existantes, revoyez les essais enregistrés et consultez le guide officiel.')}</p></header><DiscoveryNavigation learning />
 <p className="discovery-note">{tr('Practice performance is not an official citizenship test result or a finding of citizenship eligibility. There is no guarantee of test success or approval.', 'La performance de pratique n’est ni un résultat officiel ni une décision d’admissibilité à la citoyenneté. Aucune réussite ni approbation n’est garantie.')}</p>
 <section className="discovery-hero"><div><h2>{tr('Choose one activity and begin.', 'Choisissez une activité et commencez.')}</h2><p>{tr('Short quizzes remain available. Saved progress requires existing Pro access; mock exams and language practice require existing Premium access.', 'Les courts quiz restent accessibles. La progression enregistrée nécessite des droits Pro ; les examens blancs et la pratique linguistique nécessitent des droits Premium existants.')}</p><div className="discovery-actions"><Link to="/citizenship/quiz">{tr('Start quiz', 'Commencer un quiz')}</Link>{access?.can_take_citizenship_mock_exam ? <Link to="/citizenship/quiz?mode=mock">{tr('Start mock practice', 'Commencer un examen blanc')}</Link> : <span>{tr('Mock practice: Premium access required', 'Examen blanc : droits Premium requis')}</span>}<Link to="/language-practice">{tr('Language practice', 'Pratique linguistique')}</Link></div></div><div className="discovery-art" aria-hidden="true" /></section>
 {error && <p role="alert" className="discovery-note">{tr('Some learning records are unavailable, not empty.', 'Certains dossiers d’apprentissage sont indisponibles, pas vides.')} <button onClick={() => setRevision(n => n + 1)}>{tr('Retry', 'Réessayer')}</button></p>}
 <section className="discovery-card"><h2>{tr('Recorded practice progress', 'Progression de pratique enregistrée')}</h2>{!access?.can_track_citizenship_progress ? <p>{tr('Progress history is included with existing Pro access. No scores or attempt totals are inferred for this account.', 'L’historique est inclus dans les droits Pro existants. Aucun score ni total d’essais n’est déduit pour ce compte.')}</p> : progress ? <><div className="discovery-grid">{[[tr('Saved attempts', 'Essais enregistrés'), progress.attempts_count], [tr('Best practice score', 'Meilleur score de pratique'), progress.attempts_count ? progress.best_score_percent + '%' : tr('Not yet recorded', 'Pas encore enregistré')], [tr('Answered practice questions', 'Questions de pratique répondues'), progress.questions_answered]].map(([label, value]) => <div key={label}><p>{label}</p><strong className="discovery-score">{value}</strong></div>)}</div>{history && <><p>{tr('Average practice score', 'Score moyen de pratique')}: {progress.attempts_count ? progress.average_score_percent + '%' : tr('Not yet recorded', 'Pas encore enregistré')}</p><p>{tr('Saved language sessions', 'Séances linguistiques enregistrées')}: {progress.language_sessions_count}</p><h3>{tr('Themes to revisit', 'Thèmes à revoir')}</h3>{progress.weak_sections?.length ? <ul className="discovery-history">{progress.weak_sections.map(section => <li key={section.section}><Link to={'/citizenship/quiz?section=' + section.section}>{guide?.sections.find(s => s.key === section.section)?.title || section.section}</Link><p>{section.correct}/{section.total} · {section.accuracy}% {tr('practice accuracy', 'de précision de pratique')}</p></li>)}</ul> : <p>{tr('No recorded weak-theme summary. This is not a readiness assessment.', 'Aucun résumé de thèmes faibles enregistré. Il ne s’agit pas d’une évaluation de préparation.')}</p>}</>}<Link className="card-action" to="/citizenship/progress">{tr('Review recorded progress', 'Revoir la progression enregistrée')}</Link></> : <p role="status">{error ? tr('Progress unavailable. No zero values are inferred.', 'Progression indisponible. Aucune valeur de zéro n’est déduite.') : tr('Loading saved progress…', 'Chargement de la progression…')}</p>}</section>
 {!history && <section><h2>{tr('Explore practice themes', 'Explorer les thèmes de pratique')}</h2>{guide ? <div className="discovery-grid">{guide.sections.map(section => <article className="discovery-card" key={section.key}><h3>{section.title}</h3><p>{section.summary}</p><Link className="card-action" to={'/citizenship/quiz?section=' + section.key}>{tr('Practice this theme', 'Pratiquer ce thème')} →</Link></article>)}</div> : <p role="status">{tr('Study themes unavailable or loading.', 'Thèmes d’étude indisponibles ou en chargement.')}</p>}</section>}
 <section className="discovery-card"><h2>{tr('Official study reference', 'Référence officielle d’étude')}</h2><p>{guide?.official_note || tr('Use current official instructions separately from app practice.', 'Consultez les instructions officielles actuelles séparément de la pratique dans l’application.')}</p><a className="card-action" href={discoverySources.citizenship} target="_blank" rel="noopener noreferrer">{tr('Citizenship test and study guide ↗', 'Test de citoyenneté et guide d’étude ↗')}</a></section><p className="discovery-note">{tr('Premium is unavailable for purchase. Checkout remains disabled; existing valid entitlements remain available.', 'L’achat Premium est indisponible. Le paiement reste désactivé ; les droits existants valides restent accessibles.')}</p></div></Layout>;
}
export default function CitizenshipWorkspace({
  history = false
}) {
  return <PreparationScope resetOnCase={false}><CitizenshipContent history={history} /></PreparationScope>;
}
