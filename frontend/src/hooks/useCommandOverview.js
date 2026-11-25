import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { normalizePreparationFacts } from '../utils/preparationNextAction';
import { getApplicationContext, getCaseDrafts, getCurrentUserLocal, getLanguageAssessments, getMyProfile, getSavedSelfApplication, getSelfDocuments, getToken, invalidateWorkspaceReads } from '../api';

// Composition of existing owned reads. No assessment, write or entitlement owner.
export default function useCommandOverview(requestedCase) {
  const location=useLocation(), epoch=useRef(0);
  const [reload,setReload]=useState(0),[view,setView]=useState({state:'loading'});
  const token=getToken(),userId=getCurrentUserLocal()?.id;
  useEffect(()=>{
    const changed=()=>setReload(n=>n+1);
    const returned=changed;
    const visible=()=>{if(document.visibilityState==='visible')returned();};
    window.addEventListener('nbai-workspace-data-updated',changed);
    window.addEventListener('nbai-active-case-updated',changed);
    window.addEventListener('focus',returned);
    document.addEventListener('visibilitychange',visible);
    return()=>{
      window.removeEventListener('nbai-workspace-data-updated',changed);
      window.removeEventListener('nbai-active-case-updated',changed);
      window.removeEventListener('focus',returned);
      document.removeEventListener('visibilitychange',visible);
    };
  },[]);
  useEffect(() => {
    const generation = ++epoch.current;
    let alive = true;
    const valid=()=>alive && generation===epoch.current && getToken()===token && getCurrentUserLocal()?.id===userId;
    async function load() {
      setView({
        state: 'loading'
      });
      try {
        const context = (await getApplicationContext(requestedCase)).data;
        if (!valid()) return;
        normalizePreparationFacts({userId,context});
        const results=await Promise.allSettled([getMyProfile(),getSavedSelfApplication(context.case_id),getCaseDrafts(context.case_id),getSelfDocuments('case_'+context.case_id),getLanguageAssessments()]);
        if (!valid()) return;
        // Intentionally fresh, sequential read. Never replace with a TTL cache.
        const latest = (await getApplicationContext(requestedCase)).data;
        if (!valid()) return;
        if(latest.case_id!==context.case_id)throw new Error('Case changed during loading');
        const value=i=>results[i].status==='fulfilled'?results[i].value.data:null;
        const savedAbsent=results[1].status==='rejected' && results[1].reason?.response?.status===404 && results[1].reason?.response?.data?.detail==='No saved self application found.';
        const facts = normalizePreparationFacts({
          userId,
          context: latest,
          profile: value(0),
          saved: value(1),
          savedState:savedAbsent?'absent':'unknown',
          drafts: value(2),
          documents: value(3),
          language: value(4)
        });
        setView({
          state: 'ready',
          token,
          userId,
          context: latest,
          facts,
          partial:results.some((r,index)=>r.status==='rejected' && !(index===1 && savedAbsent))
        });
      } catch{if(valid())setView({state:'error',token,userId});}
    }
    load();
    return () => {
      alive = false;
    };
  }, [token, userId, reload, location.pathname, requestedCase]);
  const ready = view.state==='ready'&&view.token===token&&view.userId===userId && (!requestedCase || Number(requestedCase) === view.context?.case_id);
  return {view,ready,retry:()=>{invalidateWorkspaceReads();setReload(n=>n+1);}};
}
