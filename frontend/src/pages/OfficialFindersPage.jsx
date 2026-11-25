import {resourceDate} from '../utils/resourcePresentation';
import DiscoveryNavigation from "../components/DiscoveryNavigation";
import PreparationScope from "../components/PreparationScope";
import {benchmarkState} from "../utils/languageBenchmarks";
import {useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useSearchParams} from 'react-router-dom';
import Layout from '../components/Layout';
import Button from '../components/ui/Button';
import OfficialResourceCard from '../components/OfficialResourceCard';
import useBillingAccess from '../hooks/useBillingAccess';
import {getCurrentUserLocal,getMyProfile,getLanguageAssessments,getApplicationContext,searchOfficialSchools,searchOfficialTestCentres,getResourceShortlist,saveResourceShortlist,removeResourceShortlist} from '../api';
const providers = [['celpip','CELPIP-General','https://www.celpip.ca/take-celpip/find-a-test-date/'], ['ielts','IELTS General Training','https://ielts.org/test-centres'], ['pte', 'PTE Core', 'https://www.pearsonpte.com/test-centers-and-fees/'], ['tef','TEF Canada','https://www.lefrancaisdesaffaires.fr/candidat/trouver-un-centre-agree/'], ['tcf','TCF Canada','https://www.france-education-international.fr/centres-d-examen/carte']];
const links={en:{dli:'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/prepare/designated-learning-institutions-list.html',pgwp:'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html'},fr:{dli:'https://www.canada.ca/fr/immigration-refugies-citoyennete/services/etudier-canada/permis-etudes/preparer/liste-etablissements-enseignement-designes.html',pgwp:'https://www.canada.ca/fr/immigration-refugies-citoyennete/services/etudier-canada/travail/apres-obtention-diplome/admissibilite.html'}};
function OfficialFindersContent() {
  const {
    i18n
  } = useTranslation();
  const fr=i18n.language.startsWith('fr'),language=fr?'fr':'en';
  const tr = (en, french) => fr ? french : en;
  const [params,setParams]=useSearchParams();
  const tab=params.get('tab')==='schools'?'schools':'tests';
  const requestedCase = params.get('case_id') || undefined;
  const provider=providers.some(p=>p[0]===params.get('provider'))?params.get('provider'):'celpip';
  const setProvider=value=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('provider',value);return next;});
  const [evidence,setEvidence]=useState(null);
  const [query, setQuery] = useState(params.get('query') || ''),
    [province, setProvince] = useState(params.get('province') || ''),
    [city, setCity] = useState(params.get('city') || ''),
    [offset, setOffset] = useState(0),
    [submitted, setSubmitted] = useState({
      query: params.get('query') || '',
      province: params.get('province') || '',
      city: params.get('city') || '',
      offset: 0
    }),
    [refresh, setRefresh] = useState(0);
  const [result,setResult]=useState(null),[error,setError]=useState(false),[profile,setProfile]=useState(null),[context,setContext]=useState(null),[saved,setSaved]=useState([]),[savedReady,setSavedReady]=useState(false),[workspaceOwner,setWorkspaceOwner]=useState(null),[message,setMessage]=useState(''),[saving,setSaving]=useState(false);
  const owner=getCurrentUserLocal()?.id;
  const {
    access
  } = useBillingAccess();
  const canSave=Boolean(access?.is_pro||access?.is_premium);
  const ownedProfile=profile?.owner===owner?profile.data:null;
  const reportedLevel=value=>benchmarkState(value)==='reported'?String(Number(value)):benchmarkState(value)==='review'?tr('Needs review','À vérifier'):tr('Unknown','Inconnu');
  const ownedReady=savedReady&&workspaceOwner===owner;
  const ownedSaved=workspaceOwner===owner?saved:[];
  const key=JSON.stringify([owner,tab,provider,submitted,refresh]);
  const data=result?.key===key?result.data:null;
  useEffect(()=>{let active=true;const expected=owner;
  const call=tab==='schools'?searchOfficialSchools(submitted):searchOfficialTestCentres({...submitted,provider});
  call.then(r=>{if(active&&getCurrentUserLocal()?.id===expected){setResult({key,data:r.data});setError(false);}}).catch(()=>{if(active)setError(true);});
  return()=>{active=false;};
 },[owner,key,tab,provider,submitted]);
  useEffect(() => {
    let active = true;
    const expected = owner;
    getLanguageAssessments().then(r=>{if(active&&getCurrentUserLocal()?.id===expected)setEvidence({owner:expected,data:r.data});}).catch(()=>{if(active)setEvidence(null);});
    getMyProfile().then(r=>{if(active&&getCurrentUserLocal()?.id===expected)setProfile({owner:expected,data:r.data});}).catch(()=>{});
    getApplicationContext(requestedCase).then(async r=>{if(!active||getCurrentUserLocal()?.id!==expected)return;const rows=await getResourceShortlist(r.data.case_id);if(active&&getCurrentUserLocal()?.id===expected){setContext(r.data);setSaved(rows.data);setSavedReady(true);setWorkspaceOwner(expected);}}).catch(()=>{if(active)setSavedReady(false);});
    return () => {
      active = false;
    };
  }, [owner, requestedCase]);
  function changeTab(value){setResult(null);setSubmitted({query:'',province:'',city:'',offset:0});setQuery('');setProvince('');setCity('');setOffset(0);setParams(previous=>{const next=new URLSearchParams(previous);next.set('tab',value);return next;});}
  async function changeSave(operation) {
    if(!context||!ownedReady||saving)return;
    const expected=owner,caseId=context.case_id;
    setSaving(true);
    setMessage('');
    try {
      const fresh = await getApplicationContext(requestedCase);
      if(getCurrentUserLocal()?.id!==expected)return;
      if(fresh.data.case_id!==caseId)throw Error('case_changed');
      await operation(caseId);
      if(getCurrentUserLocal()?.id!==expected)return;
      const rows=await getResourceShortlist(caseId);
      if(getCurrentUserLocal()?.id===expected){setSaved(rows.data);setMessage(tr('Saved work updated on server.','Préparation mise à jour sur le serveur.'));}
    } catch{if(getCurrentUserLocal()?.id===expected)setMessage(tr('Change not confirmed. Reload the active case before trying again.','Modification non confirmée. Rechargez le dossier actif avant de réessayer.'));} finally {if(getCurrentUserLocal()?.id===expected)setSaving(false);}
  }
  const source=data||{source_url:tab==='schools'?links[language].dli:providers.find(p=>p[0]===provider)[2],status:'unavailable'};
  return <Layout><DiscoveryNavigation learning={params.get("workspace") !== "discovery"} /><main className="mx-auto max-w-5xl space-y-6">
  <header><p className="text-sm text-slate-600">{tr('Official resources','Ressources officielles')}</p><h1 className="text-3xl font-semibold text-slate-950">{tr('Test centres and designated schools','Centres de tests et établissements désignés')}</h1><p>{tr('Search published source records here. No live appointment, seat or price availability is verified.','Consultez ici les fiches publiées. Aucun rendez-vous, place ou tarif en direct n’est vérifié.')}</p></header>
  <div className="flex max-w-full gap-2 overflow-x-auto">{[['tests',tr('Language tests','Tests de langue')],['schools',tr('DLI schools','Établissements d’enseignement désignés')]].map(([value,label])=><button key={value} type="button" aria-pressed={tab===value} className={tab===value?'rounded-xl bg-slate-950 px-4 py-3 text-white':'rounded-xl border px-4 py-3'} onClick={()=>changeTab(value)}>{label}</button>)}</div>
  <p>{tr('Recorded profile location','Lieu déclaré dans le profil')}: {[ownedProfile?.current_city,ownedProfile?.current_country].filter(Boolean).join(', ')||tr('Unknown','Inconnu')}</p>
  {evidence?.owner===owner&&<p>{tr('Selected language evidence','Résultats linguistiques sélectionnés')}: {Object.entries(evidence.data.selected||{}).map(([lang,id])=>{const result=evidence.data.assessments.find(a=>a.id===id);return result?<span className="mr-3" key={lang}>{result.exam} · {result.status}</span>:null;})}</p>}
  <nav className="flex flex-wrap gap-4 underline"><Link to="/profile?section=language#language-evidence">{tr('Review my language evidence','Consulter mes résultats linguistiques')}</Link><Link to="/language-practice">{tr('Language practice (Premium)','Pratique linguistique (Premium)')}</Link><Link to="/strategy#study-preparation">{tr('Continue study preparation','Continuer la préparation aux études')}</Link><Link to="/strategy#saved-preparation">{tr('Saved preparation','Préparation enregistrée')}</Link></nav>
  {(access?.can_use_official_finders||access?.is_premium)&&<aside className="rounded border p-4">{tr('Recorded profile context (Premium)','Contexte déclaré du profil (Premium)')}<p>{tr('Reported language levels are not independently verified.','Les niveaux linguistiques déclarés ne sont pas vérifiés indépendamment.')}</p><p>{tr('English reported benchmark','Niveau déclaré en anglais')}: {reportedLevel(ownedProfile?.english_language_score)}</p><p>{tr('French reported benchmark','Niveau déclaré en français')}: {reportedLevel(ownedProfile?.french_language_score)}</p></aside>}
  <form className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();setResult(null);setError(false);setOffset(0);setSubmitted({query,province,city,offset:0});setRefresh(n=>n+1);}}>
   {tab==='tests'&&<label>{tr('Test provider','Fournisseur du test')}<select className="mt-1 block w-full rounded border p-2" value={provider} onChange={e=>{setProvider(e.target.value);setOffset(0);setSubmitted(current=>({...current,offset:0}));setResult(null);}}>{providers.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
   <label>{tr('Search official records','Rechercher les fiches officielles')}<input className="mt-1 block w-full rounded border p-2" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)}/></label>
   <label>{tr('Province or territory','Province ou territoire')}<input className="mt-1 block w-full rounded border p-2" value={province} maxLength={80} onChange={e=>setProvince(e.target.value)} list="resource-provinces"/><datalist id="resource-provinces">{data?.provinces?.map(p=><option key={p} value={p}/>)}</datalist></label>
   <label>{tr('City','Ville')}<input className="mt-1 block w-full rounded border p-2" value={city} maxLength={80} onChange={e=>setCity(e.target.value)}/></label>
   <Button type="submit">{tr('Search / refresh','Rechercher / actualiser')}</Button>
  </form>
  {error&&<p role="alert">{tr('Resource search unavailable. No results were invented.','Recherche indisponible. Aucun résultat n’a été inventé.')}</p>}
  {!data&&!error&&<p role="status">{tr('Loading source records…','Chargement des fiches…')}</p>}
  {data && <OfficialResourceCard title={tr('Official source records','Fiches de la source officielle')} source={source}>
   <p role="status">{data.status==='loading'?tr('Source refresh is in progress. Use Search / refresh to check again.','Actualisation en cours. Utilisez Rechercher / actualiser pour vérifier à nouveau.'):data.status==='unavailable'?tr('Reliable location records are unavailable from this source. Use the official verification link.','Les fiches fiables sont indisponibles. Utilisez le lien officiel de vérification.'):data.status==='stale'?tr('Cached records are stale and may have changed.','Les fiches en cache sont périmées et peuvent avoir changé.'):tr('Published records, not an eligibility decision.','Fiches publiées, pas une décision d’admissibilité.')}</p>
   <p>{data.status === 'available' ? tr('Matching source records', 'Fiches correspondantes') + ': ' + data.total : data.status === 'stale' ? tr('Cached record count; current availability unverified', 'Nombre de fiches en cache ; disponibilité actuelle non vérifiée') + ': ' + data.total : tr('Current source record count unavailable', 'Nombre actuel de fiches source indisponible')}</p><p className="text-sm">{tr('Supported source records only; coverage may be partial. Consult the official directory for other locations.','Fiches prises en charge uniquement ; la couverture peut être partielle. Consultez le répertoire officiel pour d’autres lieux.')}</p>
  </OfficialResourceCard>}
  {data?.records?.length===0&&data.status==='available'&&<p>{tr('No matching published records.','Aucune fiche publiée correspondante.')}</p>}
  <div className="grid gap-4 md:grid-cols-2">{data?.records?.map(item=><OfficialResourceCard key={item.id} title={item.name} source={{...source,source_url:item.detail_url||item.source_url}} actions={<><Button disabled={!canSave||!ownedReady||saving||data.status!=='available'} onClick={()=>changeSave(caseId=>saveResourceShortlist(caseId,{kind:item.kind,resource_id:item.id,provider:item.provider||null}))}>{tr('Save to case shortlist (Pro)','Enregistrer dans la liste du dossier (Pro)')}</Button>{item.booking_url&&<a className="underline" href={item.booking_url} target="_blank" rel="noopener noreferrer">{tr('Registration on provider site','Inscription sur le site du fournisseur')}</a>}</>}>
   <p>{[item.city,item.province,item.country].filter(Boolean).join(', ')}</p>{item.address&&<p>{item.address}</p>}{item.dli_number&&<p>DLI / EED: {item.dli_number}</p>}{item.test_type&&<p>{item.test_type}</p>}
   <p>{tab==='schools'?tr('Listed in the official source. PGWP and study-permit eligibility are not assessed.','Inscrit dans la source officielle. L’admissibilité au PTPD et au permis d’études n’est pas évaluée.'):tr('Provider-listed centre. Confirm the exact test version with the provider; this listing does not verify that it is offered here. Appointments and prices are not verified.','Centre publié par le fournisseur. Confirmez la version exacte du test ; cette fiche ne vérifie pas qu’elle est offerte ici. Les rendez-vous et tarifs ne sont pas vérifiés.')}</p>
  </OfficialResourceCard>)}</div>
  {data&&data.total>25&&<div className="flex gap-4"><Button disabled={offset===0} onClick={()=>{const next=Math.max(0,offset-25);setOffset(next);setSubmitted({...submitted,offset:next});}}>{tr('Previous','Précédent')}</Button><Button disabled={offset+25>=data.total} onClick={()=>{const next=offset+25;setOffset(next);setSubmitted({...submitted,offset:next});}}>{tr('Next','Suivant')}</Button></div>}
  {tab === 'schools' ? <section className="space-y-3"><h2 className="text-xl font-semibold">{tr('Study research checklist','Liste de préparation aux études')}</h2><p>{tr('DLI designation, programme-level PGWP eligibility and your study-permit eligibility are separate checks. No eligibility result is established here.','La désignation EED, l’admissibilité d’un programme au PTPD et votre admissibilité au permis d’études sont des vérifications distinctes. Aucun résultat d’admissibilité n’est établi ici.')}</p><Button onClick={()=>window.open(links[language].dli,'_blank','noopener,noreferrer')}>{tr('Open official DLI list','Ouvrir la liste officielle des EED')}</Button><Button variant="secondary" onClick={()=>window.open(links[language].pgwp,'_blank','noopener,noreferrer')}>{tr('Check PGWP rules','Vérifier les règles du PTPD')}</Button></section> : <section><h2 className="text-xl font-semibold">{tr('Provider verification and booking','Vérification et inscription auprès du fournisseur')}</h2><p>{tr('For other countries and regions, use the official provider directory. Current appointments, prices and offered test versions must be confirmed there.', 'Pour d’autres pays et régions, utilisez le répertoire officiel du fournisseur. Confirmez-y les rendez-vous, tarifs et versions de tests proposés.')}</p><div className="grid gap-3 sm:grid-cols-2">{providers.map(([id,name,url])=><article key={id} className="rounded border p-4"><h3>{name}</h3><Button onClick={()=>window.open(url,'_blank','noopener,noreferrer')}>{tr('View official centres','Voir les centres officiels')}</Button></article>)}</div></section>}
  <section id="resource-shortlist" className="space-y-3 rounded-xl border p-5" aria-label={tr('Case resource shortlist','Liste de ressources du dossier')}><h2 className="text-xl font-semibold">{tr('Saved case resources','Ressources enregistrées du dossier')}</h2><p>{tr('Pro saves; owners can read or remove saved snapshots after plan expiry. Snapshots are not current designation or eligibility verification.','Enregistrement Pro ; le propriétaire peut consulter ou retirer les fiches après expiration du plan. Les fiches ne vérifient pas l’admissibilité ni la désignation actuelle.')}</p>{ownedReady&&context&&<p>{tr('Case','Dossier')}: {context.case?.case_title || tr('Selected case','Dossier sélectionné')}</p>}{!ownedReady?<p role="alert">{tr('Saved resources could not be loaded yet. No save is enabled.','Les ressources enregistrées ne sont pas encore chargées. L’enregistrement est désactivé.')}</p>:ownedSaved.length===0?<p>{tr('No saved resources.','Aucune ressource enregistrée.')}</p>:ownedSaved.map(row=><div key={row.id} className="rounded border p-3"><p>{row.resource.name}</p><p className="text-xs">{tr('Snapshot retrieved','Fiche récupérée')}: {resourceDate(row.resource.retrieved_at,i18n.language) || tr('Retrieval date unavailable','Date de récupération indisponible')}</p><Button variant="secondary" disabled={saving} onClick={()=>changeSave(caseId=>removeResourceShortlist(caseId,row.id))}>{tr('Remove saved resource','Retirer la ressource enregistrée')}</Button></div>)}{message&&<p role="status">{message}</p>}</section>
  <footer className="border-t pt-4 text-xs text-slate-600">{tr('Sources: IRCC and official test providers. Retrieval timestamps describe acquisition, not independent review. No live availability or listings are guaranteed.','Sources : IRCC et fournisseurs officiels. Les dates décrivent la récupération, pas une vérification indépendante. Aucune disponibilité ni liste actuelle n’est garantie.')}</footer>
 </main></Layout>;
}
export default function OfficialFindersPage() {
  return <PreparationScope><OfficialFindersContent /></PreparationScope>;
}
