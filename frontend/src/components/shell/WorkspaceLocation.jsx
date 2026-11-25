import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { activeNavigation, nestedTitles, navigationParent } from '../../navigation/workspaceNavigation';

export default function WorkspaceLocation({ groups }) {
  const { t } = useTranslation();
  const location = useLocation();
  const active = activeNavigation(location, groups);
  const parent=groups.flatMap(g=>g.items).find(x=>x.id===navigationParent(active?.id));
  const titleKey = nestedTitles[location.pathname] || active?.labelKey;
  return <div className="nb-shell-location" aria-label={t('shell.breadcrumb')}>
    <p>{t(parent?.labelKey || 'shell.groups.workspace')}</p>
    {titleKey && <p className="nb-shell-title">{t(titleKey)}</p>}
  </div>;
}
