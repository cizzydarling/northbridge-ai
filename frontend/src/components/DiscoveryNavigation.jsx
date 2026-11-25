import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { discoveryDestination } from '../utils/discoveryWorkspace';
import '../styles/discovery-workspace.css';
export default function DiscoveryNavigation({
  learning = false
}) {
  const location = useLocation(),
    {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr');
  const items = learning ? [['/profile?section=learning', 'Overview', 'Vue d’ensemble'], ['/profile?section=learning&learning=evidence', 'Language evidence', 'Résultats linguistiques'], ['/language-practice?target_language=en', 'English practice', 'Pratique de l’anglais'], ['/language-practice?target_language=fr', 'French practice', 'Pratique du français'], ['/profile?section=learning&learning=education', 'Education', 'Formation'], ['/official-finders?tab=schools', 'Schools & DLI', 'Établissements et EED'], ['/official-finders?tab=tests', 'Test centres', 'Centres de tests'], ['/citizenship', 'Citizenship', 'Citoyenneté']] : [['/strategy', 'Overview', 'Vue d’ensemble'], ['/strategy?discovery=provinces', 'Provinces & territories', 'Provinces et territoires'], ['/career-match', 'Career research', 'Recherche de carrière'], ['/career-match/saved', 'Saved jobs', 'Emplois sauvegardés'], ['/official-finders?tab=schools&workspace=discovery', 'Education', 'Formation'], ['/strategy#program-references', 'Program references', 'Références de programmes']];
  function current(path) {
    const target = new URL(path, 'https://local.invalid'),
      params = new URLSearchParams(location.search);
    return target.pathname === location.pathname && target.hash === location.hash && [...target.searchParams].every(([k, v]) => params.get(k) === v) && !(target.pathname === '/strategy' && !target.search && params.has('discovery')) && !(target.pathname === '/profile' && target.searchParams.get('section') === 'learning' && !target.searchParams.has('learning') && params.has('learning'));
  }
  return <nav className="discovery-navigation" aria-label={learning ? fr ? 'Sections Langue et formation' : 'Language and education sections' : fr ? 'Sections Explorer le Canada' : 'Explore Canada sections'}>{items.map(([path, en, french]) => <Link key={path} to={discoveryDestination(location, path)} aria-current={current(path) ? 'page' : undefined}>{fr ? french : en}</Link>)}</nav>;
}
