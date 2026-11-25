import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import useAssistant from '../hooks/useAssistant';
import {openChatAction} from '../utils/chatActions';
import '../styles/assistant-workspace.css';

export default function AssistantConversation({initialPrompt='',workspace:scope,language:providedLanguage}){
  const {i18n}=useTranslation(), language=(providedLanguage||i18n.language).startsWith('fr')?'fr':'en', fr=language==='fr';
  const tr=(en,french)=>fr?french:en, navigate=useNavigate();
  const {state,send,workspace}=useAssistant(language,scope);
  const [input,setInput]=useState(initialPrompt);
  const labels={general:tr('AI Assistant','Assistant IA'),overview:tr('Overview','Vue d’ensemble'),assessment:tr('Assessment','Évaluation'),preparation:tr('Preparation','Préparation'),explore:tr('Explore Canada','Explorer le Canada'),career:tr('Career research','Recherche de carrière'),learning:tr('Language practice','Pratique linguistique'),updates:tr('Immigration Updates','Actualités d’immigration')};
  const suggestions=workspace==='learning' ? [tr('Explain how to make a polite request in English.','Explique comment formuler une demande polie en français.'),tr('Explain the difference between practice and qualifying language evidence.','Explique la différence entre la pratique et les résultats linguistiques reconnus.')] : [tr('Help me organize questions to verify with official sources.','Aide-moi à organiser les questions à vérifier dans les sources officielles.'),tr('Explain the difference between recorded facts and hypothetical scenarios.','Explique la différence entre les faits enregistrés et les scénarios hypothétiques.')];
  async function submit(event){event.preventDefault();if(state.status==='loading'||!input.trim())return;const text=input;await send(text);}
  return <section className="assistant-conversation" aria-label={tr('Contextual assistance','Assistance contextuelle')} data-testid="assistant-conversation">
    <p className="assistant-scope">{tr('Workspace','Espace')}: {labels[workspace]}</p>
    <p>{tr('Educational assistance. Calculations and evidence remain in their existing tools. Nothing is sent until you select Send.','Assistance pédagogique. Les calculs et les preuves restent dans leurs outils. Rien n’est envoyé avant votre sélection d’Envoyer.')}</p>
    <details><summary>{tr('What is shared?','Quels renseignements sont transmis ?')}</summary><p>{tr('Your current question and a minimal server-owned workspace/case type. Career research may include your recorded occupation and province. No documents, household details, names, numerical CRS results or chat history are sent automatically. Include only text you choose to share.','Votre question et un contexte minimal d’espace et de type de dossier résolu par le serveur. La recherche de carrière peut inclure votre profession et province déclarées. Aucun document, détail du ménage, nom, résultat chiffré SCG ni historique de conversation n’est envoyé automatiquement. Partagez seulement le texte de votre choix.')}</p></details>
    <div className="assistant-suggestions">{suggestions.map(text=><button type="button" key={text} onClick={()=>setInput(text)}>{text}</button>)}</div>
    <div className="assistant-transcript" aria-live="polite" aria-busy={state.status==='loading'}>{state.messages.map((m,index)=><article key={index} className={'assistant-message '+m.role}><strong>{m.role==='user'?tr('You','Vous'):m.status==='available'?tr('AI-generated explanation','Explication générée par IA'):m.status==='unavailable'?tr('Provider unavailable','Fournisseur indisponible'):tr('Application-owned reference','Référence de l’application')}</strong><p>{m.text||m.reply}</p>{m.insights?.length>0&&<details><summary>{tr('Limitations and observations','Limites et observations')}</summary><ul>{m.insights.map((x,i)=><li key={i}>{x}</li>)}</ul></details>}<div className="assistant-actions">{m.actions?.map((x,i)=><button type="button" key={i} onClick={()=>openChatAction(x.route,navigate)}>{x.label} ↗</button>)}</div></article>)}</div>
    {state.status==='loading'&&<p role="status">{tr('Waiting for a validated response…','En attente d’une réponse validée…')}</p>}
    {state.status==='error'&&<p role="alert">{tr('Assistance unavailable or not permitted for this feature. Your question remains below; no response was invented.','Assistance indisponible ou non autorisée pour cette fonctionnalité. Votre question reste ci-dessous ; aucune réponse n’a été inventée.')}</p>}
    <form onSubmit={submit}><label>{tr('Your question or selected practice text','Votre question ou texte de pratique sélectionné')}<textarea value={input} maxLength={6000} rows={4} onChange={e=>setInput(e.target.value)} /></label><button type="submit" disabled={state.status==='loading'||!input.trim()}>{tr('Send','Envoyer')}</button></form>
    <p><Link to="/chat">{tr('Open the full AI Assistant','Ouvrir l’Assistant IA complet')}</Link></p>
  </section>;
}
