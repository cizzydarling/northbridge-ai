import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { activeNavigation, primaryNavigationIds } from '../../navigation/workspaceNavigation';
import WorkspaceGlyph from './WorkspaceGlyph';
export default function WorkspaceNavigation({ groups, mobile = false, onNavigate, onHelp }) {
  const location = useLocation();
  const {
    t
  } = useTranslation();
  const active = activeNavigation(location, groups);
  const all=groups.flatMap(group=>group.items);
  const glyphs={overview:'overview',explore:'explore',assess:'assess',language:'education',preparation:'preparation',updates:'updates',assistant:'assistant',profile:'profile',household:'household',career:'career',billing:'account'};
  const renderLink = (item, primary = false) => item.path ? <Link key={item.id} to={primary && item.workspacePath ? item.workspacePath : item.path} aria-current={active?.id === item.id ? 'page' : undefined} className="nb-shell-link" onClick={event => {
          // Preserve native open-in-new-tab and modified-click behavior.
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) onNavigate?.();
        }}><WorkspaceGlyph name={glyphs[item.id]||'documents'}/><span>{t(item.labelKey)}{primary&&item.id==='explore'&&<small>{t('command.strategyHint')}</small>}{item.noteKey && <small>{t(item.noteKey)}</small>}</span></Link> : <button key={item.id} type="button" className="nb-shell-link" onClick={() => { onNavigate?.(); onHelp?.(); }} title={t('shell.helpDescription')}>{t(item.labelKey)}</button>;
  return <nav aria-label={t('shell.navigation')} className={`nb-shell-navigation ${mobile ? 'is-mobile' : 'is-desktop'}`}>
    <div className="nb-shell-primary" aria-label={t('command.connectedTitle')}>{primaryNavigationIds.map(id=>all.find(item=>item.id===id)).filter(Boolean).map(item=>renderLink(item,true))}</div>
    <p className="nb-shell-secondary-label">{t('command.secondary')}</p>
    {groups.map(group => {
      const secondary=group.items.filter(item=>!primaryNavigationIds.includes(item.id));
      if(!secondary.length)return null;
      const open=secondary.some(item=>item.id===active?.id);
      return <details key={group.id + ':' + open} className="nb-shell-group" open={open}>
        <summary>{t(group.labelKey)}</summary><div className="nb-shell-group-items">{secondary.map(item=>renderLink(item))}</div>
      </details>;
    })}
  </nav>;
}
