import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import DiscoveryNavigation from '../components/DiscoveryNavigation';
import { canadaDestinations, destinationFor } from '../content/canadaDestinations';
import { discoveryDestination } from '../utils/discoveryWorkspace';
export default function ProvinceJobMatchPage() {
  const [params, setParams] = useSearchParams(),
    location = useLocation(),
    {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en;
  const [occupation, setOccupation] = useState(params.get('occupation') || ''),
    [province, setProvince] = useState(destinationFor(params.get('province'))?.code || ''),
    [noc, setNoc] = useState(params.get('noc') || '');
  const place = destinationFor(province),
    search = new URLSearchParams({
      searchstring: occupation,
      locationstring: place?.en || 'Canada'
    });
  const jobUrl = (fr ? "https://www.guichetemplois.gc.ca/rechercheemplois" : "https://www.jobbank.gc.ca/jobsearch/jobsearch") + '?' + search;
  return <Layout><div className="discovery-workspace"><header><p className="discovery-eyebrow">{tr('Province and territory job research', 'Recherche d’emploi par province et territoire')}</p><h1>{tr('Official Job Bank search', 'Recherche officielle Guichet-Emplois')}</h1><p className="discovery-lead">{tr('Prepare an external search. No external widget or job list is loaded automatically.', 'Préparez une recherche externe. Aucun composant externe ni liste d’emplois n’est chargé automatiquement.')}</p></header><DiscoveryNavigation /><form className="discovery-card" onSubmit={e => {
        e.preventDefault();
        setParams(current => {
          const next = new URLSearchParams(current);
          next.set('province', province);
          next.set('occupation', occupation);
          next.set('noc', noc);
          return next;
        });
      }}><div className="discovery-form-grid"><label>{tr('Occupation', 'Profession')}<input value={occupation} onChange={e => setOccupation(e.target.value)} /></label><label>{tr('Province or territory', 'Province ou territoire')}<select value={province} onChange={e => setProvince(e.target.value)}><option value="">Canada</option>{canadaDestinations.map(p => <option key={p.code} value={p.code}>{fr ? p.fr : p.en}</option>)}</select></label><label>{tr('NOC context — user-recorded', 'Contexte CNP — déclaré')}<input value={noc} onChange={e => setNoc(e.target.value)} /></label></div><div className="discovery-actions"><button type="submit">{tr('Update search', 'Actualiser la recherche')}</button><a href={jobUrl} target="_blank" rel="noopener noreferrer">{tr('Open in Job Bank ↗', 'Ouvrir dans Guichet-Emplois ↗')}</a><Link to={discoveryDestination(location, '/career-match?province=' + province + '&occupation=' + encodeURIComponent(occupation) + '&noc=' + encodeURIComponent(noc))}>{tr('Continue in career research', 'Poursuivre dans la recherche de carrière')}</Link></div></form><p className="discovery-note">{tr('This is an official search link, not a listing, job offer, work authorization or immigration assessment. Current postings, employers, wages and requirements must be checked on the source site.', 'Ceci est un lien de recherche officiel, pas une annonce, une offre d’emploi, une autorisation de travail ni une évaluation d’immigration. Vérifiez les annonces, employeurs, salaires et exigences actuels sur le site source.')}</p></div></Layout>;
}
