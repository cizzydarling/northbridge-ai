import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { preparationSections, preparationDestination } from '../utils/preparationWorkspace';
import '../styles/preparation-workspace.css';
export default function PreparationNavigation({
  caseId
}) {
  const location = useLocation(),
    {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr');
  const labels = fr ? ['Vue d’ensemble', 'Ménage', 'Formulaires', 'Documents', 'Atelier de rédaction', 'Révision', 'Feuille de route'] : ['Overview', 'Household', 'Forms', 'Documents', 'Writing Studio', 'Review', 'Roadmap'];
  const roadmap = new URLSearchParams(location.search).get('preparation') === 'roadmap';
  return <nav className="preparation-navigation" aria-label={fr ? 'Sections de ma préparation' : 'My Preparation sections'}>{preparationSections.map(([id, path], i) => <Link key={id} to={preparationDestination(location, path, caseId)} aria-current={id === 'roadmap' ? roadmap ? 'page' : undefined : location.pathname === path && !roadmap ? 'page' : undefined}>{labels[i]}</Link>)}</nav>;
}
