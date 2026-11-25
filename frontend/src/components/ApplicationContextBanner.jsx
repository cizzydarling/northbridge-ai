import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getApplicationContext, getCurrentUserLocal, getToken } from "../api";
export default function ApplicationContextBanner({
  caseId
}) {
  const {
    i18n
  } = useTranslation();
  const fr=i18n.language.startsWith("fr");
  const [view,setView]=useState(null),[revision,setRevision]=useState(0);
  const token=getToken(),owner=getCurrentUserLocal()?.id;
  useEffect(()=>{
    const changed=()=>{setView(null);setRevision(n=>n+1);};
    const events=['nbai-workspace-data-updated','nbai-active-case-updated','nbai-bootstrap-refresh','storage'];
    for(const event of events)window.addEventListener(event,changed);
    return()=>{for(const event of events)window.removeEventListener(event,changed);};
  },[]);
  useEffect(() => {
    let alive = true;
    const valid=()=>alive&&getToken()===token&&getCurrentUserLocal()?.id===owner;
    getApplicationContext(caseId).then(r=>{
      if(r.data?.case?.owner_user_id!==owner)throw new Error('Unverified context');
      if(valid())setView({context:r.data,owner,token});
    }).catch(()=>{if(valid())setView({error:true,owner,token});});
    return () => {
      alive = false;
    };
  }, [token, owner, revision, caseId]);
  const current=view?.owner===owner&&view?.token===token?view:null;
  const context=current?.context,error=current?.error;
  return <aside className="my-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
    {context ? <><Link to={`/applications?case_id=${context.case_id}`}>{context.case.is_active ? fr?"Demande active":"Active application" : fr ? "Dossier sélectionné" : "Selected case"}: {context.case.case_title || `#${context.case_id}`}</Link><p>{fr?"Personnes sélectionnées":"Selected people"}: {context.members?.length ?? "—"}</p>
      {context.members?.length > 1 && <p>{fr?"Renseignements déclarés uniquement. Les calculs familiaux et l’admissibilité comme personne à charge nécessitent une vérification des règles. Les faits inconnus restent inconnus.":"User-entered organizational information only. No family calculations or dependency determination. Unknown facts remain unknown."}</p>}</> : <p role={error?"alert":undefined}>{error?(fr?"Contexte indisponible. Rechargez la page avant de continuer.":"Context unavailable. Reload before continuing."):(fr?"Chargement du contexte…":"Loading application context…")}</p>}
  </aside>;
}
