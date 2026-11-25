import {languageEvidenceAction} from '../utils/preparationNextAction';
import {workspaceText} from '../content/premiumWorkspaceCopy';
import PreparationScope from "./PreparationScope";
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from './Layout';
import DiscoveryNavigation from './DiscoveryNavigation';
import StructuredLanguageEvidence from './StructuredLanguageEvidence';
import useDiscoveryProfile from '../hooks/useDiscoveryProfile';
import useBillingAccess from '../hooks/useBillingAccess';
import { getLanguageAssessments, getCurrentUserLocal, getToken } from '../api';
import { discoveryDestination } from '../utils/discoveryWorkspace';
import { discoverySources } from '../content/canadaDestinations';
function LearningOverview({
  educationOnly = false
}) {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    location = useLocation(),
    profile = useDiscoveryProfile(),
    {
      access
    } = useBillingAccess();
  const [evidence, setEvidence] = useState({
      state: 'loading'
    }),
    owner = getCurrentUserLocal()?.id,
    token = getToken();
  useEffect(() => {
    if (educationOnly) return;
    let active = true;
    async function load() {
      setEvidence({
        state: 'loading'
      });
      await getLanguageAssessments().then(r => {
        if (!Array.isArray(r.data?.assessments)) throw new Error('Invalid language evidence response');
        if (active && getCurrentUserLocal()?.id === owner && getToken() === token) setEvidence({
          state: 'ready',
          data: r.data,
          owner,
          token
        });
      }).catch(() => {
        if (active) setEvidence({
          state: 'unavailable'
        });
      });
    }
    load();
    return () => {
      active = false;
    };
  }, [educationOnly, owner, token]);
  const selected = evidence.state === 'ready' && evidence.owner === owner && evidence.token === token ? Object.entries(evidence.data.selected || {}).filter(([, id]) => id != null).map(([language, id]) => ({
    language,
    record: evidence.data.assessments.find(a => a.id === id)
  })) : null;
  const next = languageEvidenceAction(selected === null ? 'unknown' : selected.length === 0 ? 'missing' : selected.some(x => !x.record || !x.record.usable) ? 'needs_review' : 'recorded');
  const actionCopy = workspaceText(i18n.language);
  const link = path => discoveryDestination(location, path);
  const labels = {
    less_than_secondary: tr('Less than secondary education', 'Études secondaires non terminées'),
    one_year: tr('One-year credential', 'Diplôme d’un an'),
    two_year: tr('Two-year credential', 'Diplôme de deux ans'),
    two_or_more: tr('Two or more credentials', 'Deux diplômes ou plus'),
    bachelor: tr('Bachelor / three-year credential', 'Baccalauréat / diplôme de trois ans'),
    master: tr('Master / professional credential', 'Maîtrise / diplôme professionnel'),
    doctorate: tr('Doctorate', 'Doctorat'),
    secondary: tr('Secondary education', 'Études secondaires')
  };
  return <>{!educationOnly && next && <section className="discovery-card"><h2>{actionCopy[next.label]}</h2><p>{actionCopy[next.reason]}</p><Link to={link(next.path)}>{tr("Review evidence", "Vérifier les résultats")}</Link></section>}<section className="discovery-hero"><div><p className="discovery-eyebrow">{tr('Learning, with clear boundaries', 'Apprendre avec des repères clairs')}</p><h2>{educationOnly ? tr('Connect your qualifications to reliable references.', 'Reliez vos qualifications aux références fiables.') : tr('Practice for confidence. Record evidence with care.', 'Pratiquez avec confiance. Consignez vos résultats avec soin.')}</h2><p>{tr('Your practice, declared education and qualifying language results serve different purposes. Nothing here changes your profile or selected test records automatically.', 'La pratique, la formation déclarée et les résultats linguistiques reconnus ont des rôles différents. Rien ne modifie automatiquement votre profil ni vos résultats sélectionnés.')}</p><div className="discovery-actions"><Link to={link('/profile?section=language#language-evidence')}>{tr('Review actual language evidence', 'Vérifier les résultats linguistiques')}</Link><Link to={link('/strategy?assessment=simulations#assess-my-options')}>{tr('Explore a hypothetical scenario', 'Explorer un scénario hypothétique')}</Link></div></div><div className="discovery-art" aria-hidden="true" /></section>
 <div className="discovery-split"><section className="discovery-card"><h2>{tr('Your recorded qualifications', 'Vos qualifications déclarées')}</h2>{profile.state === 'loading' ? <p role="status">{tr('Loading your recorded profile…', 'Chargement du profil déclaré…')}</p> : profile.data ? <><dl><dt>{tr('Education — user-recorded', 'Formation — déclarée par vous')}</dt><dd>{labels[profile.data.education] || (profile.data.education ? tr('Recorded qualification — review your profile', 'Qualification déclarée — vérifiez votre profil') : null) || tr('Not recorded', 'Non déclarée')}</dd><dt>{tr('Credential assessment', 'Évaluation des diplômes')}</dt><dd>{tr('Not established by a profile education label', 'Non établie par une valeur du profil')}</dd></dl><p>{tr('Foreign credential equivalency must be verified through the relevant assessment. An institution reference does not establish credential recognition.', 'L’équivalence d’un diplôme étranger doit être vérifiée par l’évaluation pertinente. Une référence d’établissement ne confirme pas la reconnaissance du diplôme.')}</p><Link className="card-action" to="/profile">{tr('Review recorded education', 'Vérifier la formation déclarée')}</Link></> : <p role="status">{tr('Recorded qualifications unavailable. No equivalency is inferred.', 'Qualifications déclarées indisponibles. Aucune équivalence n’est déduite.')}</p>}</section>
 {!educationOnly && <section className="discovery-card"><h2>{tr('Selected qualifying language evidence', 'Résultats linguistiques reconnus sélectionnés')}</h2>{selected === null ? <p role="status">{evidence.state === 'loading' ? tr('Loading selected records…', 'Chargement des résultats sélectionnés…') : tr('Evidence unavailable, not assumed missing.', 'Résultats indisponibles ; leur absence n’est pas supposée.')}</p> : selected.length ? <ul className="discovery-history">{selected.map(({
            language,
            record
          }) => <li key={language}>{record ? <><strong>{record.exam}</strong><p>{tr('Test date', 'Date de l’examen')}: {record.test_date} · {record.usable ? tr('Usable subject to recorded evidence limitations', 'Utilisable sous réserve des limites déclarées') : tr('Needs review / not usable', 'À vérifier / non utilisable')}</p><p>{tr('Expires', 'Expiration')}: {record.expires_on}</p></> : tr('Selected record unavailable; review your selection.', 'Résultat sélectionné indisponible ; vérifiez votre sélection.')}</li>)}</ul> : <p>{tr('No qualifying test record is selected. Practice results do not fill this gap.', 'Aucun résultat d’examen reconnu n’est sélectionné. La pratique ne comble pas cette absence.')}</p>}<Link className="card-action" to={link('/profile?section=language#language-evidence')}>{tr('Open the evidence editor', 'Ouvrir l’éditeur de résultats')}</Link></section>}</div>
 <div className="discovery-grid">{(educationOnly ? [['/official-finders?tab=schools', tr('Institutions and DLI', 'Établissements et EED'), tr('Verify designation, the exact program and current PGWP rules separately. No study-permit eligibility is established.', 'Vérifiez séparément la désignation, le programme précis et les règles actuelles du PTPD. Aucune admissibilité au permis d’études n’est établie.')], ['/strategy#study-preparation', tr('Study preparation', 'Préparation aux études'), tr('Organize recorded facts and continue your existing case tools.', 'Organisez vos renseignements déclarés et reprenez les outils de votre dossier.')], ['/strategy?assessment=crs#assess-my-options', tr('Assessment evidence', 'Preuves d’évaluation'), tr('Review qualifications and missing evidence with the existing deterministic assessment.', 'Vérifiez les qualifications et les preuves manquantes avec l’évaluation déterministe existante.')]] : [['/language-practice?target_language=en', tr('English practice', 'Pratique de l’anglais'), tr('Guided conversation prompts, your responses and self-reported confidence.', 'Invites de conversation, vos réponses et votre confiance déclarée.')], ['/language-practice?target_language=fr', tr('French practice', 'Pratique du français'), tr('Practice separately from TEF Canada or TCF Canada evidence.', 'Pratiquez séparément des résultats TEF Canada ou TCF Canada.')], ['/profile?section=learning&learning=education', tr('Education and qualifications', 'Formation et qualifications'), tr('Review your recorded education and official credential references.', 'Vérifiez votre formation déclarée et les références officielles sur les diplômes.')], ['/official-finders?tab=schools', tr('Schools and DLI references', 'Établissements et références EED'), tr('Use authorized records when available, or follow the official directory.', 'Consultez les fiches autorisées lorsqu’elles sont disponibles, ou le répertoire officiel.')], ['/official-finders?tab=tests', tr('Language test centres', 'Centres de tests linguistiques'), tr('Find official provider references; appointments and prices are not verified.', 'Consultez les références officielles des fournisseurs ; rendez-vous et tarifs non vérifiés.')], ['/citizenship', tr('Citizenship preparation', 'Préparation à la citoyenneté'), tr('Existing quizzes, mock practice and recorded results, distinct from the official test.', 'Quiz existants, entraînement et résultats enregistrés, distincts du test officiel.')]]).map(([path, title, body]) => <article className="discovery-card" key={path}><h3>{title}</h3><p>{body}</p><Link className="card-action" to={link(path)}>{tr('Open workspace', 'Ouvrir l’espace')} →</Link>{path.startsWith('/language-practice') && <p className="discovery-source">{access?.can_use_language_practice ? tr('Available with your existing entitlement', 'Accessible selon vos droits actuels') : tr('Premium entitlement required; unavailable for purchase', 'Droits Premium requis ; achat indisponible')}</p>}</article>)}</div>
 {educationOnly && <section className="discovery-card"><h2>{tr('Credential assessment reference', 'Référence sur l’évaluation des diplômes')}</h2><p>{tr('Use current IRCC instructions to check the required assessment and designated organization. No assessment report is inferred or created here.', 'Consultez les instructions actuelles d’IRCC pour vérifier l’évaluation requise et l’organisme désigné. Aucun rapport d’évaluation n’est déduit ni créé ici.')}</p><a className="card-action" href={discoverySources.credentials} target="_blank" rel="noopener noreferrer">{tr('Official credential assessment information ↗', 'Information officielle sur l’évaluation des diplômes ↗')}</a></section>}
 <p className="discovery-note">{tr('Practice and self-assessment do not establish IELTS, CELPIP, PTE Core, TEF Canada or TCF Canada results, or an official CLB/NCLC level. Hypothetical scenarios remain separate from actual selected evidence.', 'La pratique et l’autoévaluation ne constituent ni des résultats IELTS, CELPIP, PTE Core, TEF Canada ou TCF Canada, ni un niveau CLB/NCLC officiel. Les scénarios hypothétiques restent séparés des résultats sélectionnés.')}</p></>;
}
function LearningContent() {
  const {
      i18n
    } = useTranslation(),
    location = useLocation(),
    fr = i18n.language.startsWith('fr'),
    panel = new URLSearchParams(location.search).get('learning');
  return <Layout><div className="discovery-workspace" data-testid="learning-workspace"><header><p className="discovery-eyebrow">{fr ? 'Votre espace d’apprentissage' : 'Your learning workspace'}</p><h1>{fr ? 'Langues et études' : 'Language & Education'}</h1><p className="discovery-lead">{fr ? 'Reliez la pratique, les qualifications et les références officielles sans les confondre avec des preuves reconnues.' : 'Connect practice, qualifications and official references while keeping them distinct from qualifying evidence.'}</p></header><DiscoveryNavigation learning />{panel === 'evidence' ? <StructuredLanguageEvidence /> : <LearningOverview educationOnly={panel === 'education'} />}</div></Layout>;
}
export default function LearningWorkspace() {
  const location = useLocation();
  const panel = new URLSearchParams(location.search).get("learning") || "overview";
  return <PreparationScope resetOnCase={false} viewKey={panel}><LearningContent /></PreparationScope>;
}
