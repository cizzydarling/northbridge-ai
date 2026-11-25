import { useTranslation } from 'react-i18next';
export default function CrsResultSummary({
  result,
  labels = {}
}) {
  const {
      i18n
    } = useTranslation(),
    fr = i18n.language.startsWith('fr'),
    tr = (en, french) => fr ? french : en,
    b = result.baseline,
    s = result.scenario;
  const parts = [['core', 'Human capital', 'Capital humain'], ['spouse', 'Spouse factors', 'Facteurs du conjoint'], ['transferability', 'Transferability', 'Transférabilité'], ['additional', 'Additional factors', 'Facteurs supplémentaires']];
  return <section className="crs-result-summary" aria-label={tr('CRS result summary', 'Résumé du résultat SCG')}><div className="crs-result-top" role="status"><div><p>{tr('Conditional CRS estimate', 'Estimation SCG conditionnelle')}</p><strong className="crs-total">{b.score ?? '—'} <small>/ {b.maximum_points ?? tr('Maximum unavailable', 'Maximum indisponible')}</small></strong><p>{b.score == null ? tr('Score withheld — evidence needs review', 'Score non calculé — preuves à vérifier') : tr('Based on qualifying declarations and selected language evidence', 'Selon les déclarations admissibles et les preuves linguistiques sélectionnées')}</p></div>{s && <div className="crs-scenario-total"><p>{tr('Hypothetical estimate', 'Estimation hypothétique')}</p><strong>{s.score ?? '—'}</strong><p>{tr('Difference', 'Écart')} : {b.score != null && s.score != null && result.score_difference != null ? (result.score_difference > 0 ? '+' : '') + result.score_difference : '—'}</p><p>{tr('Actual profile preserved', 'Profil réel préservé')}</p></div>}</div><p>{tr('Calculated', 'Calculé le')} : {b.calculation_date} · {tr('Effective', 'En vigueur')} : {b.effective_from}</p><p>{tr('Rule version', 'Version des règles')} : {b.ruleset_version}</p>{b.score != null && b.score > 0 && <div className="crs-contributions" aria-label={tr('Component contributions to total', 'Contributions des composantes au total')}><p>{tr('Bars show each component’s contribution to this total, not progress toward its maximum.', 'Les barres représentent la contribution de chaque composante à ce total, pas une progression vers son maximum.')}</p>{parts.map(([key, en, french]) => <div className="crs-contribution" key={key}><span>{tr(en, french)}</span><strong>{b.section_totals[key]} {tr('points', 'points')}</strong><div className="crs-bar" aria-hidden="true"><span style={{
            width: Math.max(0, Math.min(100, b.section_totals[key] / b.score * 100)) + '%'
          }} /></div></div>)}</div>}{b.score == null && <ul>{b.missing_inputs.map(key => <li key={key}>{labels[key] || tr('Additional evidence required', 'Preuves supplémentaires requises')}</li>)}</ul>}<p className="assessment-caption">{tr('Conditional ranking estimate only. This is not an IRCC score, an eligibility finding or an invitation prediction.', 'Estimation conditionnelle du classement seulement. Ce n’est ni un score d’IRCC, ni une conclusion d’admissibilité, ni une prédiction d’invitation.')}</p></section>;
}
