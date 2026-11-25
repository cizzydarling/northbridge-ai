import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { NextActionPanel } from './PremiumWorkspacePrimitives';
import PremiumAvailability from './shell/PremiumAvailability';
import WorkspaceGlyph from './shell/WorkspaceGlyph';
import { commandObjective, commandRoadmap, preparationState, profileState } from '../utils/commandCentre';

function SectionTitle({children,eyebrow}) {
  return <header className="command-section-title">{eyebrow&&<p>{eyebrow}</p>}<h2>{children}</h2></header>;
}
export default function CommandCentre({facts,context}) {
  const {t,i18n}=useTranslation();
  const objective=commandObjective(facts.caseType),profile=profileState(facts.profile),preparation=preparationState(facts);
  const copy=key=>t('command.'+key);
  const objectiveName=copy('objectives.'+objective.key+'.name');
  const languageState=facts.languageState==='missing'?'missing':facts.languageState==='unknown'?'unavailable':facts.languageState==='needs_review'?'review':'recorded';
  const priorities=Object.fromEntries(['next','why','continue','choose','suggested','secondary','retained','recordLanguage','missingLanguageReason','checkLanguage','unavailableLanguageReason','completeProfile','profileReason','reviewLanguage','languageReason','checkSources','sourceReason'].map(key=>[key,copy('priority.'+key)]));
  const workspaces=[
    ['explore','/strategy','explore'],['assess','/strategy#assess-my-options','assess'],
    ['education','/profile?section=language#language-evidence','education'],['preparation','/self/application','preparation'],
    ['updates','/strategy#immigration-updates','updates'],['assistant','/chat','assistant']
  ];
  const timestamp=facts.updatedAt?new Date(facts.updatedAt):null;
  const date=timestamp&&!Number.isNaN(timestamp.valueOf())?timestamp.toLocaleDateString(i18n.language):null;
  return <>
    <header className="command-welcome">
      <div><p className="command-eyebrow">{copy('eyebrow')}</p><h1 className="premium-greeting">{facts.profile?.first_name?t('command.welcome',{name:facts.profile.first_name}):copy('title')}</h1><p>{copy('intro')}</p></div>
      <Link className="command-text-link" to={'/applications?case_id='+facts.caseId}>{copy('changeWorkspace')} <span aria-hidden="true">↗</span></Link>
    </header>

    <section className="command-context premium-case-hero" data-testid="active-workspace" aria-label={copy('contextTitle')}>
      <div className="command-objective"><span className="command-context-icon"><WorkspaceGlyph name={objective.icon}/></span><div><p className="command-eyebrow">{copy('activeWorkspace')} #{facts.caseId}</p><h2>{context.case.case_title||objectiveName}</h2>{context.case.case_title&&<p>{objectiveName}</p>}</div></div>
      <div className="command-context-facts premium-facts">
        <div><span>{copy('profile')}</span><strong>{copy('profileStates.'+profile)}</strong><Link to="/profile">{copy('reviewDetails')}</Link></div>
        <div><span>{copy('household')}</span><strong>{facts.people===null?copy('state.unavailable'):t('command.people',{count:facts.people})}</strong><Link to="/household">{copy('reviewHousehold')}</Link></div>
        <div><span>{copy('planningLocation')}</span><strong>{facts.profile?.preferred_province||copy('informationNeeded')}</strong><small>{copy('userReported')}</small></div>
      </div>
    </section>
    <p className="command-context-note">{copy('contextNote')}</p>

    <div className="command-priority-grid">
      <NextActionPanel key={facts.userId+':'+facts.caseId} facts={facts} copy={{...priorities,specificActions:true}}/>
      <aside className="command-assistant"><WorkspaceGlyph name="assistant"/><p className="command-eyebrow">{copy('assistantEyebrow')}</p><h2>{copy('assistantTitle')}</h2><p>{copy('assistantBody')}</p><Link to="/chat">{copy('assistantAction')} <span aria-hidden="true">→</span></Link><small>{copy('assistantNote')}</small></aside>
    </div>

    <div className="command-summary-grid">
      <section className="command-section" data-testid="objective-assessment">
        <SectionTitle eyebrow={copy('assessmentEyebrow')}>{copy('objectives.'+objective.key+'.assessmentTitle')}</SectionTitle>
        {objective.key==='residence'?<><p className={'command-state command-state-'+languageState}>{copy('languageStates.'+languageState)}</p><p>{copy('residenceAssessment')}</p><p className="command-caption">{copy('assessmentLimit')}</p></>:<p>{copy('objectives.'+objective.key+'.assessmentBody')}</p>}
        <Link className="command-text-link" to={objective.assessment}>{copy('objectives.'+objective.key+'.assessmentAction')} <span aria-hidden="true">→</span></Link>
      </section>
      <section className="command-section" data-testid="pathway-discovery">
        <SectionTitle eyebrow={copy('discoveryEyebrow')}>{copy('objectives.'+objective.key+'.discoveryTitle')}</SectionTitle>
        <p>{copy('objectives.'+objective.key+'.discoveryBody')}</p><p className="command-caption">{copy('sourceNote')}</p>
        <Link className="command-text-link" to={objective.resource}>{copy('exploreReferences')} <span aria-hidden="true">→</span></Link>
      </section>
      <section className="command-section command-preparation" data-testid="preparation-summary">
        <SectionTitle eyebrow={copy('preparationEyebrow')}>{copy('preparationTitle')}</SectionTitle>
        <dl><div><dt>{copy('savedWork')}</dt><dd>{copy('preparationStates.'+preparation)}</dd></div><div><dt>{copy('documents')}</dt><dd>{facts.documents===null?copy('state.unavailable'):t('command.documentCount',{count:facts.documents.length})}</dd></div><div><dt>{copy('languageEvidence')}</dt><dd>{copy('languageStates.'+languageState)}</dd></div></dl>
        {date&&<p className="command-caption">{t('command.lastSaved',{date})}</p>}
        <p className="command-caption">{copy('savedLimit')}</p><div className="command-inline-links"><Link to={'/forms?case_id='+facts.caseId}>{copy('forms')}</Link><Link to="/documents">{copy('openDocuments')}</Link><Link to={'/documents/generator?case_id='+facts.caseId}>{copy('drafts')}</Link></div>
      </section>
    </div>

    <section id="workspace-roadmap" className="command-roadmap-section" aria-label={copy('roadmapTitle')}>
      <SectionTitle eyebrow={copy('roadmapEyebrow')}>{copy('roadmapTitle')}</SectionTitle><p className="command-caption">{copy('roadmapLimit')}</p>
      <ol className="command-roadmap">{commandRoadmap(facts).map((step,index)=><li key={step.id}><span className="command-step-number" aria-hidden="true">{index+1}</span><div><h3><Link to={step.path}>{copy('steps.'+step.id)}</Link></h3><span className={'command-step-state command-state-'+step.state}>{copy('state.'+step.state)}</span></div></li>)}</ol>
    </section>

    <section className="command-connected" aria-label={copy('connectedTitle')}>
      <SectionTitle eyebrow={copy('connectedEyebrow')}>{copy('connectedTitle')}</SectionTitle>
      <nav className="command-workspaces" aria-label={copy('connectedTitle')}>{workspaces.map(([key,path,icon])=><Link to={path} key={key}><span className="command-workspace-icon"><WorkspaceGlyph name={icon}/></span><div><h3>{copy('workspaces.'+key+'.title')}</h3><p>{copy('workspaces.'+key+'.body')}</p></div><span aria-hidden="true">↗</span></Link>)}</nav>
      <div className="command-inline-links"><Link to="/career-match">{copy('career')}</Link><Link to="/citizenship">{copy('citizenship')}</Link><Link to="/language-practice">{copy('languagePractice')}</Link><Link to="/documents/review">{copy('documentReview')}</Link></div>
    </section>
    <PremiumAvailability/>
  </>;
}
