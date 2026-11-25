import {getHouseholdMembers} from '../api';
import PreparationScope from '../components/PreparationScope';
import PreparationNavigation from '../components/PreparationNavigation';
import PreparationNotice from "../components/PreparationNotice";
import { Alert } from "../components/ui/Feedback";
import { documentError } from "../utils/documentErrors";
import useBillingAccess from "../hooks/useBillingAccess";
import PreparationDocumentLibrary from "../components/PreparationDocumentLibrary";
import FamilyDocuments from "../components/FamilyDocuments";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import LockBadge from "../components/ui/LockBadge";
import UpgradePrompt from "../components/UpgradePrompt";
import {
  getBillingAccess,
  getApplicationContext,
  getCurrentUserLocal,
  getMyStrategyLite,
  getMyStrategy,
  getSelfDocuments,
  createSelfDocument,
  uploadSelfDocumentFile,
  downloadSelfDocumentFile,
  removeSelfDocumentFile,
  sendAIMessage,
} from "../api";
const COMPLETION_STORAGE_KEY = "nbai_document_completion_engine_v1";
const DOCUMENT_LIBRARY = [
  {
    id: "passport_identity",
    category: "identity",
    title: {
      en: "Passport / Identity Documents",
      fr: "Passeport / Pièces d’identité",
    },
    description: {
      en: "Core identity documents used across most immigration applications.",
      fr: "Documents d’identité de base utilisés dans la plupart des demandes d’immigration.",
    },
  },
  {
    id: "education_records",
    category: "education",
    title: {
      en: "Education Records",
      fr: "Preuves d’études",
    },
    description: {
      en: "Diplomas, transcripts, and supporting study documents.",
      fr: "Diplômes, relevés de notes et documents d’études pertinents.",
    },
  },
  {
    id: "language_results",
    category: "language",
    title: {
      en: "Language Test Results",
      fr: "Résultats de tests linguistiques",
    },
    description: {
      en: "IELTS, CELPIP, TEF, TCF, and related proof.",
      fr: "IELTS, CELPIP, TEF, TCF et preuves connexes.",
    },
  },
  {
    id: "work_experience_records",
    category: "employment",
    title: {
      en: "Work Experience Proof",
      fr: "Preuves d’expérience professionnelle",
    },
    description: {
      en: "Reference letters, pay records, and job evidence aligned to your NOC.",
      fr: "Lettres de référence, fiches de paie et preuves d’emploi alignées à votre CNP.",
    },
  },
  {
    id: "proof_of_funds",
    category: "financial",
    title: {
      en: "Proof of Funds",
      fr: "Preuve de fonds",
    },
    description: {
      en: "Bank statements, financial letters, and supporting explanations.",
      fr: "Relevés bancaires, lettres financières et explications de soutien.",
    },
  },
  {
    id: "relationship_evidence",
    category: "family",
    title: {
      en: "Relationship Evidence",
      fr: "Preuves de relation",
    },
    description: {
      en: "Useful for family-based and sponsorship-related applications.",
      fr: "Utile pour les demandes familiales et les parrainages.",
    },
  },
  {
    id: "spouse_passport",
    category: "family",
    title: {
      en: "Spouse Passport / Identity Document",
      fr: "Passeport / pièce d’identité de l’époux(se)",
    },
    description: {
      en: "Identity document for the spouse or partner included in the application.",
      fr: "Pièce d’identité de l’époux(se) ou partenaire inclus(e) dans la demande.",
    },
  },
  {
    id: "spouse_police_certificate",
    category: "family",
    title: {
      en: "Spouse Police Certificate",
      fr: "Certificat de police de l’époux(se)",
    },
    description: {
      en: "Police certificate for the spouse or partner when required by the application type.",
      fr: "Certificat de police de l’époux(se) ou partenaire lorsque requis par le type de demande.",
    },
  },
  {
    id: "relationship_proof",
    category: "family",
    title: {
      en: "Marriage / Relationship Evidence",
      fr: "Preuve de mariage ou de relation",
    },
    description: {
      en: "Marriage certificate, common-law evidence, photos, joint accounts, or other relationship proof.",
      fr: "Certificat de mariage, preuves d’union de fait, photos, comptes conjoints ou autres preuves de relation.",
    },
  },
  {
    id: "child_passport",
    category: "family",
    title: {
      en: "Child Passport / Identity Document",
      fr: "Passeport / pièce d’identité de l’enfant",
    },
    description: {
      en: "Identity document for each dependent child included in the application.",
      fr: "Pièce d’identité de chaque enfant à charge inclus dans la demande.",
    },
  },
  {
    id: "child_birth_certificate",
    category: "family",
    title: {
      en: "Child Birth Certificate",
      fr: "Acte de naissance de l’enfant",
    },
    description: {
      en: "Birth certificate proving the relationship between the child and parent or guardian.",
      fr: "Acte de naissance prouvant le lien entre l’enfant et le parent ou tuteur.",
    },
  },
  {
    id: "travel_history",
    category: "travel",
    title: {
      en: "Travel History Support",
      fr: "Justificatifs d’historique de voyage",
    },
    description: {
      en: "Travel explanations, prior visas, entry stamps, and related support.",
      fr: "Explications de voyage, visas antérieurs, tampons d’entrée et pièces connexes.",
    },
  },
];
function buildProPricingPath(source = "documents", intent = "execute") {
  return `/pricing?plan=pro&source=${source}&intent=${intent}`;
}
function buildPremiumPricingPath(source = "documents", intent = "export") {
  return `/pricing?plan=premium&source=${source}&intent=${intent}`;
}
function readCompletionEngine(caseId) {
  try {
    return JSON.parse(localStorage.getItem(`${COMPLETION_STORAGE_KEY}:${getCurrentUserLocal()?.id}:${caseId}`) || "{}");
  } catch {
    return {};
  }
}
function writeCompletionEngine(value, caseId) {
  localStorage.setItem(`${COMPLETION_STORAGE_KEY}:${getCurrentUserLocal()?.id}:${caseId}`, JSON.stringify(value || {}));
  window.dispatchEvent(new Event("nbai-document-engine-updated"));
}
function getDocumentState(engine, id) {
  return (
    engine?.[id] || {
      drafted: false,
      reviewed: false,
      completed: false,
    }
  );
}
function getCategoryOrder() {
  return [
    "identity",
    "education",
    "language",
    "employment",
    "financial",
    "family",
    "travel",
  ];
}
function getCategoryLabel(category, language) {
  const labels = {
    identity: { en: "Identity", fr: "Identité" },
    education: { en: "Education", fr: "Études" },
    language: { en: "Language", fr: "Langues" },
    employment: { en: "Employment", fr: "Emploi" },
    financial: { en: "Financial", fr: "Financier" },
    family: { en: "Family", fr: "Famille" },
    travel: { en: "Travel", fr: "Voyage" },
  };

  return labels?.[category]?.[language] || category;
}
function PageHeader({ brand, title, subtitle }) {
  return (
    <div className="mb-6 overflow-hidden rounded-lg border border-slate-900/10 commercial-dark bg-[#172033] px-5 py-6 text-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] sm:px-6">
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200">
          {brand}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-7 text-white/72 md:text-base">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
function StatPill({ active, children }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-500"
      }`}
    >
      {children}
    </span>
  );
}
function CategoryNavButton({ active, label, count, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`grid w-full grid-cols-[1fr_auto] items-start gap-3 rounded-lg border px-4 py-3.5 text-left text-sm transition ${
        active
          ? "border-amber-300 bg-amber-300/12 font-semibold text-white shadow-sm"
          : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
      }`}
    >
      <span className="min-w-0 whitespace-normal break-words leading-5">{label}</span>
      <span
        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
          active ? "bg-amber-300 text-slate-950" : "bg-white/10 text-slate-300"
        }`}
      >
        {count}
      </span>
    </button>
  );
}
function SummaryStatCard({ label, value }) {
  return (
    <Card padding="lg">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
        {value}
      </p>
    </Card>
  );
}
function ProgressBadge({ value, text }) {
  const percentage = Math.max(0, Math.min(100, Number(value || 0)));

  return (
    <Card padding="lg" className="border-blue-200 bg-gradient-to-br from-blue-50 via-white to-white">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
        {text.progressTitle}
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        {percentage}%
      </h2>
      <div className="mt-4 h-2 w-full rounded-full bg-slate-200">
        <div
          className="h-2 rounded-full bg-blue-600 transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        {text.progressBody}
      </p>
    </Card>
  );
}
function FirstRunHero({
  isPro,
  isPremium,
  text,
  onPrimary,
  onSecondary,
}) {
  const unlocked = isPro || isPremium;

  return (
    <Card
      padding="lg"
      className={`overflow-hidden ${
        unlocked
          ? "border-green-200 bg-gradient-to-br from-green-50 via-white to-white"
          : "border-blue-200 bg-gradient-to-br from-blue-50 via-white to-white"
      }`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div
            className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white ${
              unlocked ? "bg-green-600" : "bg-blue-600"
            }`}
          >
            {unlocked ? text.unlockedTitle : text.guidedTitle}
          </div>

          <h2 className="mt-4 text-[28px] font-semibold tracking-tight text-slate-900 md:text-[34px]">
            {unlocked ? text.unlockedHeadline : text.guidedHeadline}
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-700">
            {unlocked ? text.unlockedBody : text.guidedBody}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <StatPill active={unlocked}>
              <LockBadge
                locked={!unlocked}
                label={unlocked ? text.unlockedBadge : text.lockedBadge}
                className="h-5 w-5"
              />
            </StatPill>
            {isPremium ? <StatPill active>{text.premiumBadge}</StatPill> : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button onClick={onPrimary}>{text.primaryAction}</Button>
          <Button variant="secondary" onClick={onSecondary}>
            {text.secondaryAction}
          </Button>
        </div>
      </div>
    </Card>
  );
}
function NextStepCard({ text, firstIncompleteDoc, onStart, onForms, onReview }) {
  return (
    <Card padding="lg" className="border-slate-200 bg-white">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        {text.nextStepTitle}
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        {text.nextStepHeadline}
      </h2>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        {firstIncompleteDoc
          ? `${text.nextStepBody} ${firstIncompleteDoc.title[text.language]}.`
          : text.nextStepNoDoc}
      </p>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <Button onClick={onStart}>{text.primaryAction}</Button>
        <Button variant="secondary" onClick={onForms}>
          {text.formsAction}
        </Button>
        <Button variant="secondary" onClick={onReview}>
          {text.reviewAction}
        </Button>
      </div>
    </Card>
  );
}
function DashboardSectionTitle({ children }) {
  return (
    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
      {children}
    </h2>
  );
}
function DocumentCard({
  doc,
  state,
  text,
  isCriticalFamilyRequirement = false,
  isHighlighted = false,
  onMarkReviewed,
  onMarkCompleted,
  onReset,
  uploadRecord,
  uploading,
  onUpload,
  onDownload,
  onRemoveUpload,
  language,
}) {
  const progressCount = [
    state.drafted,
    state.reviewed,
    state.completed,
  ].filter(Boolean).length;

  return (
    <Card
      padding="lg"
      className={`h-full border-slate-200 bg-gradient-to-br from-white via-slate-50 to-amber-50/35 shadow-[0_18px_55px_rgba(15,23,42,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_70px_rgba(15,23,42,0.12)] ${
        isHighlighted
          ? "border-blue-300 bg-blue-50/80 ring-2 ring-blue-200 shadow-lg"
          : isCriticalFamilyRequirement && !state.completed
          ? "border-red-300 bg-red-50/70 ring-2 ring-red-200 shadow-md"
          : ""
      }`}
    >
      <div className="grid h-full gap-6 md:grid-cols-[minmax(0,1fr)_240px] md:items-start">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {doc.title[language]}
              </h3>

              {isCriticalFamilyRequirement && !state.completed ? (
                <span className="mt-2 inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                  {language === "fr" ? "Critique" : "Critical"}
                </span>
              ) : null}
              {isHighlighted ? (
                <span className="ml-2 mt-2 inline-flex rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                  {language === "fr" ? "Cible IA" : "AI target"}
                </span>
              ) : null}
            </div>

            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              {progressCount}/3
            </span>
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {doc.description[language]}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <StatPill active={state.drafted}>{text.markDraft}</StatPill>
            <StatPill active={state.reviewed}>{text.markReviewed}</StatPill>
            <StatPill active={state.completed}>{text.markCompleted}</StatPill>
          </div>

        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white/80 p-3 shadow-inner shadow-slate-200/60">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              {text.uploadEvidence}
            </p>

            {uploadRecord?.file_name ? (
              <div className="mt-2 space-y-2">
                <p className="break-words text-xs font-medium text-slate-700">
                  {uploadRecord.file_name}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={onDownload}>
                    {text.download}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={onRemoveUpload}>
                    {text.removeUpload}
                  </Button>
                </div>
              </div>
            ) : (
              <label className="mt-2 inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50">
                {uploading ? text.uploading : text.uploadFile}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.doc,.docx,application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  disabled={uploading}
                  onChange={(event) => onUpload(event.target.files?.[0])}
                />
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="subtle"
              onClick={onMarkReviewed}
              disabled={!uploadRecord?.file_name}
            >
              {text.markReviewed}
            </Button>

            <Button
              variant="premium"
              onClick={onMarkCompleted}
              disabled={!uploadRecord?.file_name}
            >
              {text.markCompleted}
            </Button>
          </div>

          <Button variant="ghost" onClick={onReset} className="w-full justify-center">
            {text.reset}
          </Button>
        </div>
      </div>
    </Card>
  );
}
function formatDocumentBannerValue(value) {
  if (value === null || typeof value === "undefined" || value === "") return "--";
  return value;
}
function getStrategyPathwayName(strategy, pathway) {
  return (
    pathway ||
    strategy?.best_pathway?.name ||
    strategy?.best_pathway?.pathway ||
    strategy?.top_recommendation?.name ||
    strategy?.top_recommendation?.pathway ||
    strategy?.recommended_programs?.[0] ||
    strategy?.pathways?.[0] ||
    null
  );
}
function getStrategyNocLabel(strategy) {
  const noc =
    strategy?.noc_profile ||
    strategy?.noc_summary ||
    strategy?.noc_advantage ||
    {};

  const code =
    noc.resolved_noc_code ||
    noc.noc_code ||
    noc.suggested_noc_code ||
    noc.entered_noc_code;
  const title =
    noc.resolved_title ||
    noc.noc_title ||
    noc.suggested_title ||
    strategy?.profile_snapshot?.resolved_noc_title ||
    strategy?.profile_snapshot?.occupation;

  if (code && title) return `${code} - ${title}`;
  return code || title || null;
}
function PathwayBanner({ pathway, strategy, activeCaseId, language }) {
  const pathwayName = getStrategyPathwayName(strategy, pathway);
  const nocLabel = getStrategyNocLabel(strategy);
  const bannerItems = [
    [language === "fr" ? "CNP" : "NOC", nocLabel],
    [language === "fr" ? "Parcours" : "Pathway", pathwayName],
  ].filter(([, value]) => value !== null && typeof value !== "undefined" && value !== "");

  if (!bannerItems.length) return null;

  const text =
    language === "fr"
      ? {
          eyebrow: activeCaseId ? "Dossier actif" : "Espace documents",
          title: "Votre dossier documentaire est aligné à votre stratégie",
          body:
            "Utilisez ces signaux pour prioriser les documents qui renforcent le parcours, le CNP et la préparation du dossier.",
        }
      : {
          eyebrow: activeCaseId ? "Active application" : "Document workspace",
          title: "Your document file is aligned to your strategy",
          body:
            "Use these signals to prioritize documents that support the pathway, NOC, and case readiness.",
        };

  return (
    <Card
      padding="lg"
      className="mb-6 overflow-hidden border-slate-800 commercial-dark bg-[#172033] text-white shadow-[0_24px_80px_rgba(15,23,42,0.24)]"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
            {text.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {text.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/72">{text.body}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[520px]">
          {bannerItems.map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-white/10 bg-white/[0.07] px-4 py-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/50">
                {label}
              </p>
              <p className="mt-2 break-words text-sm font-semibold leading-5 text-white">
                {formatDocumentBannerValue(value)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
function DocumentsAIDrawer({
  open,
  onClose,
  language,
  stats,
  overallProgress,
  firstIncompleteDoc,
  isPro,
  onNavigate,
  onSelectDocument,
}) {
  const text =
    language === "fr"
      ? {
          title: "Assistant IA Documents",
          subtitle:
            "Obtenez une recommandation claire sur le prochain document à préparer, réviser ou finaliser.",
          close: "Fermer",
          next: "Prochaine priorité",
          why: "Pourquoi c’est important",
          actions: "Actions recommandées",
          noDoc:
            "Tous vos documents semblent complétés. Passez à la révision finale ou à l’export.",
          locked:
            "La génération et la révision IA complètes nécessitent le forfait Pro.",
          generate: "Téléverser ce document",
          review: "Réviser ce document",
          pricing: "Voir les tarifs",
        }
      : {
          title: "Documents AI Assistant",
          subtitle:
            "Get a clear recommendation on the next document to prepare, review, or finalize.",
          close: "Close",
          next: "Next priority",
          why: "Why this matters",
          actions: "Recommended actions",
          noDoc:
            "Your documents look completed. Move to final review or export.",
          locked:
            "Full AI generation and review require the Pro plan.",
          generate: "Upload this document",
          review: "Review this document",
          pricing: "View pricing",
        };

  const docTitle = firstIncompleteDoc?.title?.[language];

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/35 transition-opacity duration-300 ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-xl transform flex-col border-l border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
                NorthBridgeAI
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                {text.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {text.subtitle}
              </p>
            </div>

            <Button variant="ghost" size="sm" onClick={onClose}>
              {text.close}
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {language === "fr" ? "État actuel" : "Current state"}
            </p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              {overallProgress < 30
                ? language === "fr"
                  ? "Vous commencez votre dossier."
                  : "You are just getting started."
                : overallProgress < 70
                ? language === "fr"
                  ? "Votre dossier prend forme."
                  : "Your case is taking shape."
                : language === "fr"
                ? "Vous êtes proche de finaliser."
                : "You are close to finalizing your case."}
            </div>
          </div>
          <div className="space-y-3 mt-6">
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {language === "fr" ? "Blocage principal" : "Main blocker"}
            </p>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {firstIncompleteDoc
                ? language === "fr"
                  ? `Vous devez compléter: ${firstIncompleteDoc.title[language]}`
                  : `You need to complete: ${firstIncompleteDoc.title[language]}`
                : language === "fr"
                ? "Aucun blocage détecté."
                : "No blockers detected."}
            </div>
          </div>
          <div className="space-y-3 mt-6">
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {language === "fr" ? "Prochaine action" : "Next best action"}
            </p>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-sm text-slate-800">
                {firstIncompleteDoc
                  ? language === "fr"
                    ? `Commencez avec ${firstIncompleteDoc.title[language]}`
                    : `Start with ${firstIncompleteDoc.title[language]}`
                  : language === "fr"
                  ? "Passez à la révision finale de vos documents."
                  : "Move to final review of your documents."}
              </p>

              <div className="mt-4">
                <Button
                  onClick={() =>
                    firstIncompleteDoc
                      ? onSelectDocument(firstIncompleteDoc.id)
                      : onNavigate("/documents/review")
                  }
                  className="w-full justify-center"
                >
                  {language === "fr" ? "Continuer" : "Continue"}
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <MiniDrawerStat label="Drafted" value={stats.drafted} />
            <MiniDrawerStat label="Reviewed" value={stats.reviewed} />
            <MiniDrawerStat label="Done" value={stats.completed} />
          </div>

          <div className="mt-5 rounded-[24px] border border-blue-200 bg-blue-50 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
              {text.next}
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              {docTitle || text.noDoc}
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {docTitle
                ? language === "fr"
                  ? `Ce document est la prochaine pièce à avancer selon votre progression actuelle (${overallProgress}%).`
                  : `This document is the next item to move forward based on your current progress (${overallProgress}%).`
                : text.noDoc}
            </p>
          </div>

          <div className="mt-5 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {text.why}
            </p>
            <div className="mt-3 space-y-2">
              {(language === "fr"
                ? [
                    "Un dossier clair réduit les incohérences.",
                    "Les documents préparés tôt accélèrent l’exécution.",
                    "La révision IA aide à repérer les lacunes avant la soumission.",
                  ]
                : [
                    "A clear file reduces inconsistencies.",
                    "Preparing documents early speeds up execution.",
                    "AI review helps identify gaps before submission.",
                  ]
              ).map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          {!isPro ? (
            <div className="mt-5 rounded-[24px] border border-amber-200 bg-amber-50 p-5">
              <p className="text-sm leading-7 text-amber-900">{text.locked}</p>
              <div className="mt-4">
                <Button
                  variant="premium"
                  onClick={() => onNavigate(buildProPricingPath("documents", "execute"))}
                >
                  {text.pricing}
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 px-6 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="premium"
              onClick={() =>
                firstIncompleteDoc
                  ? onSelectDocument(firstIncompleteDoc.id)
                  : onNavigate("/documents/generator")
              }
            >
              {text.generate}
            </Button>
            <Button
              variant="secondary"
              onClick={() => onNavigate("/documents/review")}
            >
              {text.review}
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
function MiniDrawerStat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
      <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
function getSmartMomentum({
  stats,
  overallProgress,
  firstIncompleteDoc,
  language,
}) {
  const completed = Number(stats?.completed || 0);
  const total = Number(stats?.total || 0);
  const docTitle = firstIncompleteDoc?.title?.[language];

  if (completed >= total && total > 0) {
    return {
      title: language === "fr" ? "Éléments organisés — à vérifier" : "Items organized — verify applicability",
      body:
        language === "fr"
          ? "Vos documents principaux sont complétés. Passez à la révision finale."
          : "Your main documents are completed. Move to final review.",
      tone: "success",
    };
  }

  if (overallProgress < 30) {
    return {
      title: language === "fr" ? "Démarrage du dossier" : "Case getting started",
      body: docTitle
        ? language === "fr"
          ? `Commencez avec ${docTitle}.`
          : `Start with ${docTitle}.`
        : language === "fr"
        ? "Commencez par les documents de base."
        : "Start with the core documents.",
      tone: "default",
    };
  }

  return {
    title: language === "fr" ? "Progression active" : "Active momentum",
    body: docTitle
      ? language === "fr"
        ? `Continuez avec ${docTitle}.`
        : `Continue with ${docTitle}.`
      : language === "fr"
      ? "Continuez à compléter les documents restants."
      : "Keep completing the remaining documents.",
    tone: "info",
  };
}
function detectCriticalDocumentGaps() {
  // Applicability is not verified: do not infer document requirements from strategy.
  return [];
}
function buildSubmissionReadiness({
  stats,
  familyRequirements,
  engine,
  strategy,
  formsPreview,
  language,
}) {
  const missingCriticalDocs = familyRequirements.filter((item) => {
    const state = getDocumentState(engine, item.id);
    return !state.completed;
  });
  const missingFormFields = Array.isArray(formsPreview?.missing_fields)
  ? formsPreview.missing_fields
  : [];

  const totalDocs = Number(stats?.total || 0);
  const completedDocs = Number(stats?.completed || 0);
  const reviewedDocs = Number(stats?.reviewed || 0);

  const completionScore =
    totalDocs > 0 ? Math.round((completedDocs / totalDocs) * 60) : 0;

  const reviewScore =
    totalDocs > 0 ? Math.round((reviewedDocs / totalDocs) * 25) : 0;

  const criticalPenalty = missingCriticalDocs.length * 15;
  const formsPenalty = missingFormFields.length * 5;

  const strategyScore = strategy ? 15 : 0;

  const rawScore =
  completionScore +
  reviewScore +
  strategyScore -
  criticalPenalty -
  formsPenalty;

  const score = Math.max(0, Math.min(100, rawScore));

  const blockers = missingCriticalDocs.map((item) => ({
    id: item.id,
    label: item.label,
    reason:
      language === "fr"
        ? "Élément à vérifier; applicabilité non vérifiée."
        : "Planning item to review; applicability unverified.",
  }));

  if (missingFormFields.length > 0) {
    blockers.push({
      id: "forms_missing",
      label:
        language === "fr"
          ? "Champs de formulaires manquants"
          : "Missing form fields",
      reason:
        language === "fr"
          ? "Certains champs de collecte restent à vérifier."
          : "Some draft intake fields remain to review.",
    });
  }

  if (completedDocs < totalDocs) {
    blockers.push({
      id: "incomplete_documents",
      label:
        language === "fr"
          ? "Documents non complétés"
          : "Incomplete documents",
      reason:
        language === "fr"
          ? "Certains éléments restent à recueillir; leur applicabilité est à vérifier."
          : "Some organizer items have not been marked as collected. Applicability has not been verified.",
    });
  }

  const status =
    score >= 85 && blockers.length === 0
      ? "ready"
      : score >= 60
      ? "almost"
      : "not_ready";

  return {
    score,
    status,
    blockers,
    missingCriticalDocs,
    nextAction:
      blockers[0]?.label ||
      (language === "fr"
        ? "Réviser le dossier final"
        : "Review final package"),
  };
}
function parseFixPlan(raw) {
  if (!raw) return {};

  const targetMatch = raw.match(/target:\s*(document|form|review)/i);
  const idMatch = raw.match(/target_id:\s*([\w-]+)/i);

  return {
    target: targetMatch?.[1]?.toLowerCase() || null,
    targetId: idMatch?.[1] || null,
  };
}
function SelfDocumentsPageContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    i18n
  } = useTranslation();
  const language = i18n.language === "fr" ? "fr" : "en";
  const [strategy, setStrategy] = useState(null);
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [participantNames,setParticipantNames]=useState({});
  useEffect(() => {
    Promise.allSettled([getApplicationContext(new URLSearchParams(location.search).get("case_id") || undefined),getHouseholdMembers()]).then(([context,members]) => {if(context.status!=="fulfilled")throw context.reason;setActiveCaseId(context.value.data.case_id);setParticipantNames(members.status==="fulfilled"?Object.fromEntries(members.value.data.map(m=>[m.id,[m.first_name,m.last_name].filter(Boolean).join(" ")])):{});}).catch(error => {
      setListError(error);
      setRecordsLoading(false);
      setUploadMessage(language === "fr" ? "Contexte indisponible" : "Application context unavailable");
    });
  }, [language, location.search]);
  const [fixingCase, setFixingCase] = useState(false);
  const [fixCaseResult, setFixCaseResult] = useState("");
  const [fixCaseAction, setFixCaseAction] = useState(null);
  const [suggestedAction, setSuggestedAction] = useState(null);
  const [highlightedDocId, setHighlightedDocId] = useState(null);
  const pathway = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get("pathway");
  }, [location.search]);
  const [engineVersion, setEngineVersion] = useState(0);
  const { access } = useBillingAccess();
  const [activeCategory, setActiveCategory] = useState(getCategoryOrder()[0]);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState({});
  const [documentRecords, setDocumentRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [uploadingDocumentId, setUploadingDocumentId] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");
  const loadAccess = useCallback(async () => {
    try {
      const [_accessRes, strategyLiteRes] = await Promise.allSettled([
        getBillingAccess(),
        getMyStrategyLite(language),
      ]);

      if (strategyLiteRes.status === "fulfilled") {
        setStrategy(strategyLiteRes.value?.data || null);
      } else {
        try {
          const strategyRes = await getMyStrategy(language);
          setStrategy(strategyRes?.data || null);
        } catch {
          setStrategy(null);
        }
      }
    } catch {
          setStrategy(null);
        }
  }, [language]);
  useEffect(() => {
    loadAccess();

    function handleEngineUpdate() {
      setEngineVersion((prev) => prev + 1);
    }

    window.addEventListener("nbai-document-engine-updated", handleEngineUpdate);

    return () => {
      window.removeEventListener(
        "nbai-document-engine-updated",
        handleEngineUpdate
      );
    };
  }, [language, loadAccess]);
  const loadUploadedDocuments = useCallback(async () => {
    try {
      if (!activeCaseId) return;
      setListError(null);
      setRecordsLoading(true);
      const response = await getSelfDocuments(`case_${activeCaseId}`);
      if (!Array.isArray(response.data) || response.data.some(item => item.user_id !== getCurrentUserLocal()?.id || item.matter_type !== `case_${activeCaseId}`)) throw new Error("Unverified document records");
      const byKey = {};
      for (const item of response.data || []) {
        if (item?.document_key) {
          byKey[item.document_key] = item;
        }
      }
      setUploadedDocuments(byKey);
      setDocumentRecords(response.data || []);
      setRecordsLoading(false);
    } catch (err) {
      setUploadedDocuments({});
      setDocumentRecords([]);
      setRecordsLoading(false);
      setListError(err);
    }
  }, [activeCaseId]);
  useEffect(() => {
    const updated = event => {
      if (event.detail?.path?.startsWith("/self-documents")) loadUploadedDocuments();
    };
    window.addEventListener("nbai-workspace-data-updated", updated);
    loadUploadedDocuments();
    return () => window.removeEventListener("nbai-workspace-data-updated", updated);
  }, [loadUploadedDocuments]);
  const engine = useMemo(() => {
    void engineVersion;
    return readCompletionEngine(activeCaseId);
  }, [engineVersion, activeCaseId]);
  const familyRequirements = useMemo(
    () =>
      Array.isArray(strategy?.family_document_requirements)
        ? strategy.family_document_requirements.filter(item => item.required !== false)
        : [],
    [strategy?.family_document_requirements]
  );
  const readFormsPreview = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem(`nbai_forms_preview_planning_v2:${getCurrentUserLocal()?.id}:${activeCaseId}`) || "null");
    } catch {
      return null;
    }
  }, [activeCaseId]);
  const familyRequirementIds = useMemo(() => {
    return new Set(familyRequirements.map((item) => item.id));
  }, [familyRequirements]);
  const isPro = Boolean(access?.is_pro || access?.is_premium);
  const isPremium = Boolean(access?.is_premium);
  const criticalGaps = useMemo(() => {
  return detectCriticalDocumentGaps({
    strategy,
    engine,
    language,
  });
}, [strategy, engine, language]);
  const stats = useMemo(() => {
    const states = DOCUMENT_LIBRARY.map((doc) =>
      getDocumentState(engine, doc.id)
    );

    return {
      total: DOCUMENT_LIBRARY.length,
      drafted: states.filter((item) => item.drafted).length,
      reviewed: states.filter((item) => item.reviewed).length,
      completed: states.filter((item) => item.completed).length,
    };
  }, [engine]);
  const formsPreview = useMemo(() => {
    void engineVersion;
    return readFormsPreview();
  }, [engineVersion, readFormsPreview]);
  const submissionReadiness = useMemo(() => {
    return buildSubmissionReadiness({
      stats,
      familyRequirements,
      engine,
      strategy,
      formsPreview,
      language,
    });
  }, [stats, familyRequirements, engine, strategy, formsPreview, language]);
  const overallProgress = useMemo(() => {
    const totalPossible = DOCUMENT_LIBRARY.length * 3;
    const done = stats.drafted + stats.reviewed + stats.completed;
    return totalPossible > 0 ? Math.round((done / totalPossible) * 100) : 0;
  }, [stats]);
  const groupedDocuments = useMemo(() => {
    return getCategoryOrder().map((category) => ({
      category,
      label: getCategoryLabel(category, language),
      documents: DOCUMENT_LIBRARY
        .filter((doc) => doc.category === category)
        .sort((a, b) => {
          const aCritical = criticalGaps.some((g) => g.id === a.id);
          const bCritical = criticalGaps.some((g) => g.id === b.id);

          if (aCritical && !bCritical) return -1;
          if (!aCritical && bCritical) return 1;
          return 0;
        }),
    }));
  }, [language, criticalGaps]);
  const activeGroup = useMemo(() => {
    return (
      groupedDocuments.find((group) => group.category === activeCategory) ||
      groupedDocuments[0]
    );
  }, [groupedDocuments, activeCategory]);
  const activeGroupStats = useMemo(() => {
    const documents = activeGroup?.documents || [];
    const completed = documents.filter(
      (doc) => getDocumentState(engine, doc.id).completed
    ).length;

    return {
      total: documents.length,
      completed,
      remaining: Math.max(0, documents.length - completed),
    };
  }, [activeGroup, engine]);
  const firstIncompleteDoc = useMemo(() => {
    const priorityMap = {
      "Express Entry": [
        "language_results",
        "work_experience_records",
        "education_records",
        "proof_of_funds",
      ],
      PNP: [
        "work_experience_records",
        "proof_of_funds",
        "education_records",
      ],
    };


    const priorities = pathway ? priorityMap[pathway] || [] : [];

    const orderedDocs = [...priorities, ...DOCUMENT_LIBRARY.map((d) => d.id)];

    return orderedDocs
      .map((id) => DOCUMENT_LIBRARY.find((doc) => doc.id === id))
      .find((doc) => {
        if (!doc) return false;
        const state = getDocumentState(engine, doc.id);
        return !state.completed;
      });
  }, [engine, pathway]);
  const smartMomentum = useMemo(() => {
    return getSmartMomentum({
      stats,
      overallProgress,
      firstIncompleteDoc,
      language,
    });
  }, [stats, overallProgress, firstIncompleteDoc, language]);
  function updateDocument(id, patch) {
    const current = readCompletionEngine(activeCaseId);
    const existing = current[id] || {
      drafted: false,
      reviewed: false,
      completed: false,
    };

    const next = {
      ...current,
      [id]: {
        ...existing,
        ...patch,
        updated_at: new Date().toISOString(),
      },
    };

    writeCompletionEngine(next, activeCaseId);
  }
  function resetDocument(id) {
    const current = readCompletionEngine(activeCaseId);
    const next = { ...current };
    delete next[id];
    writeCompletionEngine(next, activeCaseId);
  }
  function handleMarkReviewed(id) {
    updateDocument(id, { drafted: true, reviewed: true });
  }
  function handleMarkCompleted(id) {
    updateDocument(id, {
      drafted: true,
      reviewed: true,
      completed: true,
    });
  }
  function focusEvidenceDocument(id) {
    const target = DOCUMENT_LIBRARY.find((doc) => doc.id === id);
    if (!target) return;

    setActiveCategory(target.category);
    setHighlightedDocId(id);
    setAiDrawerOpen(false);

    window.setTimeout(() => {
      document
        .getElementById(`evidence-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }
  async function ensureSelfDocument(doc) {
    if (!activeCaseId) throw new Error("Application context unavailable");
    if (doc.savedRecord) return doc.savedRecord;
    if (uploadedDocuments[doc.id]) {
      return uploadedDocuments[doc.id];
    }
    const response = await createSelfDocument({
      matter_type: activeCaseId ? `case_${activeCaseId}` : "personal_workspace",
      document_key: doc.id,
      document_name: doc.title[language] || doc.title.en,
      priority: "Applicability to verify",
      required: false,
      notes: doc.description[language] || doc.description.en,
    });
    const saved = response.data;
    setUploadedDocuments((prev) => ({
      ...prev,
      [doc.id]: saved,
    }));
    return saved;
  }
  async function handleUploadEvidence(doc, file) {
    if (!file) return;
    try {
      setUploadingDocumentId(doc.id);
      setUploadMessage("");
      const savedDoc = await ensureSelfDocument(doc);
      const response = await uploadSelfDocumentFile(savedDoc.id, file);
      const uploaded = response.data;
      setDocumentRecords(rows => [uploaded, ...rows.filter(r => r.id !== uploaded.id)]);
      setUploadedDocuments((prev) => ({
        ...prev,
        [doc.id]: uploaded,
      }));
      updateDocument(doc.id, {
        drafted: true,
        reviewed: false,
        completed: false,
      });
      setUploadMessage(
        language === "fr"
          ? "Document televerse avec succes."
          : "Document uploaded successfully."
      );
    } catch (err) {
      setUploadMessage(
        err?.response?.data?.detail ||
          (language === "fr"
            ? "Impossible de televerser ce document."
            : "Unable to upload this document.")
      );
    } finally {
      setUploadingDocumentId(null);
    }
  }
  async function handleDownloadEvidence(doc) {
    const savedDoc = doc.savedRecord || uploadedDocuments[doc.id];
    if (!savedDoc?.id) return;
    try {
      const response = await downloadSelfDocumentFile(savedDoc.id);
      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = savedDoc.file_name || "document";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      setUploadMessage(
        language === "fr"
          ? "Impossible de telecharger ce document."
          : "Unable to download this document."
      );
    }
  }
  async function handleRemoveEvidence(doc) {
    const savedDoc = doc.savedRecord || uploadedDocuments[doc.id];
    if (!savedDoc?.id) return;
    try {
      const response = await removeSelfDocumentFile(savedDoc.id);
      setUploadedDocuments((prev) => ({
        ...prev,
        [doc.id]: response.data,
      }));
      setDocumentRecords(rows => rows.map(r => r.id === response.data.id ? response.data : r));
      updateDocument(doc.id, {
        drafted: false,
        reviewed: false,
        completed: false,
      });
      setUploadMessage(
        language === "fr"
          ? "Fichier retire du document."
          : "File removed from document."
      );
    } catch {
      setUploadMessage(
        language === "fr"
          ? "Impossible de retirer ce fichier."
          : "Unable to remove this file."
      );
    }
  }
  async function handleFixMyCase() {
    try {
      setFixingCase(true);
      setFixCaseResult("");
      setFixCaseAction(null);

      const prompt =
        language === "fr"
          ? `
  Tu es le copilote de préparation NorthBridgeAI.

  Analyse ce dossier et donne un plan d'action très concret pour corriger les problèmes avant soumission.

  Contexte:
  - Score de préparation: ${submissionReadiness.score}%
  - Statut: ${submissionReadiness.status}
  - Bloqueurs: ${submissionReadiness.blockers
              .map((b) => `${b.label}: ${b.reason}`)
              .join(" | ") || "aucun"}
  - Documents critiques familiaux: ${familyRequirements
              .map((d) => `${d.label} (${d.status || "missing"})`)
              .join(" | ") || "aucun"}
  - Champs de formulaires manquants: ${
              Array.isArray(formsPreview?.missing_fields)
                ? formsPreview.missing_fields
                    .map((item) =>
                      typeof item === "string"
                        ? item
                        : `${item.form_code || ""} ${item.field || ""}`.trim()
                    )
                    .join(" | ")
                : "aucun"
            }

  Réponds avec:
  1. Résumé du risque
  2. Les 3 corrections prioritaires
  3. La prochaine action exacte
  4. target: document, form, or review
  5. target_id: l’identifiant du document si target=document
          `.trim()
          : `
  You are the NorthBridgeAI case preparation copilot.

  Analyze this case and give a very concrete action plan to fix issues before submission.

  Context:
  - Readiness score: ${submissionReadiness.score}%
  - Status: ${submissionReadiness.status}
  - Blockers: ${submissionReadiness.blockers
              .map((b) => `${b.label}: ${b.reason}`)
              .join(" | ") || "none"}
  - Critical family documents: ${familyRequirements
              .map((d) => `${d.label} (${d.status || "missing"})`)
              .join(" | ") || "none"}
  - Missing form fields: ${
              Array.isArray(formsPreview?.missing_fields)
                ? formsPreview.missing_fields
                    .map((item) =>
                      typeof item === "string"
                        ? item
                        : `${item.form_code || ""} ${item.field || ""}`.trim()
                    )
                    .join(" | ")
                : "none"
            }

  Respond with:
  1. Risk summary
  2. Top 3 priority fixes
  3. Exact next action
  4. target: document, form, or review
  5. target_id: document id if target=document
          `.trim();

      const res = await sendAIMessage({
        message: prompt,
        chat_history: [],
        language,
      });

      const reply = res?.data?.reply || "";

      const parsed = parseFixPlan(reply);

      setFixCaseResult(reply);
      setFixCaseAction(parsed);
      setSuggestedAction(parsed);
      if (parsed?.target === "document" && parsed?.targetId) {
        setHighlightedDocId(parsed.targetId);

        const targetDoc = DOCUMENT_LIBRARY.find((doc) => doc.id === parsed.targetId);
        if (targetDoc?.category) {
          setActiveCategory(targetDoc.category);
        }
      }
    } catch {
      setFixCaseResult(
        language === "fr"
          ? "Impossible de générer le plan de correction pour le moment."
          : "Unable to generate the fix plan right now."
      );
    } finally {
      setFixingCase(false);
    }
  }
  const text = useMemo(() => {
    if (language === "fr") {
      return {
        language,
        brand: "NorthBridgeAI",
        title: "Mes documents",
        subtitle:
          "Téléversez, organisez et suivez vos documents. Cette liste ne confirme pas les pièces obligatoires.",
        upgradeTitle: "Débloquez les outils de rédaction IA",
        upgradeBody:
          "Passez à Pro pour rédiger et réviser des lettres, plans d’études et explications avec l’IA.",
        featureLocked: "Accès Pro requis",
        featureLockedBody: "Passez à Pro pour générer et réviser ce document.",
        generate: "Générer",
        review: "Réviser",
        markDraft: "Téléversé",
        markReviewed: "Révisé",
        markCompleted: "Complété",
        reset: "Réinitialiser",
        uploadEvidence: "Preuve televersee",
        uploadFile: "Televerser",
        uploading: "Televersement...",
        download: "Telecharger",
        removeUpload: "Retirer",
        drafted: "Téléversés",
        reviewed: "Révisés",
        completed: "Complétés",
        total: "Total",
        finalizeTitle: "Finalisez vos documents",
        finalizeBody:
          "Passez à Premium pour exporter des PDF de brouillon à vérifier.",
        upgradeToPremium: "Passer à Premium",
        noDocuments: "Aucun document dans cette catégorie.",
        sectionLabel: "Espace documentaire",
        navTitle: "Navigation",
        progressTitle: "Progression",
        progressBody:
          "Suivez les preuves téléversées, révisées et complétées dans votre espace documentaire.",
        guidedTitle: "Flux guidé",
        unlockedTitle: "Accès débloqué",
        guidedHeadline: "Commencez par votre document prioritaire",
        unlockedHeadline: "Vos outils documents sont disponibles",
        guidedBody:
          "Organisez les pièces de votre choix et suivez votre progression. Leur applicabilité reste à vérifier.",
        unlockedBody:
          "Téléversez et organisez vos preuves ici. Utilisez les outils IA séparés pour les lettres et explications.",
        lockedBadge: "Pro requis",
        unlockedBadge: "Exécution débloquée",
        premiumBadge: "Premium actif",
        primaryAction: "Téléverser le prochain document",
        secondaryAction: "Assistant IA Documents",
        nextStepTitle: "Étape recommandée",
        nextStepHeadline: "Voici votre meilleure prochaine action",
        nextStepBody: "Le prochain document à traiter est",
        nextStepNoDoc:
          "Tous vos documents semblent complétés. Vous pouvez maintenant revoir ou finaliser votre dossier.",
        formsAction: "Forms Studio",
        reviewAction: "Révision IA",
      };
    }

    return {
      language,
      brand: "NorthBridgeAI",
      title: "My Documents",
      subtitle:
        "Upload, organize, and track your documents. This is not a verified mandatory checklist.",
      upgradeTitle: "Unlock AI drafting tools",
      upgradeBody:
        "Upgrade to Pro to draft and review letters, study plans, and explanations with AI.",
      featureLocked: "Pro access required",
      featureLockedBody: "Upgrade to Pro to generate and review this document.",
      generate: "Generate",
      review: "Review",
      markDraft: "Uploaded",
      markReviewed: "Reviewed",
      markCompleted: "Completed",
      reset: "Reset",
      uploadEvidence: "Uploaded evidence",
      uploadFile: "Upload",
      uploading: "Uploading...",
      download: "Download",
      removeUpload: "Remove",
      drafted: "Uploaded",
      reviewed: "Reviewed",
      completed: "Completed",
      total: "Total",
      finalizeTitle: "Finalize your documents",
      finalizeBody:
        "Upgrade to Premium to export draft PDFs for review.",
      upgradeToPremium: "Upgrade to Premium",
      noDocuments: "No documents in this category.",
      sectionLabel: "Document workspace",
      navTitle: "Navigation",
      progressTitle: "Progress",
      progressBody:
        "Track uploaded, reviewed, and completed evidence across your document workspace.",
      guidedTitle: "Guided workflow",
      unlockedTitle: "Access unlocked",
      guidedHeadline: "Start with your highest-priority document",
      unlockedHeadline: "Your document tools are available",
      guidedBody:
        "Upload items you choose to organize and track your planning progress.",
      unlockedBody:
        "Upload and organize evidence here. Use the separate AI tools for letters and explanations.",
      lockedBadge: "Pro required",
      unlockedBadge: "Execution unlocked",
      premiumBadge: "Premium active",
      primaryAction: "Upload next document",
      secondaryAction: "Documents AI Assistant",
      nextStepTitle: "Recommended next step",
      nextStepHeadline: "Here is your best next action",
      nextStepBody: "The next document to work on is",
      nextStepNoDoc:
        "Your documents look completed. You can now review or finalize your case.",
      formsAction: "Forms Studio",
      reviewAction: "AI Review",
    };
  }, [language]);
  if (listError?.response?.status === 401) return <Navigate to="/auth" replace />;
  return <Layout><PreparationNavigation />
      <PageHeader brand={text.brand} title={text.title} subtitle={text.subtitle} />
      <PreparationNotice />


      <PreparationDocumentLibrary participantNames={participantNames} records={documentRecords} caseId={activeCaseId} language={language} loading={recordsLoading} error={listError} onUpload={handleUploadEvidence} onDownload={handleDownloadEvidence} onRemove={handleRemoveEvidence} busy={uploadingDocumentId} />
      {uploadMessage && <p role="status">{uploadMessage}</p>}
      {activeCaseId && <FamilyDocuments key={activeCaseId} caseId={activeCaseId} />}
      {listError && <Alert onRetry={loadUploadedDocuments} retryLabel={language === "fr" ? "Réessayer" : "Retry"}>{documentError(listError, "list", language === "fr")}</Alert>}

      <details className="preparation-guided-tools"><summary>{language === "fr" ? "Planification documentaire facultative et outils existants" : "Optional document planning and existing tools"}</summary><p className="preparation-caption">{language === "fr" ? "Les marques de planification sont déclarées par vous ; elles ne vérifient pas les preuves ni la préparation officielle." : "Planning marks are user-reported; they do not verify evidence or official completeness."}</p>
      {!isPremium && (
        <PathwayBanner
          pathway={pathway}
          strategy={strategy}
          activeCaseId={activeCaseId}
          language={language}
        />
      )}

      {!isPremium && (
        <FirstRunHero
          isPro={isPro}
          isPremium={isPremium}
          text={text}
          onPrimary={() =>
            firstIncompleteDoc
              ? focusEvidenceDocument(firstIncompleteDoc.id)
              : null
          }
          onSecondary={() => setAiDrawerOpen(true)}
        />
      )}

      {!isPro && (
        <UpgradePrompt
          className="mb-6 mt-6"
          title={text.upgradeTitle}
          body={text.upgradeBody}
          buttonLabel={language === "fr" ? "Voir les tarifs" : "View pricing"}
        />
      )}

      {uploadMessage ? (
        <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
          {uploadMessage}
        </div>
      ) : null}

      {!isPremium && (
      <div className="mb-6 mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryStatCard label={text.total} value={stats.total} />
        <SummaryStatCard label={text.drafted} value={stats.drafted} />
        <SummaryStatCard label={text.reviewed} value={stats.reviewed} />
        <SummaryStatCard label={text.completed} value={stats.completed} />
        <ProgressBadge value={overallProgress} text={text} />
      </div>
      )}

      {!isPremium && familyRequirements.filter((item) => {
        const state = getDocumentState(engine, item.id);
        return !state.completed;
      }).length > 0 && (
        <Card padding="md" className="mb-6 border-red-200 bg-red-50/70">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-700">
            {language === "fr"
              ? "Documents critiques manquants"
              : "Critical missing documents"}
          </p>

          <div className="mt-3 space-y-2">
            {familyRequirements
              .filter((item) => {
                const state = getDocumentState(engine, item.id);
                return !state.completed;
              })
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-red-100 bg-white px-4 py-3 text-sm text-red-800"
                >
                  {item.label}
                </div>
              ))}
          </div>
        </Card>
      )}

      {!isPremium && (
      <Card
        padding="md"
        className={`mb-6 transition-all duration-300 hover:shadow-md ${
          smartMomentum.tone === "success"
            ? "border-emerald-200 bg-emerald-50/60"
            : smartMomentum.tone === "warning"
            ? "border-amber-200 bg-amber-50/60"
            : smartMomentum.tone === "info"
            ? "border-blue-200 bg-blue-50/60"
            : "border-slate-200 bg-slate-50"
        }`}
      >
        <p className="text-xs uppercase tracking-wide text-slate-500">
          {language === "fr" ? "Dynamique du dossier" : "Case momentum"}
        </p>

        <p className="mt-1 text-base font-semibold text-slate-900">
          {smartMomentum.title}
        </p>

        <p className="mt-2 text-sm leading-6 text-slate-700">
          {smartMomentum.body}
        </p>

        {/* 👇 THIS is the upgrade */}
        <div className="mt-4 flex gap-2">
          {firstIncompleteDoc && (
            <Button
              variant="primary"
              onClick={() => focusEvidenceDocument(firstIncompleteDoc.id)}
            >
              {language === "fr" ? "Continuer" : "Continue"}
            </Button>
          )}

          <Button
            variant="secondary"
            onClick={() => navigate("/documents/review")}
          >
            {language === "fr" ? "Révision IA" : "AI Review"}
          </Button>
        </div>
      </Card>
      )}

      {!isPremium && criticalGaps.length > 0 && (
        <Card
          padding="md"
          className="mb-6 border-red-200 bg-red-50/60 transition-all duration-300 hover:shadow-md"
        >
          <p className="text-xs uppercase tracking-wide text-red-600">
            {language === "fr" ? "Documents critiques manquants" : "Critical missing documents"}
          </p>

          <div className="mt-3 space-y-3">
            {criticalGaps.map((gap) => (
              <div
                key={gap.id}
                className="rounded-2xl border border-red-100 bg-white p-4"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {gap.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {gap.reason}
                </p>

                <div className="mt-3">
                  <Button size="sm" onClick={() => focusEvidenceDocument(gap.id)}>
                    {language === "fr" ? "Téléverser maintenant" : "Upload now"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {!isPremium && (
      <Card
        padding="lg"
        className={`mb-6 ${
          submissionReadiness.status === "ready"
            ? "border-emerald-200 bg-emerald-50/70"
            : submissionReadiness.status === "almost"
            ? "border-amber-200 bg-amber-50/70"
            : "border-red-200 bg-red-50/70"
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          {language === "fr" ? "Progression de l’organisation" : "Organizer progress"}
        </p>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              {submissionReadiness.score}%
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-700">
              {submissionReadiness.status === "ready"
                ? language === "fr"
                  ? "Les éléments suivis sont organisés; vérifiez leur applicabilité."
                  : "Tracked items are organized; verify their applicability."
                : submissionReadiness.status === "almost"
                ? language === "fr"
                  ? "Certains éléments de l’organisateur restent à vérifier."
                  : "Some organizer items remain to review."
                : language === "fr"
                ? "La collecte des éléments suivis est en cours; aucune conclusion sur la soumission."
                : "Tracked-item collection is in progress; this is not a filing assessment."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
          <Button
            variant={
              submissionReadiness.status === "ready" ? "primary" : "secondary"
            }
            onClick={() => navigate("/forms")}
          >
            {language === "fr" ? "Vérifier les formulaires" : "Check forms"}
          </Button>

          <Button
            variant="premium"
            loading={fixingCase}
            onClick={handleFixMyCase}
          >
            {fixingCase
              ? language === "fr"
                ? "Analyse..."
                : "Analyzing..."
              : language === "fr"
              ? "Corriger mon dossier"
              : "Fix my case"}
          </Button>
        </div>
        </div>

        {submissionReadiness.blockers.length > 0 ? (
          <div className="mt-5 space-y-2">
            {submissionReadiness.blockers.slice(0, 4).map((blocker) => (
              <div
                key={blocker.id}
                className="rounded-2xl border border-white/70 bg-white px-4 py-3"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {blocker.label}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {blocker.reason}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {fixCaseResult ? (
        <div className="mt-5 rounded-2xl border border-blue-200 bg-white px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
            {language === "fr" ? "Plan IA de correction" : "AI fix plan"}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
            {fixCaseResult}
          </p>
          {fixCaseAction?.target ? (
            <div className="mt-4">
              <Button
                variant="premium"
                onClick={() => {
                  if (fixCaseAction.target === "document") {
                    focusEvidenceDocument(fixCaseAction.targetId);
                    return;
                  }

                  if (fixCaseAction.target === "form") {
                    navigate("/forms");
                    return;
                  }

                  if (fixCaseAction.target === "review") {
                    navigate(`/documents/review?checklist_id=${fixCaseAction.targetId}&source=fix_case&intent=fix`);
                  }
                }}
              >
                {language === "fr" ? "Corriger maintenant" : "Fix now"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      </Card>
      )}

      {!isPremium && suggestedAction?.target && (
        <Card
          padding="md"
          className="mb-6 border-blue-200 bg-gradient-to-r from-blue-50 to-white"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                {language === "fr" ? "Action recommandée" : "Recommended action"}
              </p>

              <p className="mt-1 text-sm text-slate-700">
                {language === "fr"
                  ? "Corrigez ce point pour améliorer votre dossier."
                  : "Fix this item to improve your case."}
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => {
                if (suggestedAction.target === "document") {
                  focusEvidenceDocument(suggestedAction.targetId);
                }

                if (suggestedAction.target === "form") {
                  navigate("/forms");
                }

                if (suggestedAction.target === "review") {
                  navigate("/documents/review");
                }
              }}
            >
              {language === "fr" ? "Corriger maintenant" : "Fix now"}
            </Button>
          </div>
        </Card>
      )}

      {!isPremium && (
      <NextStepCard
        text={text}
        firstIncompleteDoc={firstIncompleteDoc}
        onStart={() =>
          firstIncompleteDoc
            ? focusEvidenceDocument(firstIncompleteDoc.id)
            : null
        }
        onForms={() => navigate("/forms")}
        onReview={() => navigate("/documents/review")}
      />
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[310px_minmax(0,1fr)]">
        <div className="space-y-6">
          <aside className="rounded-lg border border-slate-800 commercial-dark bg-[#172033] p-4 text-white shadow-[0_18px_60px_rgba(15,23,42,0.18)] xl:sticky xl:top-24 xl:h-fit">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  {text.navTitle}
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight text-white">
                  {text.sectionLabel}
                </h3>
              </div>
              <span className="shrink-0 rounded-lg border border-emerald-300/40 bg-emerald-400/12 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                {overallProgress}%
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, overallProgress))}%` }}
              />
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:hidden">
              {groupedDocuments.map((group) => (
                <button
                  key={group.category}
                  type="button"
                  onClick={() => setActiveCategory(group.category)}
                  className={`rounded-lg border px-3 py-3 text-left text-sm transition ${
                    activeCategory === group.category
                      ? "border-amber-300 bg-amber-300/12 font-semibold text-white"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20 hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="min-w-0 whitespace-normal break-words leading-5">
                      {group.label}
                    </span>
                    <span className="shrink-0 rounded-lg bg-white/10 px-2 py-0.5 text-xs text-slate-300">
                      {group.documents.length}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 hidden space-y-2 xl:block">
              {groupedDocuments.map((group) => (
                <CategoryNavButton
                  key={group.category}
                  active={activeCategory === group.category}
                  label={group.label}
                  count={group.documents.length}
                  onClick={() => setActiveCategory(group.category)}
                />
              ))}
            </div>
          </aside>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 commercial-dark bg-[#172033] p-5 text-white shadow-[0_18px_60px_rgba(15,23,42,0.16)] sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  {text.sectionLabel}
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                  {activeGroup?.label ||
                    (language === "fr" ? "Documents" : "Documents")}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                  {language === "fr"
                    ? "Concentrez-vous sur cette categorie et terminez chaque document dans l'ordre: brouillon, revision, completion."
                    : "Focus this category and move each document through draft, review, and completion."}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:min-w-[360px]">
                {[
                  [
                    language === "fr" ? "Total" : "Total",
                    activeGroupStats.total,
                  ],
                  [
                    language === "fr" ? "Complétés" : "Done",
                    activeGroupStats.completed,
                  ],
                  [
                    language === "fr" ? "Restants" : "Left",
                    activeGroupStats.remaining,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.07] px-3 py-3 text-center"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">
                      {label}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-white">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {activeGroup?.documents?.length ? (
            <div
              key={activeCategory}
              className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-5 animate-[fadeIn_.18s_ease-out]"
            >
              {[...activeGroup.documents]
                .sort((a, b) => {
                  const aCritical = familyRequirementIds.has(a.id);
                  const bCritical = familyRequirementIds.has(b.id);

                  if (aCritical && !bCritical) return -1;
                  if (!aCritical && bCritical) return 1;
                  return 0;
                })
                .map((doc) => {
                const state = getDocumentState(engine, doc.id);

                return (
                  <div id={`evidence-${doc.id}`} key={doc.id}>
                    <DocumentCard
                      doc={doc}
                      isHighlighted={highlightedDocId === doc.id}
                      state={state}
                      text={text}
                      isCriticalFamilyRequirement={
                        familyRequirementIds.has(doc.id) ||
                        criticalGaps.some((gap) => gap.id === doc.id)
                      }
                      language={language}
                      onMarkReviewed={() => handleMarkReviewed(doc.id)}
                      onMarkCompleted={() => handleMarkCompleted(doc.id)}
                      onReset={() => resetDocument(doc.id)}
                      uploadRecord={uploadedDocuments[doc.id]}
                      uploading={uploadingDocumentId === doc.id}
                      onUpload={(file) => handleUploadEvidence(doc, file)}
                      onDownload={() => handleDownloadEvidence(doc)}
                      onRemoveUpload={() => handleRemoveEvidence(doc)}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <Card padding="lg">
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                {text.noDocuments}
              </div>
            </Card>
          )}
        </div>
      </div>

      {isPro && !isPremium && (
        <Card
          variant="premium"
          padding="lg"
          className="mt-10 bg-gradient-to-br from-violet-50 via-white to-white"
        >
          <h3 className="text-xl font-semibold text-slate-900">
            {text.finalizeTitle}
          </h3>

          <p className="mt-2 text-sm leading-7 text-slate-600">
            {text.finalizeBody}
          </p>

          <div className="mt-4 flex gap-3">
            <Button
              variant="premium"
              onClick={() =>
                navigate(buildPremiumPricingPath("documents", "export"))
              }
            >
              {text.upgradeToPremium}
            </Button>
          </div>
        </Card>
      )}

      <DocumentsAIDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        language={language}
        stats={stats}
        overallProgress={overallProgress}
        firstIncompleteDoc={firstIncompleteDoc}
        isPro={isPro}
        onSelectDocument={focusEvidenceDocument}
        onNavigate={(path) => {
          setAiDrawerOpen(false);
          navigate(path);
        }}
      />
      </details>
    </Layout>;
}
export default function SelfDocumentsPage() {
  return <PreparationScope resetOnCase={true}><SelfDocumentsPageContent /></PreparationScope>;
}
