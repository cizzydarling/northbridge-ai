import AssistantConversation from './AssistantConversation';
import PreparationScope from './PreparationScope';
import FeatureAvailability from './FeatureAvailability';
export default function AICopilotCard({title='AI Assistant',description='',language='en',className='',premiumLocked=false}) {
 const prompt=language==='fr'?'Aide-moi à organiser les renseignements à vérifier dans cet espace, sans conclure à une admissibilité.':'Help me organize information to verify in this workspace without deciding eligibility.';
 return <section className={'nb-card p-5 '+className}><h2>{title}</h2><p>{description}</p>{premiumLocked?<FeatureAvailability required="pro"/>:<PreparationScope viewKey={language}><AssistantConversation initialPrompt={prompt} language={language}/></PreparationScope>}</section>;
}
