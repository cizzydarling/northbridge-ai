import Button from "./ui/Button";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getCurrentUserLocal, getToken, getApplicationContext, getCrsPreparation, reviewCrsInputs } from "../api";
import RuleTrust from "./RuleTrust";

export default function CrsReadiness() {
  const { i18n } = useTranslation();
  const fr = i18n.language.startsWith("fr");
  const tr = (en, french) => fr ? french : en;
  const [age, setAge] = useState("");
  const [scenarioAge, setScenarioAge] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const active = useRef(true);
  const generation = useRef(0);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current += 1; }; }, []);
  useEffect(() => {
    const invalidate = () => { generation.current += 1; setResult(null); setBusy(false); setError(false); setAge(""); setScenarioAge(""); };
    window.addEventListener('nbai-active-case-updated', invalidate);
    window.addEventListener('nbai-bootstrap-refresh', invalidate);
    window.addEventListener('userUpdated', invalidate);
    return () => {
      window.removeEventListener('nbai-active-case-updated', invalidate);
      window.removeEventListener('nbai-bootstrap-refresh', invalidate);
      window.removeEventListener('userUpdated', invalidate);
    };
  }, []);
  const labels = {
    age: tr("Age", "Âge"), education: tr("Education and credential evidence", "Études et preuves du diplôme"),
    accompanying_spouse: tr("Accompanying spouse status", "Statut du conjoint accompagnant"),
    canadian_work_years: tr("Qualifying Canadian work history", "Expérience canadienne admissible à vérifier"),
    foreign_work_years: tr("Foreign work history", "Expérience à l’étranger"),
    provincial_nomination: tr("Verified provincial nomination", "Désignation provinciale à vérifier"),
    canadian_education: tr("Canadian education", "Études canadiennes"), sibling_in_canada: tr("Sibling in Canada", "Frère ou sœur au Canada"),
    current_four_skill_first_language_assessment: tr("Current four-skill first-language result", "Résultat actuel des quatre compétences de la première langue"),
    qualifying_work_and_occupation_classification: tr("Qualifying periods and official NOC classification", "Périodes admissibles et classification CNP officielle"),
    spouse_education: tr("Spouse education", "Études du conjoint"), spouse_canadian_work_years: tr("Spouse Canadian work", "Expérience canadienne du conjoint"), spouse_language: tr("Spouse language evidence", "Preuves linguistiques du conjoint"),
    has_qualifying_offer: tr("Declare whether you claim a qualifying offer", "Indiquer si vous déclarez une offre admissible"),
    qualifying_offer_requirements: tr("Confirm all qualifying-offer requirements and its NOC", "Confirmer toutes les exigences de l’offre admissible et sa CNP"),
    canadian_work_single_noc_or_periods: tr("Provide the single NOC for all claimed Canadian work, or obtain a work-history review", "Indiquer la seule CNP de tout le travail canadien déclaré, ou faire réviser l’historique"),
    simultaneous_high_wage_requires_review: tr("Overlapping Canadian occupations require review before scoring", "Les professions canadiennes simultanées nécessitent une révision avant le calcul"),
  };
  async function check() {
    const owner = getCurrentUserLocal()?.id;
    const token = getToken();
    const version = ++generation.current;
    const current = () => active.current && generation.current === version && getCurrentUserLocal()?.id === owner && getToken() === token;
    setBusy(true); setError(false); setResult(null);
    try {
      const context = (await getApplicationContext()).data;
      const saved = (await getCrsPreparation(context.case_id)).data;
      if (saved.case_id !== context.case_id) throw new Error("Case context changed");
      const facts = { ...saved.facts };
      if (age !== "") facts.age = Number(age);
      const response = await reviewCrsInputs({ baseline: { ranking_facts: facts }, scenario: scenarioAge === "" ? null : { ranking_facts: { ...facts, age: Number(scenarioAge) } } });
      const latest = (await getApplicationContext()).data;
      if (latest.case_id !== context.case_id) throw new Error("Case context changed");
      if (current()) setResult(response.data);
    } catch { if (current()) { setError(true); setResult(null); } }
    finally { if (current()) setBusy(false); }
  }
  return <section className="nb-card border border-slate-200 bg-white space-y-3 p-4" aria-label={tr("CRS input readiness", "Préparation des données SCG")}>
    <h2 className="text-xl font-semibold">{tr("CRS calculation and evidence", "Calcul SCG et preuves")}</h2>
    <p>{tr("A deterministic estimate uses official rules and complete qualifying declarations, independently of AI. Missing or unsupported evidence withholds the total. This is not an IRCC score, program eligibility decision or invitation prediction. No profile or assessment is changed.", "Une estimation déterministe utilise les règles officielles et les déclarations admissibles complètes, indépendamment de l’IA. Les preuves manquantes ou non prises en charge empêchent le calcul du total. Ce résultat n’est ni un score d’IRCC, ni une décision d’admissibilité, ni une prédiction d’invitation. Aucun profil ni examen n’est modifié.")}</p>
    <p>{tr("Uses your current owned case and selected language tests. November 3 rules replace Canadian work points with the better labour-market integration option; the overall maximum is 1,270. November 17 remuneration changes are included in the qualifying declarations. Age scenarios remain detached and unsaved.", "Utilise le dossier actif dont vous êtes propriétaire et les examens sélectionnés. Depuis le 3 novembre, la meilleure option d’intégration au marché du travail remplace les points d’expérience canadienne ; le maximum global est de 1 270. Les changements de rémunération du 17 novembre sont inclus dans les déclarations admissibles. Les scénarios d’âge restent distincts et non enregistrés.")}</p>
    <div className="grid gap-3 sm:grid-cols-2"><label>{tr("Baseline age (optional)", "Âge de référence (facultatif)")}<input className="block rounded border p-2" type="number" min="0" max="120" value={age} onChange={e => setAge(e.target.value)} /></label><label>{tr("Scenario age (optional)", "Âge du scénario (facultatif)")}<input className="block rounded border p-2" type="number" min="0" max="120" value={scenarioAge} onChange={e => setScenarioAge(e.target.value)} /></label></div>
    <Button variant="secondary" type="button" className="nb-button-secondary" disabled={busy} onClick={check}>{tr("Check missing evidence", "Vérifier les preuves manquantes")}</Button>
    {error && <p role="alert">{tr("Could not check inputs. No data changed.", "Vérification impossible. Aucune donnée modifiée.")}</p>}
    {result && <div role="status"><p>{result.baseline.score == null ? tr("No score calculated", "Aucun score calculé") : `${tr("Conditional CRS estimate", "Estimation SCG conditionnelle")} : ${result.baseline.score} / ${result.baseline.maximum_points}`} · {result.baseline.ruleset_version} · {result.baseline.calculation_date}</p><ul>{result.baseline.missing_inputs.map(x => <li key={x}>{labels[x] || tr("Additional evidence required", "Preuves supplémentaires requises")}</li>)}</ul>{result.baseline.score != null && <dl aria-label={tr("CRS section totals", "Totaux des sections SCG")}>{[["core","Core human capital","Capital humain"],["spouse","Spouse factors","Facteurs du conjoint"],["transferability","Skill transferability","Transférabilité des compétences"],["additional","Additional factors","Facteurs supplémentaires"]].map(([key,en,french])=><div key={key}><dt>{tr(en,french)}</dt><dd>{result.baseline.section_totals[key]}</dd></div>)}</dl>}<RuleTrust source={result.baseline.sources[1]} version={result.baseline.ruleset_version} effectiveDate={result.baseline.effective_from} status={result.baseline.validation_status} />{result.scenario && <p>{result.score_difference == null ? tr("Scenario is a separate, unsaved snapshot. No numerical difference is available.", "Le scénario est un instantané distinct non enregistré. Aucune différence numérique n’est disponible.") : `${tr("Unsaved scenario estimate", "Estimation du scénario non enregistré")} : ${result.scenario.score} · ${tr("Difference", "Écart")} : ${result.score_difference > 0 ? "+" : ""}${result.score_difference}`}</p>}</div>}
  </section>;
}
