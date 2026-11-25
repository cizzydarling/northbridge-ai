import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { activeNavigation, primaryNavigationIds,workspaceChildren,navigationParent } from '../../navigation/workspaceNavigation';
import {useState} from 'react';
import WorkspaceGlyph from './WorkspaceGlyph';
export default function WorkspaceNavigation({ groups, mobile = false, onNavigate, onHelp }) {
  const location = useLocation();
  const {
    t
  } = useTranslation();
  const active = activeNavigation(location, groups);
  const [expanded,setExpanded]=useState({});
  const all=groups.flatMap(group=>group.items);
  const glyphs={overview:'overview',explore:'explore',assess:'assess',language:'education',preparation:'preparation',updates:'updates',assistant:'assistant',profile:'profile',household:'household',career:'career',billing:'account'};
  const evidenceView=new URLSearchParams(location.search).get("section")==="language"||new URLSearchParams(location.search).get("learning")==="evidence";
  const renderLink = (item, primary = false) => item.path ? <Link key={item.id} to={primary && item.workspacePath ? item.workspacePath : item.path} aria-current={active?.id === item.id && (item.id!=='language'||(primary?!evidenceView:evidenceView)) ? 'page' : undefined} className="nb-shell-link" onClick={event => {
          // Preserve native open-in-new-tab and modified-click behavior.
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) onNavigate?.();
        }}><WorkspaceGlyph name={glyphs[item.id]||'documents'}/><span>{t(item.labelKey)}{primary&&item.id==='explore'&&<small>{t('command.strategyHint')}</small>}{item.noteKey && <small>{t(item.noteKey)}</small>}</span></Link> : <button key={item.id} type="button" className="nb-shell-link" onClick={() => { onNavigate?.(); onHelp?.(); }} title={t('shell.helpDescription')}>{t(item.labelKey)}</button>;
  const childrenFor=id=>{const children=(workspaceChildren[id]||[]).map(child=>all.find(x=>x.id===child)).filter(Boolean);if(id==='language')children.unshift({...all.find(x=>x.id==='language'),workspacePath:null,labelKey:'command.languageEvidence'});return children;};
  return <nav aria-label={t('shell.navigation')} className={`nb-shell-navigation ${mobile ? 'is-mobile' : 'is-desktop'}`}>
    <div className="nb-shell-primary" aria-label={t('command.connectedTitle')}>{primaryNavigationIds.map(id=>all.find(item=>item.id===id)).filter(Boolean).map(item=>{const children=childrenFor(item.id),isActive=navigationParent(active?.id)===item.id,open=expanded[item.id]??isActive;return <div className="nb-nav-workspace" key={item.id} data-active={isActive}><div className="nb-nav-parent-row">{renderLink(item,true)}{children.length>0&&<button type="button" aria-expanded={open} aria-controls={`${mobile?'mobile':'desktop'}-${item.id}-tools`} aria-label={t(item.labelKey)+' — '+t('command.secondary')} onClick={()=>setExpanded(old=>({...old,[item.id]:!open}))}>{open?'−':'+'}</button>}</div>{children.length>0&&open&&<div className="nb-nav-children" id={`${mobile?'mobile':'desktop'}-${item.id}-tools`} role="group" aria-label={t(item.labelKey)}>{children.map(child=>renderLink(child))}</div>}</div>;})}</div>
    <div className="nb-nav-account">{groups.filter(g=>['account','admin'].includes(g.id)).flatMap(g=>g.items).concat(all.filter(x=>x.id==='profile')).map(item=>renderLink(item))}</div>
  </nav>;
}
