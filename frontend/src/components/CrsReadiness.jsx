import CrsResultSummary from './CrsResultSummary';
import EvidenceReconciliation from './EvidenceReconciliation';
import Button from "./ui/Button";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getCurrentUserLocal, getToken, getApplicationContext, getCrsPreparation, reviewCrsInputs } from "../api";
import RuleTrust from "./RuleTrust";
import { scenarioFacts } from '../utils/assessmentWorkspace';
export default function CrsReadiness({
  caseId,
  profile = null,
  comparison = false,
  connected = false,
  initialResult = null,
  onResult
}) {
  const {
    i18n
  } = useTranslation();
  const fr = i18n.language.startsWith("fr");
  const tr = (en, french) => fr ? french : en;
  const [age, setAge] = useState("");
  const [scenarioAge, setScenarioAge] = useState("");
  const [changes, setChanges] = useState({});
  const [assumedSkills, setAssumedSkills] = useState({});
  const [result, setResult] = useState(initialResult);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const active = useRef(true);
  const generation = useRef(0);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      generation.current += 1;
    };
  }, []);
  useEffect(() => {
    const invalidate = () => {
      generation.current += 1;
      setResult(null);
      setBusy(false);
      setError(false);
      setAge("");
      setScenarioAge("");
    };
    window.addEventListener('nbai-active-case-updated', invalidate);
    window.addEventListener('nbai-bootstrap-refresh', invalidate);
    window.addEventListener('userUpdated', invalidate);
    window.addEventListener('nbai-workspace-data-updated', invalidate);
    return () => {
      window.removeEventListener('nbai-active-case-updated', invalidate);
      window.removeEventListener('nbai-bootstrap-refresh', invalidate);
      window.removeEventListener('userUpdated', invalidate);
      window.removeEventListener('nbai-workspace-data-updated', invalidate);
    };
  }, []);
  const labels = {
    age: tr("Age", "Âge"),
    education: tr("Education and credential evidence", "Études et preuves du diplôme"),
    accompanying_spouse: tr("Accompanying spouse status", "Statut du conjoint accompagnant"),
    canadian_work_years: tr("Qualifying Canadian work history", "Expérience canadienne admissible à vérifier"),
    foreign_work_years: tr("Foreign work history", "Expérience à l’étranger"),
    provincial_nomination: tr("Verified provincial nomination", "Désignation provinciale à vérifier"),
    canadian_education: tr("Canadian education", "Études canadiennes"),
    sibling_in_canada: tr("Sibling in Canada", "Frère ou sœur au Canada"),
    current_four_skill_first_language_assessment: tr("Current four-skill first-language result", "Résultat actuel des quatre compétences de la première langue"),
    qualifying_work_and_occupation_classification: tr("Qualifying periods and official NOC classification", "Périodes admissibles et classification CNP officielle"),
    spouse_education: tr("Spouse education", "Études du conjoint"),
    spouse_canadian_work_years: tr("Spouse Canadian work", "Expérience canadienne du conjoint"),
    spouse_language: tr("Spouse language evidence", "Preuves linguistiques du conjoint"),
    has_qualifying_offer: tr("Declare whether you claim a qualifying offer", "Indiquer si vous déclarez une offre admissible"),
    qualifying_offer_requirements: tr("Confirm all qualifying-offer requirements and its NOC", "Confirmer toutes les exigences de l’offre admissible et sa CNP"),
    canadian_work_single_noc_or_periods: tr("Provide the single NOC for all claimed Canadian work, or obtain a work-history review", "Indiquer la seule CNP de tout le travail canadien déclaré, ou faire réviser l’historique"),
    simultaneous_high_wage_requires_review: tr("Overlapping Canadian occupations require review before scoring", "Les professions canadiennes simultanées nécessitent une révision avant le calcul")
  };
  function edited(setter, value) {
    generation.current += 1;
    setter(value);
    setResult(null);
    onResult?.(null);
    setBusy(false);
    setError(false);
  }
  const assumptionValues = {
    secondary: tr('Secondary', 'Secondaire'),
    one_year: tr('One-year credential', 'Diplôme d’un an'),
    two_year: tr('Two-year credential', 'Diplôme de deux ans'),
    bachelor: tr('Bachelor / three-year credential', 'Baccalauréat / diplôme de trois ans'),
    two_or_more: tr('Two or more credentials', 'Deux diplômes ou plus'),
    master: tr('Master / professional credential', 'Maîtrise / diplôme professionnel'),
    doctorate: tr('Doctorate', 'Doctorat'),
    none: tr('No spouse', 'Sans conjoint'),
    non_accompanying: tr('Not accompanying', 'Non accompagnant'),
    citizen_or_pr: tr('Canadian citizen or PR', 'Citoyen canadien ou résident permanent'),
    accompanying: tr('Accompanying', 'Accompagnant')
  };
  const factorLabels = {
    age: labels.age,
    education: labels.education,
    first_language: tr('First language', 'Première langue'),
    second_language: tr('Second language', 'Deuxième langue'),
    labour_market_integration: tr('Labour market integration', 'Intégration au marché du travail'),
    spouse_education: labels.spouse_education,
    spouse_language: labels.spouse_language,
    spouse_work: labels.spouse_canadian_work_years,
    education_transferability: tr('Education transferability', 'Transférabilité des études'),
    foreign_work_transferability: tr('Foreign work transferability', 'Transférabilité du travail étranger'),
    certificate_transferability: tr('Certificate of qualification', 'Certificat de compétence'),
    transferability_cap_adjustment: tr('Transferability cap adjustment', 'Ajustement du plafond de transférabilité'),
    nomination: labels.provincial_nomination,
    canadian_education: labels.canadian_education,
    french: tr('French-language additional points', 'Points supplémentaires pour le français'),
    sibling: labels.sibling_in_canada,
    additional_cap_adjustment: tr('Additional-points cap adjustment', 'Ajustement du plafond des points supplémentaires')
  };
  async function check() {
    const owner = getCurrentUserLocal()?.id;
    const token = getToken();
    const version = ++generation.current;
    const current = () => active.current && generation.current === version && getCurrentUserLocal()?.id === owner && getToken() === token;
    setBusy(true);
    setError(false);
    setResult(null);
    onResult?.(null);
    try {
      const context = (await getApplicationContext(caseId)).data;
      const saved = (await getCrsPreparation(context.case_id)).data;
      if (saved.case_id !== context.case_id) throw new Error("Case context changed");
      const facts = {
        ...saved.facts
      };
      if (age !== "") facts.age = Number(age);
      const requested = {
        ...changes,
        ...(scenarioAge !== '' ? {
          age: scenarioAge
        } : {})
      };
      const hypothetical = scenarioFacts(facts, requested);
      const languageAssumption = Object.values(assumedSkills).some(value => value !== '');
      const response = await reviewCrsInputs({
        baseline: {
          ranking_facts: facts
        },
        scenario: languageAssumption || Object.values(requested).some(value => value !== '') ? {
          ranking_facts: hypothetical
        } : null,
        ...(languageAssumption ? {
          assumed_first_language: Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map(skill => [skill, assumedSkills[skill] == null || assumedSkills[skill] === '' ? null : Number(assumedSkills[skill])]))
        } : {})
      });
      const latest = (await getApplicationContext(caseId)).data;
      if (latest.case_id !== context.case_id) throw new Error("Case context changed");
      const latestSaved = (await getCrsPreparation(context.case_id)).data;
      if (latestSaved.revision !== saved.revision) throw new Error('Declaration revision changed');
      if (current()) {
        const snapshot = {
          ...response.data,
          displayAssumptions: Object.fromEntries(Object.entries(requested).filter(([, value]) => value !== '')),
          declarationRevision: saved.revision,
          baselineAgeOverride: age
        };
        setResult(snapshot);
        onResult?.(snapshot);
      }
    } catch (failure) {
      if (current()) {
        setError(failure.message === 'Declaration revision changed' ? 'stale' : true);
        setResult(null);
      }
    } finally {
      if (current()) setBusy(false);
    }
  }
  return <section className="nb-card border border-slate-200 bg-white space-y-3 p-4" aria-label={tr("CRS input readiness", "Préparation des données SCG")}>
    <h2 className="text-xl font-semibold">{tr("CRS calculation and evidence", "Calcul SCG et preuves")}</h2>
    {connected ? <p>{tr('Uses your CRS declarations and selected language evidence, independently of AI. This is not an IRCC score or eligibility decision; incomplete evidence withholds the total.', 'Utilise vos déclarations SCG et les preuves linguistiques sélectionnées, indépendamment de l’IA. Ce résultat n’est ni un score d’IRCC ni une décision d’admissibilité ; les preuves incomplètes empêchent le total.')}</p> : <p>{tr("A deterministic estimate uses official rules and complete qualifying declarations, independently of AI. Missing or unsupported evidence withholds the total. This is not an IRCC score, program eligibility decision or invitation prediction. No profile or assessment is changed.", "Une estimation déterministe utilise les règles officielles et les déclarations admissibles complètes, indépendamment de l’IA. Les preuves manquantes ou non prises en charge empêchent le calcul du total. Ce résultat n’est ni un score d’IRCC, ni une décision d’admissibilité, ni une prédiction d’invitation. Aucun profil ni examen n’est modifié.")}</p>}

    {connected && result && <><CrsResultSummary result={result} labels={labels} /><EvidenceReconciliation profile={profile} facts={result.baseline.input_evidence?.facts} calculated /><details className="assessment-card"><summary>{tr('Inputs used for this calculation', 'Données utilisées pour ce calcul')}</summary><p>{tr('Age and education shown below are the resolved inputs used by the deterministic service. Selected language evidence is supplied by the server; work periods are normalized by the same engine.', 'L’âge et les études ci-dessous sont les données résolues utilisées par le service déterministe. Le serveur fournit les preuves linguistiques sélectionnées ; le même moteur normalise les périodes de travail.')}</p><dl>{['age', 'education'].map(key => <div key={key}><dt>{labels[key]}</dt><dd>{assumptionValues[result.baseline.input_evidence?.facts?.[key]] ?? result.baseline.input_evidence?.facts?.[key] ?? tr('Missing', 'Manquant')} · {result.baseline.input_evidence?.origins?.[key] === 'profile_fallback' ? tr('Profile fallback; qualification not inferred', 'Profil utilisé par défaut ; qualification non déduite') : tr('CRS declaration', 'Déclaration SCG')}</dd></div>)}</dl><details><summary>{tr('Full resolved declarations and work normalization', 'Déclarations résolues complètes et normalisation du travail')}</summary><p>{tr('Resolved declarations are shown before work-period normalization. The normalization output records any date-based work adjustments used by the engine.', 'Les déclarations résolues précèdent la normalisation des périodes de travail. Le résultat de normalisation indique les ajustements de travail datés utilisés par le moteur.')}</p><pre className="assessment-input-json">{JSON.stringify({
              declarations: result.baseline.input_evidence,
              work_normalization: result.baseline.work_normalization,
              selected_language_evidence: result.baseline.selected_language_evidence
            }, null, 2)}</pre></details><p>{tr('Calculation fingerprint', 'Empreinte du calcul')} : {result.baseline.snapshot_hash}</p></details></>}
    <details className="assessment-card" open={!connected || comparison && !result || undefined}><summary>{comparison ? tr('Change hypothetical assumptions', 'Modifier les hypothèses') : tr('Review inputs and calculation options', 'Vérifier les données et les options de calcul')}</summary>    <p>{tr("Uses your current owned case and selected language tests. November 3 rules replace Canadian work points with the better labour-market integration option; the overall maximum is 1,270. November 17 remuneration changes are included in the qualifying declarations. All hypothetical changes remain detached and unsaved.", "Utilise le dossier actif dont vous êtes propriétaire et les examens sélectionnés. Depuis le 3 novembre, la meilleure option d’intégration au marché du travail remplace les points d’expérience canadienne ; le maximum global est de 1 270. Les changements de rémunération du 17 novembre sont inclus dans les déclarations admissibles. Tous les changements hypothétiques restent distincts et non enregistrés.")}</p>
    <div className="grid gap-3 sm:grid-cols-2"><label>{tr("Baseline age (optional)", "Âge de référence (facultatif)")}<input className="block rounded border p-2" type="number" min="0" max="120" value={age} onChange={e => edited(setAge, e.target.value)} /></label><label>{tr("Scenario age (optional)", "Âge du scénario (facultatif)")}<input className="block rounded border p-2" type="number" min="0" max="120" value={scenarioAge} onChange={e => edited(setScenarioAge, e.target.value)} /></label></div>
    {comparison && <fieldset className="assessment-card"><legend>{tr('Hypothetical changes — not saved', 'Changements hypothétiques — non enregistrés')}</legend><p>{tr('Blank fields keep the baseline declaration. Qualification evidence is never invented. Work-year changes apply only to scalar histories; dated work periods take precedence. Language benchmarks below are explicit assumptions, never actual test results.', 'Les champs vides conservent la déclaration de référence. Aucune preuve de qualification n’est inventée. Les années de travail ne changent que les historiques simples ; les périodes datées priment. Les niveaux linguistiques ci-dessous sont des hypothèses explicites, jamais des résultats d’examen réels.')}</p><div className="assessment-scenario-inputs">
      {['canadian_work_years', 'foreign_work_years'].map(key => <label key={key}>{tr(key === 'canadian_work_years' ? 'Hypothetical Canadian work years' : 'Hypothetical foreign work years', key === 'canadian_work_years' ? 'Années hypothétiques de travail canadien' : 'Années hypothétiques de travail à l’étranger')}<input type="number" min="0" max="60" value={changes[key] || ''} onChange={e => edited(setChanges, {
              ...changes,
              [key]: e.target.value
            })} /></label>)}
      <label>{tr('Hypothetical education', 'Études hypothétiques')}<select value={changes.education || ''} onChange={e => edited(setChanges, {
              ...changes,
              education: e.target.value
            })}><option value="">{tr('Keep baseline', 'Conserver la référence')}</option>{[['secondary', 'Secondary', 'Secondaire'], ['one_year', 'One-year credential', 'Diplôme d’un an'], ['two_year', 'Two-year credential', 'Diplôme de deux ans'], ['bachelor', 'Bachelor / three-year credential', 'Baccalauréat / diplôme de trois ans'], ['two_or_more', 'Two or more credentials', 'Deux diplômes ou plus'], ['master', 'Master / professional credential', 'Maîtrise / diplôme professionnel'], ['doctorate', 'Doctorate', 'Doctorat']].map(([key, en, french]) => <option key={key} value={key}>{tr(en, french)}</option>)}</select></label>
      <label>{tr('Hypothetical spouse status', 'Statut hypothétique du conjoint')}<select value={changes.spouse_status || ''} onChange={e => edited(setChanges, {
              ...changes,
              spouse_status: e.target.value
            })}><option value="">{tr('Keep baseline', 'Conserver la référence')}</option>{[['none', 'No spouse', 'Sans conjoint'], ['non_accompanying', 'Not accompanying', 'Non accompagnant'], ['citizen_or_pr', 'Canadian citizen or PR', 'Citoyen canadien ou résident permanent'], ['accompanying', 'Accompanying — spouse evidence required', 'Accompagnant — preuves du conjoint requises']].map(([key, en, french]) => <option key={key} value={key}>{tr(en, french)}</option>)}</select></label>
      {['listening', 'reading', 'writing', 'speaking'].map((skill, index) => <label key={skill}>{tr('Assumed first-language benchmark: ', 'Niveau hypothétique de première langue : ')}{tr(['Listening', 'Reading', 'Writing', 'Speaking'][index], ['Compréhension orale', 'Compréhension écrite', 'Expression écrite', 'Expression orale'][index])}<input type="number" min="1" max="12" value={assumedSkills[skill] ?? ''} onChange={e => edited(setAssumedSkills, {
              ...assumedSkills,
              [skill]: e.target.value
            })} /></label>)}
    </div><p>{tr('CLB/NCLC assumptions apply only to the explicitly declared first language. All four skills are required. These are not test results; no test record, selection or profile is changed. A valid actual baseline is still required for a numerical difference.', 'Les hypothèses NCLC/CLB s’appliquent uniquement à la première langue explicitement déclarée. Les quatre compétences sont requises. Ce ne sont pas des résultats d’examen ; aucun examen, sélection ou profil n’est modifié. Une référence réelle valide reste nécessaire pour calculer un écart.')}</p></fieldset>}

