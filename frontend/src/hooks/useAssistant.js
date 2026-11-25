import {useCallback, useEffect, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {sendAIMessage, getCurrentUserLocal, getToken} from '../api';
import {assistantResponse, assistantWorkspace, assistantCaseId} from '../utils/assistantWorkspace';

export default function useAssistant(language, workspaceOverride) {
  const location=useLocation(), workspace=workspaceOverride || assistantWorkspace(location);
  const caseId=new URLSearchParams(location.search).get('case_id');
  const [state,setState]=useState({status:'idle',messages:[]});
  const epoch=useRef(0), busy=useRef(false), active=useRef(true);
  useEffect(()=>{ const counter=epoch; active.current=true; return()=>{active.current=false;counter.current++;}; },[]);
  useEffect(()=>{
    function invalidate(){epoch.current++;busy.current=false;setState({status:'idle',messages:[]});}
    for(const event of ['nbai-auth-state-refresh','nbai-bootstrap-refresh','nbai-active-case-updated','nbai-workspace-data-updated','storage']) window.addEventListener(event,invalidate);
    return()=>{for(const event of ['nbai-auth-state-refresh','nbai-bootstrap-refresh','nbai-active-case-updated','nbai-workspace-data-updated','storage']) window.removeEventListener(event,invalidate);};
  },[]);
  const send=useCallback(async text=>{
    const message=text.trim(); if(!message || message.length>6000 || busy.current)return;
    busy.current=true; const version=++epoch.current, token=getToken(), owner=getCurrentUserLocal()?.id;
    const valid=()=>active.current && version===epoch.current && token===getToken() && owner===getCurrentUserLocal()?.id;
    setState(s=>({status:'loading',messages:[...s.messages.slice(-7),{role:'user',text:message}]}));
    try {
      const ownedCase=assistantCaseId(caseId);
      const response=await sendAIMessage({message,language,workspace, ...(ownedCase ? {case_id:ownedCase} : {})});
      if(!valid())return;
      const result=assistantResponse(response.data);
      setState(s=>({status:result.status,messages:[...s.messages,{role:'assistant',...result}]}));
    } catch {
      if(valid())setState(s=>({...s,status:'error'}));
    } finally {if(valid())busy.current=false;}
  },[caseId,language,workspace]);
  return {state,send,workspace};
}
