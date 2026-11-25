import {useEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import AssistantConversation from './AssistantConversation';
import PreparationScope from './PreparationScope';
export default function ContextualAssistant(){
 const {i18n}=useTranslation(),fr=i18n.language.startsWith('fr'),location=useLocation();
 const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width:767px)').matches);
 const [initialPrompt,setInitialPrompt]=useState('');
 const [open,setOpen]=useState(false),trigger=useRef(null),close=useRef(null),opener=useRef(null);
 useEffect(()=>{const media=window.matchMedia('(max-width:767px)');const update=()=>setMobile(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 useEffect(()=>{const shell=trigger.current?.closest('.nb-commercial');shell?.classList.toggle('ai-docked',open);if(open)close.current?.focus();const overflow=document.body.style.overflow;if(open&&mobile)document.body.style.overflow='hidden';return()=>{shell?.classList.remove('ai-docked');document.body.style.overflow=overflow;};},[open,mobile]);
 useEffect(()=>{const show=event=>{opener.current=document.activeElement;setInitialPrompt(typeof event.detail?.initialPrompt==='string'?event.detail.initialPrompt.slice(0,6000):'');setOpen(true);};window.addEventListener('nbai-open-assistant',show);return()=>window.removeEventListener('nbai-open-assistant',show);},[]);
 function dismiss(){setOpen(false);(opener.current?.isConnected?opener.current:trigger.current)?.focus();}
 if(location.pathname==='/chat')return null;
 return <div className="contextual-assistant" key={location.pathname}><button ref={trigger} type="button" aria-expanded={open} aria-controls="contextual-assistant-panel" onClick={event=>{opener.current=event.currentTarget;setOpen(x=>!x);}}>{fr?'Assistance IA':'AI assistance'}</button>{open&&<aside id="contextual-assistant-panel" role="dialog" aria-modal={mobile} aria-label={fr?'Assistance IA contextuelle':'Contextual AI assistance'} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();dismiss();}else if(e.key==='Tab'&&mobile){const nodes=[...e.currentTarget.querySelectorAll('button:not([disabled]),a[href],textarea,summary')].filter(n=>n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}}><header><h2>{fr?'Assistance dans cet espace':'Help in this workspace'}</h2><button ref={close} type="button" onClick={dismiss}>{fr?'Fermer':'Close'}</button></header><PreparationScope viewKey={location.pathname+location.search+location.hash+i18n.language}><AssistantConversation initialPrompt={initialPrompt} /></PreparationScope></aside>}</div>;
}
