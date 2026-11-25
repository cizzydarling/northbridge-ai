import {useLocation} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import Layout from '../components/Layout';
import PreparationScope from '../components/PreparationScope';
import AssistantConversation from '../components/AssistantConversation';
export default function ChatPage(){
 const location=useLocation(),{i18n}=useTranslation(),fr=i18n.language.startsWith('fr');
 const supplied=location.state?.initialPrompt || location.state?.prompt;
 const initial=typeof supplied==='string'?supplied.slice(0,6000):'';
 return <Layout><main className="assistant-page mx-auto max-w-4xl space-y-5"><h1 className="text-3xl font-semibold">{fr?'Assistant IA':'AI Assistant'}</h1><p>{fr?'Expliquez, organisez et préparez avec des limites explicites.':'Explain, organize and prepare with clear boundaries.'}</p><PreparationScope viewKey={location.search+i18n.language}><AssistantConversation initialPrompt={initial}/></PreparationScope></main></Layout>;
}