</details>
    <Button variant="secondary" type="button" className="nb-button-secondary" disabled={busy} onClick={check}>{connected ? comparison ? tr('Compare hypothetical changes', 'Comparer les changements hypothétiques') : tr('Calculate from my evidence', 'Calculer avec mes preuves') : tr('Check missing evidence', 'Vérifier les preuves manquantes')}</Button>
    {error && <p role="alert">{error === "stale" ? tr("Evidence changed during calculation. The stale result was discarded; calculate again.", "Les preuves ont changé pendant le calcul. Le résultat périmé a été écarté ; recalculez.") : tr("Could not check inputs. No data changed.", "Vérification impossible. Aucune donnée modifiée.")}</p>}
    {result?.baselineAgeOverride !== undefined && result.baselineAgeOverride !== '' && <p>{tr('Detached baseline age override', 'Âge de référence remplacé dans cet instantané distinct')} : {result.baselineAgeOverride}</p>}
    {result?.scenario && <div className="assessment-assumptions"><h3>{tr('Assumptions in this calculated snapshot', 'Hypothèses de cet instantané calculé')}</h3><ul>{Object.entries(result.displayAssumptions || {}).map(([key, value]) => <li key={key}>{labels[key] || {
            'spouse_status': tr('Spouse status', 'Statut du conjoint')
          }[key]} : {assumptionValues[value] ?? String(value)}</li>)}</ul>{result.scenario.assumed_first_language && <p>{tr('Assumed first-language benchmarks (listening, reading, writing, speaking)', 'Niveaux hypothétiques de première langue (compréhension orale, compréhension écrite, expression écrite, expression orale)')} : {['listening', 'reading', 'writing', 'speaking'].map(skill => result.scenario.assumed_first_language[skill] ?? '—').join(' / ')}</p>}<p>{tr('All other declarations and qualification requirements are retained. No actual record changed.', 'Les autres déclarations et exigences de qualification sont conservées. Aucun renseignement réel n’a changé.')}</p></div>}
    {connected && result && (comparison ? <table className="assessment-score-table"><caption>{tr('Baseline and hypothetical comparison', 'Comparaison de la référence et de l’hypothèse')}</caption><thead><tr><th scope="col">{tr('Component', 'Composante')}</th><th scope="col">{tr('Baseline', 'Référence')}</th><th scope="col">{tr('Hypothetical', 'Hypothèse')}</th><th scope="col">{tr('Difference', 'Écart')}</th></tr></thead><tbody>{[['core', 'Core human capital', 'Capital humain'], ['spouse', 'Spouse factors', 'Facteurs du conjoint'], ['transferability', 'Skill transferability', 'Transférabilité'], ['additional', 'Additional factors', 'Facteurs supplémentaires'], ['total', 'Total', 'Total']].map(([key, en, french]) => {
          const a = key === 'total' ? result.baseline.score : result.baseline.section_totals?.[key],
            b = key === 'total' ? result.scenario?.score : result.scenario?.section_totals?.[key];
          return <tr key={key}><th scope="row">{tr(en, french)}</th><td>{a ?? tr('Withheld', 'Non calculé')}</td><td>{b ?? '—'}</td><td>{a != null && b != null ? b - a : '—'}</td></tr>;
        })}</tbody></table> : <details className="assessment-card"><summary>{tr('View component totals', 'Voir les totaux des composantes')}</summary><table className="assessment-score-table"><caption>{tr('Baseline and hypothetical comparison', 'Comparaison de la référence et de l’hypothèse')}</caption><thead><tr><th scope="col">{tr('Component', 'Composante')}</th><th scope="col">{tr('Baseline', 'Référence')}</th><th scope="col">{tr('Hypothetical', 'Hypothèse')}</th><th scope="col">{tr('Difference', 'Écart')}</th></tr></thead><tbody>{[['core', 'Core human capital', 'Capital humain'], ['spouse', 'Spouse factors', 'Facteurs du conjoint'], ['transferability', 'Skill transferability', 'Transférabilité'], ['additional', 'Additional factors', 'Facteurs supplémentaires'], ['total', 'Total', 'Total']].map(([key, en, french]) => {
            const a = key === 'total' ? result.baseline.score : result.baseline.section_totals?.[key],
              b = key === 'total' ? result.scenario?.score : result.scenario?.section_totals?.[key];
            return <tr key={key}><th scope="row">{tr(en, french)}</th><td>{a ?? tr('Withheld', 'Non calculé')}</td><td>{b ?? '—'}</td><td>{a != null && b != null ? b - a : '—'}</td></tr>;
          })}</tbody></table></details>)}
    {connected && result?.baseline.score != null && <details className="assessment-card"><summary>{tr('View factor breakdown', 'Voir le détail des facteurs')}</summary><table className="assessment-score-table"><caption>{tr('Server-calculated factors', 'Facteurs calculés par le serveur')}</caption><thead><tr><th scope="col">{tr('Factor', 'Facteur')}</th><th scope="col">{tr('Baseline', 'Référence')}</th><th scope="col">{tr('Hypothetical', 'Hypothèse')}</th><th scope="col">{tr('Difference', 'Écart')}</th></tr></thead><tbody>{result.baseline.breakdown.map(row => {
            const hypothetical = result.scenario?.score != null ? result.scenario.breakdown.find(other => other.factor === row.factor)?.points : null;
            return <tr key={row.factor}><th scope="row">{factorLabels[row.factor] || tr('Additional factor', 'Facteur supplémentaire')}</th><td>{row.points}</td><td>{hypothetical ?? '—'}</td><td>{hypothetical != null ? hypothetical - row.points : '—'}</td></tr>;
          })}</tbody></table><p>{tr('The labour-market factor selects the greater eligible work or offer option; it does not add both. Negative cap adjustments prevent double-counting above section limits.', 'Le facteur du marché du travail retient la meilleure option admissible de travail ou d’offre ; il ne les additionne pas. Les ajustements négatifs appliquent les plafonds des sections.')}</p></details>}
    {result && (connected ? <details className="assessment-card"><summary>{tr('Rule source and calculation limitations', 'Source des règles et limites du calcul')}</summary><div role="status"><p>{result.baseline.score == null ? tr("No score calculated", "Aucun score calculé") : `${tr("Conditional CRS estimate", "Estimation SCG conditionnelle")} : ${result.baseline.score} / ${result.baseline.maximum_points}`} · {result.baseline.ruleset_version} · {result.baseline.calculation_date}</p><ul>{result.baseline.missing_inputs.map(x => <li key={x}>{labels[x] || tr("Additional evidence required", "Preuves supplémentaires requises")}</li>)}</ul>{!connected && result.baseline.score != null && <dl aria-label={tr("CRS section totals", "Totaux des sections SCG")}>{[["core", "Core human capital", "Capital humain"], ["spouse", "Spouse factors", "Facteurs du conjoint"], ["transferability", "Skill transferability", "Transférabilité des compétences"], ["additional", "Additional factors", "Facteurs supplémentaires"]].map(([key, en, french]) => <div key={key}><dt>{tr(en, french)}</dt><dd>{result.baseline.section_totals[key]}</dd></div>)}</dl>}<RuleTrust source={result.baseline.sources[1]} version={result.baseline.ruleset_version} effectiveDate={result.baseline.effective_from} reviewedDate={result.baseline.source_checked_on} status={result.baseline.validation_status} />{result.scenario && <p>{result.score_difference == null ? tr("Scenario is a separate, unsaved snapshot. No numerical difference is available.", "Le scénario est un instantané distinct non enregistré. Aucune différence numérique n’est disponible.") : `${tr("Unsaved scenario estimate", "Estimation du scénario non enregistré")} : ${result.scenario.score} · ${tr("Difference", "Écart")} : ${result.score_difference > 0 ? "+" : ""}${result.score_difference}`}</p>}</div></details> : <div role="status"><p>{result.baseline.score == null ? tr("No score calculated", "Aucun score calculé") : `${tr("Conditional CRS estimate", "Estimation SCG conditionnelle")} : ${result.baseline.score} / ${result.baseline.maximum_points}`} · {result.baseline.ruleset_version} · {result.baseline.calculation_date}</p><ul>{result.baseline.missing_inputs.map(x => <li key={x}>{labels[x] || tr("Additional evidence required", "Preuves supplémentaires requises")}</li>)}</ul>{!connected && result.baseline.score != null && <dl aria-label={tr("CRS section totals", "Totaux des sections SCG")}>{[["core", "Core human capital", "Capital humain"], ["spouse", "Spouse factors", "Facteurs du conjoint"], ["transferability", "Skill transferability", "Transférabilité des compétences"], ["additional", "Additional factors", "Facteurs supplémentaires"]].map(([key, en, french]) => <div key={key}><dt>{tr(en, french)}</dt><dd>{result.baseline.section_totals[key]}</dd></div>)}</dl>}<RuleTrust source={result.baseline.sources[1]} version={result.baseline.ruleset_version} effectiveDate={result.baseline.effective_from} reviewedDate={result.baseline.source_checked_on} status={result.baseline.validation_status} />{result.scenario && <p>{result.score_difference == null ? tr("Scenario is a separate, unsaved snapshot. No numerical difference is available.", "Le scénario est un instantané distinct non enregistré. Aucune différence numérique n’est disponible.") : `${tr("Unsaved scenario estimate", "Estimation du scénario non enregistré")} : ${result.scenario.score} · ${tr("Difference", "Écart")} : ${result.score_difference > 0 ? "+" : ""}${result.score_difference}`}</p>}</div>)}

  </section>;
}
