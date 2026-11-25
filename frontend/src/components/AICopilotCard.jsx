import AssistantConversation from './AssistantConversation';
import PreparationScope from './PreparationScope';
import FeatureAvailability from './FeatureAvailability';
export default function AICopilotCard({title='AI Assistant',description='',language='en',className='',premiumLocked=false,contextual=false}) {
 const prompt=language==='fr'?'Aide-moi à organiser les renseignements à vérifier dans cet espace, sans conclure à une admissibilité.':'Help me organize information to verify in this workspace without deciding eligibility.';
 if(contextual&&premiumLocked)return <section className={'nb-card p-5 '+className}><FeatureAvailability required="pro"/></section>;
 if(contextual)return <section className={'nb-card p-5 '+className}><h2>{language==='fr'?'Une question pendant la rédaction ?':'A question while you write?'}</h2><p>{language==='fr'?'Ouvrez l’assistance partagée sans quitter votre brouillon. Vous choisissez le texte à envoyer.':'Open shared assistance without leaving your draft. You choose what text to send.'}</p><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent('nbai-open-assistant',{detail:{initialPrompt:prompt}}))}>{language==='fr'?'Ouvrir l’assistance contextuelle':'Open contextual assistance'}</button></section>;
 return <section className={'nb-card p-5 '+className}><h2>{title}</h2><p>{description}</p>{premiumLocked?<FeatureAvailability required="pro"/>:<PreparationScope viewKey={language}><AssistantConversation initialPrompt={prompt} language={language}/></PreparationScope>}</section>;
}
