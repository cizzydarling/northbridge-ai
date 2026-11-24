import { useEffect, useState } from "react";
import { getBillingPlans } from "../api";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { REQUIRED_DISCLOSURES } from "../data/legalDisclosures";

export default function LegalPage() {
  const { t, i18n } = useTranslation();
  const language = String(i18n.resolvedLanguage || i18n.language).startsWith("fr") ? "fr" : "en";
  const [commercial, setCommercial] = useState(null);
  const [searchParams] = useSearchParams();
  const requestedVersion = searchParams.get("billing_terms");
  const versionAvailable = !requestedVersion || requestedVersion === commercial?.version;
  useEffect(() => {
    let active = true;
    getBillingPlans().then(response => { if (active) setCommercial(response.data?.commercial_terms || null); },
      () => { if (active) setCommercial(null); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="text-sm font-semibold text-amber-700">
          NorthBridgeAI
        </Link>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-700">
            Legal
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Terms, Privacy, and Platform Disclosures
          </h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            These notices explain the current platform scope. Registered users
            must actively accept the required disclosure set before accessing
            protected workspace features or starting checkout.
          </p>
        </section>

        <section id="pro-subscription" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-xl font-semibold">{language === "fr" ? "Conditions d’abonnement Pro" : "Pro subscription terms"}</h2>
          <p role="status">{commercial?.approved
            ? `${commercial.seller} — ${commercial.address} · ${commercial.version}`
            : (language === "fr" ? "Projet non approuvé : examen juridique et fiscal requis. Paiement indisponible." : "Unapproved draft: legal and tax review required. Checkout unavailable.")}</p>
          <p>{(versionAvailable && commercial?.[language]) || (language === "fr" ? "Cette version des conditions est indisponible. Consultez la copie acceptée reçue par courriel ou contactez la facturation." : "This terms version is unavailable. Refer to your accepted agreement email or contact billing support.")}</p>
          <button type="button" className="underline" onClick={() => window.print()}>{language === "fr" ? "Imprimer ou enregistrer une copie" : "Print or save a copy"}</button>
          <p>{language === "fr" ? "Facturation, annulation et remboursement, même sans connexion : " : "Billing, cancellation and refund support, including when signed out: "}
            <a className="underline" href="mailto:billing@northbridgeia.com">billing@northbridgeia.com</a></p>
        </section>
        <section className="mt-6 space-y-4">
          {REQUIRED_DISCLOSURES.map((item) => (
            <article
              key={item.type}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-slate-950">
                  {t(item.titleKey, { defaultValue: item.defaultTitle })}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {item.version}
                </span>
              </div>
              <p className="mt-3 text-sm leading-7 text-slate-700">
                {t(item.textKey, { defaultValue: item.defaultText })}
              </p>
            </article>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap gap-3 text-sm font-medium text-slate-600">
          <Link className="hover:text-slate-950" to="/auth">
            Sign in
          </Link>
          <Link className="hover:text-slate-950" to="/pricing">
            Pricing
          </Link>
          <Link className="hover:text-slate-950" to="/">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
