import FeatureAvailability from '../components/FeatureAvailability';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import DiscoveryNavigation from '../components/DiscoveryNavigation';
import PreparationScope from '../components/PreparationScope';
import Button from "../components/ui/Button";
import useBillingAccess from "../hooks/useBillingAccess";
import { createLanguagePracticeSession, getLanguagePracticePrompts, getLanguagePracticeSessions, getCurrentUserLocal } from '../api';
import { practiceSummary } from '../utils/discoveryWorkspace';
import { normalizeFrenchText } from "../utils/frenchText";
function PracticeContent() {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    [params, setParams] = useSearchParams(),
    {
      access
    } = useBillingAccess();
  const [defaultTarget] = useState(() => fr ? 'en' : 'fr');
  const targetLanguage = ['en', 'fr'].includes(params.get('target_language')) ? params.get('target_language') : defaultTarget;
  const [prompts, setPrompts] = useState(null),
    [sessions, setSessions] = useState(null),
    [prompt, setPrompt] = useState(''),
    [responseText, setResponseText] = useState(""),
    [selfScore, setSelfScore] = useState(''),
    [message, setMessage] = useState(""),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  const epoch = useRef(0),
    summary = practiceSummary(sessions);
  useEffect(() => {
    let active = true;
    const counter = epoch;
    const version = ++counter.current;
    setPrompts(null);
    setSessions(null);
    setError(false);
    if (!access?.can_use_language_practice) return;
    Promise.allSettled([
        getLanguagePracticePrompts(targetLanguage),
        getLanguagePracticeSessions(),
      ]).then(([p, s]) => {
      if (!active || version !== epoch.current) return;
      if (p.status === 'fulfilled' && Array.isArray(p.value.data?.prompts)) {
        const rows = targetLanguage === 'fr' ? normalizeFrenchText(p.value.data.prompts) : p.value.data.prompts;
        setPrompts(rows);
        setPrompt(current => rows.includes(current) ? current : rows[0] || '');
      } else setError(true);
      if (s.status === 'fulfilled' && Array.isArray(s.value.data) && s.value.data.every(row => row.user_id === getCurrentUserLocal()?.id)) setSessions(s.value.data);else setError(true);
    });
    return () => {
      active = false;
      counter.current++;
    };
  }, [targetLanguage, access?.can_use_language_practice, revision]);
  async function save() {
    if (busy || !prompt.trim() || !responseText.trim()) return;
    const version = ++epoch.current;
    setBusy(true);
    setMessage('');
    try {
      const result = await createLanguagePracticeSession({
        target_language: targetLanguage,
        practice_type: "citizenship_conversation",
        prompt,
        response_text: responseText,
        self_score: selfScore === '' ? null : Number(selfScore),
        feedback: selfScore === '' ? null : tr('Self-reported confidence only; not a qualifying test result.', 'Confiance autodéclarée seulement ; pas un résultat d’examen reconnu.')
      });
      if (version !== epoch.current) return;
      if (result.data?.user_id !== getCurrentUserLocal()?.id) throw new Error('Unverified practice response');
      setSessions(current => current ? [result.data, ...current].slice(0, 25) : null);
      setResponseText('');
      setSelfScore('');
      setMessage(tr('Session saved on server.', 'Session enregistrée sur le serveur.'));
    } catch {
      if (version === epoch.current) setMessage(tr('Not saved. Your response remains here; retry when access is available.', 'Non enregistrée. Votre réponse reste ici ; réessayez lorsque l’accès sera disponible.'));
    } finally {
      if (version === epoch.current) setBusy(false);
    }
  }
  function changeTarget(value) {
    if (responseText.trim() && !window.confirm(tr('Discard the unsaved response and change practice language?', 'Abandonner la réponse non enregistrée et changer la langue de pratique ?'))) return;
    setParams(current => {
      const next = new URLSearchParams(current);
      next.set('target_language', value);
      return next;
    });
  }
  return <Layout><FeatureAvailability compact /><div className="discovery-workspace" data-testid="language-practice-workspace"><header><p className="discovery-eyebrow">{tr('Practice, then reflect', 'Pratiquez, puis réfléchissez')}</p><h1>{tr('Language practice', 'Pratique linguistique')}</h1><p className="discovery-lead">{tr('Existing citizenship-conversation prompts, your responses and your own confidence notes. No official language level is assigned.', 'Invites existantes de conversation sur la citoyenneté, vos réponses et votre confiance déclarée. Aucun niveau linguistique officiel n’est attribué.')}</p></header><DiscoveryNavigation learning />
 <p className="discovery-note">{tr('Practice records never become qualifying IELTS, CELPIP, PTE Core, TEF Canada or TCF Canada evidence. Self-confidence is optional and is not CLB/NCLC.', 'Les séances de pratique ne deviennent jamais des résultats reconnus IELTS, CELPIP, PTE Core, TEF Canada ou TCF Canada. La confiance déclarée est facultative et n’est pas un niveau CLB/NCLC.')}</p>
 {!access?.can_use_language_practice ? <section className="discovery-card"><h2>{tr('Existing Premium entitlement required', 'Droits Premium existants requis')}</h2><p>{tr('Guided language practice and saved sessions retain their existing access rules. Premium is unavailable for purchase and Checkout is disabled. Actual language evidence remains available separately.', 'La pratique guidée et les séances sauvegardées conservent leurs règles d’accès. L’achat Premium est indisponible et le paiement est désactivé. Les résultats linguistiques reconnus restent accessibles séparément.')}</p><a className="card-action" href="/profile?section=language#language-evidence">{tr('Review actual language evidence', 'Vérifier les résultats linguistiques reconnus')}</a></section> : <>
 {error && <p role="alert" className="discovery-note">{tr('Some practice data is unavailable, not empty. No practice history was invented.', 'Certaines données de pratique sont indisponibles, pas vides. Aucun historique n’a été inventé.')} <button onClick={() => setRevision(n => n + 1)}>{tr('Retry', 'Réessayer')}</button></p>}
 {message && <p role="status" className="discovery-note">{message}</p>}
 <div className="discovery-split"><section className="discovery-card"><h2>{tr('Start or continue a response', 'Commencer ou poursuivre une réponse')}</h2><div className="discovery-form-grid"><label>{tr('Target language', 'Langue cible')}<select aria-label={tr('Target language', 'Langue cible')} value={targetLanguage} disabled={busy} onChange={e => changeTarget(e.target.value)}><option value="en">{tr('English', 'Anglais')}</option><option value="fr">{tr('French', 'Français')}</option></select></label><label>{tr('Prompt', 'Invite')}<select aria-label={tr('Prompt', 'Invite')} value={prompt} disabled={!prompts?.length || busy} onChange={e => setPrompt(e.target.value)}>{prompts?.map(item => <option key={item} value={item}>{item}</option>)}{!prompts?.length && <option value="">{prompts === null ? tr('Prompts unavailable or loading', 'Invites indisponibles ou en chargement') : tr('No supported prompts', 'Aucune invite prise en charge')}</option>}</select></label></div><label>{tr('Your response', 'Votre réponse')}<textarea aria-label={tr('Your response', 'Votre réponse')} rows={8} value={responseText} disabled={busy || !prompts?.length} onChange={e => setResponseText(e.target.value)} /></label><label>{tr('Optional self-confidence, 0–100 (not a test score)', 'Confiance facultative, 0–100 (pas un résultat d’examen)')}<input type="number" min={0} max={100} value={selfScore} disabled={busy} onChange={e => setSelfScore(e.target.value)} /></label><p role="status">{responseText.trim() ? tr('Unsaved response. Save before leaving this workspace.', 'Réponse non enregistrée. Enregistrez-la avant de quitter cet espace.') : tr('Ready to practice. No response has been recorded by this form.', 'Prêt à pratiquer. Aucune réponse n’a été enregistrée par ce formulaire.')}</p><div className="discovery-actions"><Button disabled={busy || !prompt || !responseText.trim() || selfScore !== '' && (!Number.isInteger(Number(selfScore)) || Number(selfScore) < 0 || Number(selfScore) > 100)} onClick={save}>{busy ? tr('Saving…', 'Enregistrement…') : tr('Save session', 'Enregistrer la séance')}</Button></div></section>
 <section className="discovery-card"><h2>{tr('Saved practice history', 'Historique de pratique enregistré')}</h2><p>{tr('Up to 25 recent saved sessions; not an all-time learning total. Expand a session to review your recorded response.', 'Jusqu’à 25 séances récentes ; pas un total d’apprentissage. Développez une séance pour revoir votre réponse enregistrée.')}</p>{summary ? <><p className="discovery-source">{summary.recorded} {tr('recent records', 'séances récentes')} · EN {summary.english} · FR {summary.french}</p>{sessions.length ? <ul className="discovery-history">{sessions.map(session => <li key={session.id}><strong>{session.target_language === 'fr' ? tr('French', 'Français') : tr('English', 'Anglais')}</strong><p>{session.prompt}</p><p className="discovery-source">{new Date(session.created_at).toLocaleDateString(i18n.language)} · {session.self_score == null ? tr('No self-confidence recorded', 'Aucune confiance déclarée') : tr('User-reported confidence', 'Confiance déclarée') + ': ' + session.self_score + '/100'}</p><details><summary>{tr('Review saved response', 'Revoir la réponse enregistrée')}</summary><p style={{
                      whiteSpace: 'pre-wrap'
                    }}>{session.response_text || tr('No response recorded', 'Aucune réponse enregistrée')}</p>{session.feedback && <p>{session.feedback}</p>}</details></li>)}</ul> : <p className="discovery-empty">{tr('No saved sessions yet. Saving is an explicit action.', 'Aucune séance enregistrée. L’enregistrement est une action explicite.')}</p>}</> : <p role="status">{tr('Practice history unavailable or loading. No zero total is inferred.', 'Historique indisponible ou en chargement. Aucun total de zéro n’est déduit.')}</p>}</section></div></>}
 </div></Layout>;
}
export default function LanguagePracticePage() {
  const [params] = useSearchParams();
  return <PreparationScope resetOnCase={false} viewKey={params.get('target_language') || ''}><PracticeContent /></PreparationScope>;
}
