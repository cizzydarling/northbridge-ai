import { useTranslation } from "react-i18next";

export const OFFICIAL_CRS_URL = "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html";

export default function OfficialCrsHandoff() {
  const { i18n } = useTranslation();
  const fr = i18n.language.startsWith("fr");
  return <section className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-slate-900">
    <h2 className="font-semibold">{fr ? "Vérifiez votre score CRS avec l’outil officiel" : "Check your official CRS score"}</h2>
    <p className="my-3">{fr ? "NorthBridgeAI fournit des estimations conditionnelles du SCG calculées de façon déterministe dans Évaluer mes options. Elles dépendent des preuves déclarées; les scores sont retenus si les renseignements sont incomplets ou les historiques ambigus. Il ne s’agit ni de résultats officiels d’IRCC ni de décisions d’admissibilité. L’assistant IA ne calcule ni ne reproduit les scores. Vérifiez avec le calculateur officiel du gouvernement du Canada." : "NorthBridgeAI provides deterministic conditional CRS estimates in Assess My Options. Estimates depend on declared evidence; scores are withheld for incomplete information or ambiguous histories. They are not official IRCC results or eligibility decisions. The AI Assistant does not calculate or reproduce scores. Verify with the official Government of Canada calculator."}</p>
    <a href={OFFICIAL_CRS_URL} target="_blank" rel="noopener noreferrer" className="underline">{fr ? "Ouvrir le calculateur du gouvernement du Canada" : "Open the Government of Canada calculator"}</a>
  </section>;
}
