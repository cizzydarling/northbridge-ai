import FeatureAvailability from '../components/FeatureAvailability';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import DiscoveryNavigation from '../components/DiscoveryNavigation';
import PreparationScope from '../components/PreparationScope';
import Button from "../components/ui/Button";
import useBillingAccess from "../hooks/useBillingAccess";
import useDiscoveryProfile from '../hooks/useDiscoveryProfile';
import { runCareerMatch, saveCareerJob } from '../api';
import { benchmarkState } from "../utils/languageBenchmarks";
import { canadaDestinations, destinationFor } from '../content/canadaDestinations';
import { careerRecordKind, discoveryDestination, safeOfficialLink } from '../utils/discoveryWorkspace';
function CareerResearch() {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    language = fr ? 'fr' : 'en',
    tr = (en, french) => fr ? french : en,
    location = useLocation(),
    params = new URLSearchParams(location.search),
    {
      access
    } = useBillingAccess(),
    profile = useDiscoveryProfile();
  const dirty = useRef(new Set(['occupation', 'noc_code', 'preferred_provinces'].filter(key => params.has(key === 'noc_code' ? 'noc' : key === 'preferred_provinces' ? 'province' : key)))),
    generation = useRef(0);
  const [form, setForm] = useState({
    occupation: params.get('occupation') || '',
    noc_code: params.get('noc') || '',
    education: '',
    years_of_experience: '',
    language_level: '',
    current_location: '',
    work_authorization_status: '',
    preferred_provinces: destinationFor(params.get('province')) ? [destinationFor(params.get('province')).code] : [],
    use_profile_defaults: false
  });
  const [result, setResult] = useState(null),
    [state, setState] = useState('idle'),
    [message, setMessage] = useState(""),
    [saving, setSaving] = useState(''),
    [query, setQuery] = useState(''),
    [kind, setKind] = useState('');
  useEffect(() => {
    const p = profile.data;
    if (!p) return;
    const defaults = {
      occupation: p.occupation || '',
      noc_code: p.noc_code || '',
      education: p.education || '',
      years_of_experience: p.experience_years ?? '',
      language_level: benchmarkState(p.english_language_score) === 'reported' ? p.english_language_score : '',
      current_location: [p.current_city, p.current_country].filter(Boolean).join(', '),
      preferred_provinces: destinationFor(p.preferred_province) ? [destinationFor(p.preferred_province).code] : []
    };
    setForm(current => ({
      ...current,
      ...Object.fromEntries(Object.entries(defaults).filter(([key]) => !dirty.current.has(key)))
    }));
  }, [profile.data]);
  useEffect(() => {
    const epoch = generation;
    return () => {
      epoch.current++;
    };
  }, []);
  function update(key, value) {
    dirty.current.add(key);
    generation.current++;
    setSaving('');
    setForm(current => ({
      ...current,
      [key]: value
    }));
    setResult(null);
    setState('idle');
  }
  async function run(event) {
    event.preventDefault();
    if (!form.occupation.trim() && !form.noc_code.trim()) {
      setMessage(tr('Record an occupation or NOC to begin.', 'Indiquez une profession ou une CNP pour commencer.'));
      return;
    }
    const epoch = ++generation.current;
    setState('loading');
    setResult(null);
    setMessage('');
    try {
      const response = await runCareerMatch({
        ...form,
        years_of_experience:
          form.years_of_experience === "" ? null : Number(form.years_of_experience),
        language_level: form.language_level === "" ? null : Number(form.language_level),
        language,
      });
      if (epoch !== generation.current) return;
      if (!Array.isArray(response.data?.matches)) throw new Error('Invalid career response');
      setResult(response.data);
      setState('ready');
    } catch {
      if (epoch === generation.current) {
        setState('unavailable');
        setMessage(tr('Career research is unavailable. No substitute rankings, wages or job postings were invented.', 'La recherche de carrière est indisponible. Aucun classement, salaire ni annonce de remplacement n’a été inventé.'));
      }
    }
  }
  async function save(match, link) {
    if (!access?.can_save_career_jobs || saving) return;
    const epoch = generation.current;
    setSaving(link.url);
    setMessage('');
    try {
      await saveCareerJob({
        title: link.title,
        province: match.province,
        noc_code: match.noc_code,
        occupation: match.occupation,
        job_url: link.url,
        source: link.source,
        notes: careerRecordKind(link) === 'posting' ? tr('Saved listing reference; current availability must be verified.', 'Référence d’annonce enregistrée ; disponibilité actuelle à vérifier.') : tr('Official research link, not a job offer.', 'Lien de recherche officiel, pas une offre d’emploi.')
      });
      if (epoch === generation.current) setMessage(tr('Saved on server.', 'Enregistré sur le serveur.'));
    } catch {
      if (epoch === generation.current) setMessage(tr('Save not confirmed. Retry when access is available.', 'Enregistrement non confirmé. Réessayez lorsque l’accès sera disponible.'));
    } finally {
      if (epoch === generation.current) setSaving('');
    }
  }
  const shown = (result?.matches || []).map(match => ({
    ...match,
    job_links: match.job_links.filter(link => (!kind || careerRecordKind(link) === kind) && (!query || [link.title, match.province, match.occupation, match.noc_code].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())))
  })).filter(match => match.job_links.length);
  return <Layout><FeatureAvailability compact /><details className="discovery-note"><summary>{tr('Methodology and source', 'Méthode et source')}</summary><p>{tr('Your recorded occupation and provisional NOC support external occupational searches. Chosen locations appear first, followed alphabetically. Geographic scope is the labelled province or territory; no wage or demand reference period is verified. Internal legacy weights are not official labour-market evidence and are not used by the API. A research link is not a job offer or an immigration pathway recommendation.', 'Votre profession déclarée et votre CNP provisoire servent aux recherches professionnelles externes. Les lieux choisis apparaissent d’abord, puis par ordre alphabétique. La portée géographique est la province ou le territoire indiqué ; aucune période de référence des salaires ou de la demande n’est vérifiée. Les anciennes pondérations internes ne sont pas des preuves officielles et ne sont pas utilisées par l’API. Un lien de recherche n’est ni une offre d’emploi ni une recommandation de parcours d’immigration.')}</p></details><div className="discovery-workspace" data-testid="career-workspace"><header><p className="discovery-eyebrow">{tr('Work and opportunity research', 'Recherche sur le travail et les possibilités')}</p><h1>{tr('Career discovery', 'Découverte de carrières')}</h1><p className="discovery-lead">{tr('Connect your recorded occupation, NOC and preferred locations to official searches and supported listing references.', 'Reliez votre profession déclarée, votre CNP et les lieux préférés aux recherches officielles et aux références d’annonces prises en charge.')}</p></header><DiscoveryNavigation />
 <p className="discovery-note">{tr('A search or match is not a job offer, work authorization, LMIA approval or immigration eligibility. Salaries, demand and province suitability are not verified here.', 'Une recherche ou une correspondance n’est ni une offre d’emploi, ni une autorisation de travail, une approbation EIMT ou une admissibilité à l’immigration. Les salaires, la demande et l’adéquation provinciale ne sont pas vérifiés ici.')}</p>
 {profile.state === 'unavailable' && <p role="status">{tr('Recorded profile unavailable. Enter only your own known facts; no occupation or NOC was inferred.', 'Profil déclaré indisponible. Indiquez uniquement vos faits connus ; aucune profession ni CNP n’a été déduite.')}</p>}
 <form onSubmit={run} className="discovery-card"><h2>{tr('Your research context', 'Votre contexte de recherche')}</h2><p>{tr('Recorded values are starting points, not verified qualifications. Editing this search never updates your profile.', 'Les valeurs déclarées sont des points de départ, pas des qualifications vérifiées. Modifier cette recherche ne modifie jamais votre profil.')}</p><div className="discovery-form-grid">{[['occupation', tr('Occupation', 'Profession')], ['noc_code', tr('NOC code', 'Code CNP')], ['education', tr('Recorded education', 'Formation déclarée')], ['years_of_experience', tr('Recorded years of experience', 'Années d’expérience déclarées')], ['current_location', tr('Current location', 'Lieu actuel')]].map(([key, label]) => <label key={key}>{label}<input type={key === 'years_of_experience' ? 'number' : 'text'} min={key === 'years_of_experience' ? 0 : undefined} max={key === 'years_of_experience' ? 60 : undefined} value={form[key]} onChange={e => update(key, e.target.value)} /></label>)}<label>{tr('User-reported benchmark level', 'Niveau de référence déclaré')}<select value={form.language_level} onChange={e => update('language_level', e.target.value)}><option value="">{tr('Not tested / Unknown', 'Pas encore testé / Inconnu')}</option>{Array.from({
                length: 12
              }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label><label>{tr('Work authorization — explicit declaration only', 'Autorisation de travail — déclaration explicite seulement')}<select value={form.work_authorization_status} onChange={e => update('work_authorization_status', e.target.value)}>{[['', tr('Unknown / not declared', 'Inconnue / non déclarée')], ['authorized', tr('Authorized to work — user-reported', 'Autorisé à travailler — déclaré')], ['work permit', tr('Work permit — user-reported', 'Permis de travail — déclaré')], ['permanent resident', tr('Permanent resident — user-reported', 'Résident permanent — déclaré')], ['need sponsorship', tr('Employer support needed', 'Soutien de l’employeur nécessaire')], ['outside canada', tr('Outside Canada', 'À l’extérieur du Canada')]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><fieldset><legend>{tr('Locations to research', 'Lieux à explorer')}</legend><div className="discovery-tags">{canadaDestinations.map(p => <button type="button" key={p.code} aria-pressed={form.preferred_provinces.includes(p.code)} onClick={() => update('preferred_provinces', form.preferred_provinces.includes(p.code) ? form.preferred_provinces.filter(c => c !== p.code) : [...form.preferred_provinces, p.code])}>{fr ? p.fr : p.en}</button>)}</div></fieldset></div><div className="discovery-actions"><Button type="submit" disabled={state === 'loading'}>{state === 'loading' ? tr('Searching…', 'Recherche…') : tr('Research opportunities', 'Explorer les possibilités')}</Button><Link to={discoveryDestination(location, '/career-match/saved')}>{tr('Saved jobs and searches', 'Emplois et recherches sauvegardés')}</Link><Link to="/profile">{tr('Review occupation and work history', 'Vérifier la profession et l’historique de travail')}</Link></div></form>
 {message && <p role={state === 'unavailable' ? 'alert' : 'status'} className="discovery-note">{message}</p>}
 {state === 'idle' && <p className="discovery-empty">{tr('Ready to research. Choose your context and run an explicit search; no postings are assumed to be available.', 'Prêt à explorer. Choisissez votre contexte puis lancez une recherche ; aucune annonce n’est supposée disponible.')}</p>}
 {state === 'ready' && <><section className="discovery-card"><h2>{tr('Research results', 'Résultats de recherche')}</h2><p>{tr('Alphabetical browsing, with your chosen locations first. There is no province suitability ranking.', 'Navigation alphabétique, avec vos lieux choisis en premier. Aucun classement d’adéquation provinciale n’est établi.')}</p><p>{tr('NOC context', 'Contexte CNP')}: {result.noc_code || tr('Unknown', 'Inconnu')} {result.noc_title || ''}{result.noc_suggested ? ' · ' + tr('Suggested classification — verify actual duties', 'Classification suggérée — vérifiez les tâches réelles') : ''}</p>{result.access?.limited && <p>{tr('Free preview shows up to two research destinations. Existing Pro access includes the extended results and saved links. Checkout is disabled.', 'L’aperçu gratuit affiche jusqu’à deux destinations. Les droits Pro actuels comprennent les résultats étendus et les liens sauvegardés. Le paiement est désactivé.')}</p>}<div className="discovery-toolbar"><label>{tr('Filter research results', 'Filtrer les résultats')}<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label><label>{tr('Reference type', 'Type de référence')}<select value={kind} onChange={e => setKind(e.target.value)}>{[['', tr('All supported references', 'Toutes les références prises en charge')], ['official_search', tr('Official search links', 'Liens de recherche officiels')], ['occupation_reference', tr('Occupation references', 'Références sur les professions')], ['posting', tr('Configured-feed listings', 'Annonces du flux configuré')]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div></section>
 {!shown.length && <p className="discovery-empty">{result.matches.length ? tr('No references match these filters. This is not a statement that no jobs exist.', 'Aucune référence ne correspond aux filtres. Cela ne signifie pas qu’aucun emploi n’existe.') : tr('No research context could be resolved. Review the occupation or NOC; no results were invented.', 'Aucun contexte de recherche n’a pu être établi. Vérifiez la profession ou la CNP ; aucun résultat n’a été inventé.')}</p>}
 <div className="discovery-grid">{shown.map(match => <article className="discovery-card" key={match.province_code}><h3>{match.province}</h3><p>{match.occupation}</p><p className="discovery-source">{match.live_data_status === 'premium_locked' ? tr('Listing enrichment requires an existing Premium entitlement.', 'L’enrichissement des annonces nécessite des droits Premium existants.') : match.live_data_status === 'live' ? tr('Configured feed returned matching records; verify current availability.', 'Le flux configuré a fourni des fiches correspondantes ; vérifiez leur disponibilité actuelle.') : match.live_data_status === 'empty' ? tr('Configured feed returned no matching records; official searches remain available.', 'Le flux configuré n’a fourni aucune fiche correspondante ; les recherches officielles restent accessibles.') : tr('Listing data unavailable or not configured; these official links are not job postings.', 'Données d’annonces indisponibles ou non configurées ; ces liens officiels ne sont pas des annonces.')}</p>{match.job_links.map(link => {
              const url = safeOfficialLink(link.url);
              return <section className="discovery-history" key={link.url}><p><strong>{link.title}</strong></p><p>{careerRecordKind(link) === 'posting' ? tr('Configured-feed listing reference', 'Référence d’annonce du flux configuré') : careerRecordKind(link) === 'occupation_reference' ? tr('Occupation research, not a posting', 'Recherche sur la profession, pas une annonce') : tr('Official search link, not a posting', 'Lien de recherche officiel, pas une annonce')}</p><div className="discovery-actions">{url ? <a href={url} target="_blank" rel="noopener noreferrer">{tr('Open source ↗', 'Ouvrir la source ↗')}</a> : <p>{tr('Source link unavailable', 'Lien de source indisponible')}</p>}<Button variant="secondary" disabled={!access?.can_save_career_jobs || Boolean(saving) || !url} onClick={() => save(match, link)}>{tr('Save reference (Pro)', 'Sauvegarder la référence (Pro)')}</Button></div></section>;
            })}<Link className="card-action" to={discoveryDestination(location, '/career-match/province?province=' + match.province_code + '&occupation=' + encodeURIComponent(match.occupation) + '&noc=' + encodeURIComponent(match.noc_code))}>{tr('Research this province', 'Explorer cette province')} →</Link></article>)}</div></>}
 <p className="discovery-note">{tr('Premium is unavailable for purchase. Existing entitlements remain valid. Official sources and listing availability must be checked independently.', 'L’achat Premium est indisponible. Les droits existants restent valides. Les sources officielles et la disponibilité des annonces doivent être vérifiées séparément.')}</p></div></Layout>;
}
export default function CareerMatchPage() {
  return <PreparationScope><CareerResearch /></PreparationScope>;
}
