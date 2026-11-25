import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { activeNavigation } from '../../navigation/workspaceNavigation';

export default function WorkspaceNavigation({ groups, mobile = false, onNavigate, onHelp }) {
  const location = useLocation();
  const { t } = useTranslation();
  const active = activeNavigation(location, groups);
  return <nav aria-label={t('shell.navigation')} className={`nb-shell-navigation ${mobile ? 'is-mobile' : 'is-desktop'}`}>
    {groups.map(group => {
      const links = group.items.map(item => item.path
        ? <Link key={item.id} to={item.path} aria-current={active?.id === item.id ? 'page' : undefined} className="nb-shell-link" onClick={event => {
          // Preserve native open-in-new-tab and modified-click behavior.
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) onNavigate?.();
        }}><span>{t(item.labelKey)}</span>{item.noteKey && <small>{t(item.noteKey)}</small>}</Link>
        : <button key={item.id} type="button" className="nb-shell-link" onClick={() => { onNavigate?.(); onHelp?.(); }} title={t('shell.helpDescription')}>{t(item.labelKey)}</button>);
      if (group.id === 'overview') return <div key={group.id}>{links}</div>;
      return <details key={group.id + ':' + (active?.group.id === group.id)} className="nb-shell-group" open={active?.group.id === group.id}>
        <summary>{t(group.labelKey)}</summary><div className="nb-shell-group-items">{links}</div>
      </details>;
    })}
  </nav>;
}
