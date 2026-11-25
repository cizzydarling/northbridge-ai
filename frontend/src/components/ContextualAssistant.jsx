import {useEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import AssistantConversation from './AssistantConversation';
import PreparationScope from './PreparationScope';
export default function ContextualAssistant(){
 const {i18n}=useTranslation(),fr=i18n.language.startsWith('fr'),location=useLocation();
 const [open,setOpen]=useState(false),trigger=useRef(null),close=useRef(null);
 useEffect(()=>{if(open)close.current?.focus();},[open]);
 function dismiss(){setOpen(false);trigger.current?.focus();}
 if(location.pathname==='/chat')return null;
 return <div className="contextual-assistant" key={location.pathname}><button ref={trigger} type="button" aria-expanded={open} aria-controls="contextual-assistant-panel" onClick={()=>setOpen(x=>!x)}>{fr?'Assistance IA':'AI assistance'}</button>{open&&<aside id="contextual-assistant-panel" role="dialog" aria-modal="false" aria-label={fr?'Assistance IA contextuelle':'Contextual AI assistance'} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();dismiss();}}}><header><h2>{fr?'Assistance dans cet espace':'Help in this workspace'}</h2><button ref={close} type="button" onClick={dismiss}>{fr?'Fermer':'Close'}</button></header><PreparationScope viewKey={location.pathname+location.search+location.hash+i18n.language}><AssistantConversation /></PreparationScope></aside>}</div>;
}
