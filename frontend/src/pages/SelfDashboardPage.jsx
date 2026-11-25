import '../styles/command-centre.css';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import { Alert, LoadingState } from '../components/ui/Feedback';
import CommandCentre from '../components/CommandCentre';
import useCommandOverview from '../hooks/useCommandOverview';

export default function SelfDashboardPage() {
  const {t}=useTranslation();
  const {view,ready,retry}=useCommandOverview();
  const location=useLocation();
  useEffect(()=>{
    if(!ready || location.hash!=='#workspace-roadmap')return;
    const frame=requestAnimationFrame(()=>{
      const target=document.getElementById('workspace-roadmap');
      target?.setAttribute('tabindex','-1');target?.focus({preventScroll:true});target?.scrollIntoView({block:'start'});
    });
    return()=>cancelAnimationFrame(frame);
  },[ready,location.hash]);
  return <Layout><div className="premium-core premium-overview command-centre" data-testid="premium-overview" data-state={ready?'ready':view.state}>
    {!ready?<><header className="command-welcome"><div><p className="command-eyebrow">{t('command.eyebrow')}</p><h1>{t('command.title')}</h1></div></header>{view.state==='error'?<Alert onRetry={retry} retryLabel={t('command.retry')}>{t('command.failed')}</Alert>:<LoadingState>{t('command.loading')}</LoadingState>}</>:<>{view.partial&&<Alert tone="warning" onRetry={retry} retryLabel={t('command.retry')}>{t('command.partial')}</Alert>}<CommandCentre context={view.context} facts={view.facts}/></>}
  </div></Layout>;
}
