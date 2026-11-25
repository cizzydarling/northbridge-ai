import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { browseProgramReferences, getCurrentUserLocal, getToken } from '../api';
import OfficialResourceCard from './OfficialResourceCard';
import Button from './ui/Button';
import { Link } from 'react-router-dom';
export default function ProgramReferences() {
  const {
    i18n
  } = useTranslation();
  const fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en;
  const [query, setQuery] = useState(''),
    [jurisdiction, setJurisdiction] = useState(''),
    [filter, setFilter] = useState({
      query: '',
      jurisdiction: ''
    }),
    [result, setResult] = useState(null),
    [failed, setFailed] = useState(false);
  const [family, setFamily] = useState(''),
    [limit, setLimit] = useState(6);
  const owner = getCurrentUserLocal()?.id,
    token = getToken();
  const key = JSON.stringify([owner, token, filter]);
  const data = result?.key === key ? result.data : null;
  useEffect(() => {
    let active = true;
    const expected = owner;
    browseProgramReferences(filter).then(r => {
      if (active && getCurrentUserLocal()?.id === expected && getToken() === token) {
        setResult({
          key,
          data: r.data
        });
        setFailed(false);
      }
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [filter, key, owner, token]);
  const familyName = value => ({
    express_entry: tr('Express Entry', 'Entrée express'),
    pnp: tr('Provincial nomination', 'Désignation provinciale'),
    quebec_selection: tr('Quebec selection', 'Sélection québécoise')
  })[value] || value.replaceAll('_', ' ');
  const records = (data?.records || []).filter(p => !family || p.family === family);
  const families = [...new Set((data?.records || []).map(p => p.family))];
  return <section id="program-references" className="program-explorer scroll-mt-32 space-y-4 rounded-xl border bg-white p-5" aria-label={tr('Jurisdiction references', 'Références territoriales')}>
  <h2 className="text-xl font-semibold">{tr('Programs and settlement jurisdiction', 'Programmes et lieu d’établissement')}</h2>
  <p>{tr('Quebec and Nunavut have no PNP. Program existence is separate from intake availability and personal eligibility. Unverified streams remain under review.', 'Le Québec et le Nunavut n’ont pas de PCP. L’existence d’un programme est distincte de son ouverture et de votre admissibilité. Les volets non vérifiés restent à l’étude.')}</p>
  <form className="flex flex-wrap items-end gap-4" onSubmit={e => {
      e.preventDefault();
      setResult(null);
      setFailed(false);
      setFamily('');
      setLimit(6);
      setFilter({
        query,
        jurisdiction
      });
    }}><label className="min-w-0 max-w-full">{tr('Search program references', 'Rechercher les références de programmes')}<input className="mt-1 block min-w-0 max-w-full rounded border p-2" maxLength={100} value={query} onChange={e => setQuery(e.target.value)} /></label><label className="min-w-0 max-w-full">{tr('Settlement jurisdiction', 'Lieu d’établissement')}<select aria-label={tr("Settlement jurisdiction", "Lieu d’établissement")} className="mt-1 block min-w-0 max-w-full rounded border p-2" value={jurisdiction} onChange={e => setJurisdiction(e.target.value)}><option value="">{tr('All references', 'Toutes les références')}</option>{['CA', 'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT'].map(p => <option key={p}>{p}</option>)}</select></label><Button type="submit">{tr('Browse references', 'Consulter les références')}</Button></form>
  {data && <><label>{tr('Program type in these results', 'Type de programme dans ces résultats')}<select aria-label={tr("Program type in these results", "Type de programme dans ces résultats")} value={family} onChange={e => {
          setFamily(e.target.value);
          setLimit(6);
        }}><option value="">{tr('All program types', 'Tous les types de programmes')}</option>{families.map(value => <option key={value} value={value}>{familyName(value)}</option>)}</select></label><p role="status">{records.length} {tr('reference(s), not eligibility matches', 'référence(s), pas des correspondances d’admissibilité')}</p></>}
  {failed ? <p role="alert">{tr('References unavailable. No stream is recommended.', 'Références indisponibles. Aucun volet n’est recommandé.')}</p> : !data ? <p role="status">{tr('Loading references…', 'Chargement des références…')}</p> : records.length === 0 ? <p>{tr('No supported matching reference.', 'Aucune référence correspondante prise en charge.')}</p> : records.slice(0, limit).map(p => <OfficialResourceCard compact key={p.identifier} title={(fr ? p.title_fr : p.title_en) || p.title} source={{
      source_url: p.official_source,
      review_status: p.review_status
    }}>
   <p>{p.jurisdiction} · {familyName(p.family)}</p><p>{fr ? p.description_fr : p.description_en}</p><p>{tr('Intake availability unverified; eligibility not assessed.', 'Ouverture non vérifiée ; admissibilité non évaluée.')}</p><p>{tr('Recorded reference review date', 'Date de consultation enregistrée')}: {p.checked_on}</p><details><summary>{tr('Requirements and review details', 'Exigences et détails de vérification')}</summary><p>{tr('Review status', 'État de vérification')}: {p.review_status === 'CURRENT_VERIFIED' ? tr('Reviewed reference', 'Référence vérifiée') : tr('Review needed; eligibility not assessed', 'À vérifier ; admissibilité non évaluée')}</p><p>{tr('Effective date', 'Date d’effet')}: {p.effective_from || tr('Unknown', 'Inconnue')}</p>
   {p.criteria && <div><h3>{tr('Program-specific preparation checks', 'Vérifications de préparation propres au programme')}</h3><ul>{p.criteria.map(item => <li key={item.key}>{fr ? item.fr : item.en}</li>)}</ul><p>{tr('Independent criteria acceptance pending. Exceptions and all remaining requirements require official verification.', 'Acceptation indépendante des critères en attente. Les exceptions et les autres exigences nécessitent une vérification officielle.')}</p>{p.criteria_status === 'review_required' && <p role="status">{tr('Source change review required; these dated summaries are not current eligibility advice.', 'Vérification des changements requise ; ces résumés datés ne sont pas des conseils actuels d’admissibilité.')}</p>}<nav className="flex flex-wrap gap-4"><Link to="/profile">{tr('Review NOC and profile', 'Vérifier la CNP et le profil')}</Link><Link to="/profile?section=language#language-evidence">{tr('Review language evidence', 'Vérifier les preuves linguistiques')}</Link><Link to="/self/application">{tr('Continue owned preparation', 'Continuer la préparation du dossier')}</Link></nav></div>}
  </details></OfficialResourceCard>)}
  {records.length > limit && <Button onClick={() => setLimit(n => n + 6)}>{tr('Show more references', 'Afficher plus de références')}</Button>}
 </section>;
}
