import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import DiscoveryNavigation from '../components/DiscoveryNavigation';
import PreparationScope from '../components/PreparationScope';
import Button from "../components/ui/Button";
import useBillingAccess from "../hooks/useBillingAccess";
import { deleteSavedCareerJob, getSavedCareerJobs, getCurrentUserLocal } from '../api';
import { safeOfficialLink } from '../utils/discoveryWorkspace';
function SavedResearch() {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    {
      access
    } = useBillingAccess();
  const [jobs, setJobs] = useState(null),
    [query, setQuery] = useState(''),
    [province, setProvince] = useState(''),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(null),
    [revision, setRevision] = useState(0),
    [message, setMessage] = useState('');
  const epoch = useRef(0);
  useEffect(() => {
    let active = true;
    const counter = epoch;
    const version = ++counter.current;
    setJobs(null);
    setError(false);
    if (!access?.can_save_career_jobs) return;
    getSavedCareerJobs().then(r => {
      if (!Array.isArray(r.data) || r.data.some(row => row.user_id !== getCurrentUserLocal()?.id)) throw new Error('Unverified saved jobs');
      if (active && version === epoch.current) setJobs(r.data);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
      counter.current++;
    };
  }, [access?.can_save_career_jobs, revision]);
  async function remove(id) {
    if (busy !== null || !window.confirm(tr('Remove this saved reference? The external listing is not changed.', 'Retirer cette référence enregistrée ? L’annonce externe ne sera pas modifiée.'))) return;
    const version = ++epoch.current;
    setBusy(id);
    setMessage('');
    try {
      await deleteSavedCareerJob(id);
      if (version === epoch.current) {
        setJobs(current => current.filter(j => j.id !== id));
        setMessage(tr('Reference removed on server.', 'Référence retirée du serveur.'));
      }
    } catch {
      if (version === epoch.current) setMessage(tr('Removal not confirmed. Retry when access is available.', 'Retrait non confirmé. Réessayez lorsque l’accès sera disponible.'));
    } finally {
      if (version === epoch.current) setBusy(null);
    }
  }
  const filtered = jobs?.filter(job => (!province || job.province === province) && [job.title, job.occupation, job.noc_code, job.company, job.source].filter(Boolean).join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <Layout><div className="discovery-workspace" data-testid="saved-jobs-workspace"><header><p className="discovery-eyebrow">{tr('Your career research', 'Vos recherches de carrière')}</p><h1>{tr('Saved jobs', 'Emplois sauvegardés')}</h1><p className="discovery-lead">{tr('Return to the searches and listing references you explicitly saved. Saving does not apply for a job or verify current availability.', 'Retrouvez les recherches et références d’annonces que vous avez enregistrées. L’enregistrement ne postule pas à un emploi et ne vérifie pas sa disponibilité actuelle.')}</p></header><DiscoveryNavigation />
 {!access?.can_save_career_jobs ? <section className="discovery-card"><h2>{tr('Pro access required for saved opportunities', 'Droits Pro requis pour les références sauvegardées')}</h2><p>{tr('Existing Pro and Premium access retains saved-job management. Checkout is disabled; Premium is unavailable for purchase.', 'Les droits Pro et Premium existants conservent la gestion des références. Le paiement est désactivé ; l’achat Premium est indisponible.')}</p><Link className="card-action" to="/career-match">{tr('Continue free career research', 'Poursuivre les recherches gratuites')}</Link></section> : <>
 <div className="discovery-toolbar"><label>{tr('Search saved references', 'Rechercher les références sauvegardées')}<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label><label>{tr('Location', 'Lieu')}<select value={province} onChange={e => setProvince(e.target.value)}><option value="">{tr('All recorded locations', 'Tous les lieux enregistrés')}</option>{[...new Set(jobs?.map(j => j.province) || [])].map(p => <option key={p} value={p}>{p}</option>)}</select></label></div>
 {error ? <p role="alert" className="discovery-note">{tr('Saved references unavailable, not empty.', 'Références sauvegardées indisponibles, pas vides.')} <button onClick={() => setRevision(n => n + 1)}>{tr('Retry', 'Réessayer')}</button></p> : jobs === null ? <p role="status">{tr('Loading saved references…', 'Chargement des références…')}</p> : !jobs.length ? <p className="discovery-empty">{tr('No saved jobs yet. Save a supported official search or listing reference from Career discovery.', 'Aucun emploi sauvegardé. Enregistrez une référence de recherche officielle ou d’annonce depuis Découverte de carrières.')}</p> : !filtered.length ? <p className="discovery-empty">{tr('No saved references match these filters.', 'Aucune référence sauvegardée ne correspond aux filtres.')}</p> : <div className="discovery-grid">{filtered.map(job => <article className="discovery-card" key={job.id}><p className="discovery-eyebrow">{job.source}</p><h2>{job.title}</h2><p>{job.province} · {job.noc_code || tr('NOC not recorded', 'CNP non enregistrée')}</p><p>{job.source === 'Job Bank XML' ? tr('Saved listing reference; confirm current availability.', 'Référence d’annonce enregistrée ; confirmez sa disponibilité actuelle.') : tr('Saved research link; not a verified job posting or offer.', 'Lien de recherche enregistré ; pas une annonce ni une offre vérifiée.')}</p>{job.company && <p>{tr('Recorded employer', 'Employeur enregistré')}: {job.company}</p>}{job.notes && <details><summary>{tr('Recorded note', 'Note enregistrée')}</summary><p>{job.notes}</p></details>}<div className="discovery-actions">{safeOfficialLink(job.job_url) ? <a href={safeOfficialLink(job.job_url)} target="_blank" rel="noopener noreferrer">{tr('Open source ↗', 'Ouvrir la source ↗')}</a> : <p>{tr('Source link unavailable', 'Lien de source indisponible')}</p>}<Button variant="secondary" disabled={busy !== null} onClick={() => remove(job.id)}>{tr('Remove reference', 'Retirer la référence')}</Button></div></article>)}</div>}{message && <p role="status">{message}</p>}</>}
 </div></Layout>;
}
export default function SavedJobsPage() {
  return <PreparationScope resetOnCase={false}><SavedResearch /></PreparationScope>;
}
