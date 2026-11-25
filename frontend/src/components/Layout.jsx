import '../styles/application-shell.css';
import WorkspaceNavigation from './shell/WorkspaceNavigation';
import WorkspaceLocation from './shell/WorkspaceLocation';
import { navigationForRole } from '../navigation/workspaceNavigation';
import '../styles/premium-workspace.css';
import useBillingAccess from "../hooks/useBillingAccess";
import EntitlementStatus from "./EntitlementStatus";
import BetaFeedback from "./BetaFeedback";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  getBillingAccess,
  getCurrentUserLocal,
  getMyProfile,
  getUserDisplayName,
  logoutUser,
  requestEmailConfirmation,
  refreshCurrentUser,
} from "../api";
import Button from "../components/ui/Button";
import OnboardingModal from "../components/OnboardingModal";
import SOPGuideModal from "../components/SOPGuideModal";
import FeatureGuidePopover from "../components/FeatureGuidePopover";
import DevPlanSwitcher from "../components/DevPlanSwitcher";
import { translateRoleLabel } from "../utils/frenchLocalization";

function normalizePlan(plan) {
  const value = String(plan || "").trim().toLowerCase();
  if (value === "individual_pro") return "pro";
  if (value === "individual_premium") return "premium";
  if (value === "agent_pro") return "premium";
  if (value === "premium") return "premium";
  if (value === "pro") return "pro";
  return "free";
}

function PlanPill({ plan, language, dark = false }) {
  const label =
    plan === "premium"
      ? "Premium"
      : plan === "pro"
      ? "Pro"
      : language === "fr"
      ? "Gratuit"
      : "Free";

  const palette =
    plan === "premium"
      ? dark
        ? "border-amber-300/30 bg-amber-200/15 text-amber-100"
        : "border-amber-200 bg-amber-50 text-amber-700"
      : plan === "pro"
      ? dark
        ? "border-emerald-300/30 bg-emerald-200/15 text-emerald-100"
        : "border-emerald-200 bg-emerald-50 text-emerald-700"
      : dark
      ? "border-amber-300/30 bg-amber-200/15 text-amber-100"
      : "border-amber-200 bg-amber-50 text-amber-700";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${palette}`}
    >
      {label}
    </span>
  );
}

function MenuGlyph() {
  return (
    <span className="flex flex-col gap-1" aria-hidden="true">
      <span className="h-0.5 w-4 rounded-full bg-current" />
      <span className="h-0.5 w-4 rounded-full bg-current" />
      <span className="h-0.5 w-4 rounded-full bg-current" />
    </span>
  );
}

function MenuChevron({ open = false }) {
  return (
    <span
      aria-hidden="true"
      className="mt-[-2px] h-1.5 w-1.5 border-b border-r border-current transition-transform duration-200"
      style={{ transform: open ? "rotate(225deg)" : "rotate(45deg)" }}
    />
  );
}

function SectionLabel({ children, dark = false }) {
  return (
    <p
      className={`px-3 text-[10px] font-semibold uppercase tracking-[0.18em] ${
        dark ? "text-white/45" : "text-slate-400"
      }`}
    >
      {children}
    </p>
  );
}

export default function Layout(props) {
  const { status } = useBillingAccess();
  const user = getCurrentUserLocal();
  useEffect(() => {
    if (user && status === "unknown") getBillingAccess().catch(() => {});
  }, [user, status]);
  const feedbackEnabled = user?.role === "individual" && user?.plan !== "agent_pro";
  return <>
    {feedbackEnabled && <BetaFeedback key={user.id} />}
    {user && !status.startsWith("verified_")
      ? <EntitlementStatus error={status === "error"} onRetry={() => getBillingAccess().catch(() => {})} />
      : <ResolvedLayout {...props} feedbackEnabled={feedbackEnabled} />}
  </>;
}

function ResolvedLayout({ children, feedbackEnabled }) {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const targets = ["#processing-times", "#official-resources", "#study-preparation", "#saved-preparation", "#language-evidence", "#resource-shortlist", "#program-references", "#assess-my-options", "#immigration-updates"];
    if (!targets.includes(location.hash)) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target) return;
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.hash]);
  const { t, i18n } = useTranslation();

  const [currentUser, setCurrentUser] = useState(getCurrentUserLocal());
  const [profileIdentity, setProfileIdentity] = useState(null);
  const { access } = useBillingAccess();
  const effectivePlan = normalizePlan(access?.plan);
  const loadingPlan = false;
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmationSending, setConfirmationSending] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);

  const accountRef = useRef(null);
  const mobileMenuPanelRef = useRef(null);

  const language = i18n.language === "fr" ? "fr" : "en";
  const isDevEnvironment =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    import.meta.env.DEV;

  useEffect(() => {
    const handleUserUpdate = () => {
      const nextUser = getCurrentUserLocal();

      setCurrentUser(nextUser);
    };

    window.addEventListener("storage", handleUserUpdate);
    window.addEventListener("userUpdated", handleUserUpdate);

    return () => {
      window.removeEventListener("storage", handleUserUpdate);
      window.removeEventListener("userUpdated", handleUserUpdate);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function refreshUserOnReturn() {
      if (!getCurrentUserLocal()) return;
      try {
        const res = await refreshCurrentUser();
        if (mounted) {
          const nextUser = res?.data || getCurrentUserLocal();

          setCurrentUser(nextUser);
        }
      } catch {
        if (mounted) {
          setCurrentUser(getCurrentUserLocal());
        }
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshUserOnReturn();
      }
    }

    window.addEventListener("focus", refreshUserOnReturn);
    window.addEventListener("nbai-auth-state-refresh", refreshUserOnReturn);
    window.addEventListener("nbai-bootstrap-refresh", refreshUserOnReturn);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      mounted = false;
      window.removeEventListener("focus", refreshUserOnReturn);
      window.removeEventListener("nbai-auth-state-refresh", refreshUserOnReturn);
      window.removeEventListener("nbai-bootstrap-refresh", refreshUserOnReturn);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadProfileIdentity() {
      if (!currentUser) {
        setProfileIdentity(null);
        return;
      }

      try {
        const res = await getMyProfile();
        if (mounted) {
          setProfileIdentity(res?.data || null);
        }
      } catch {
        if (mounted) {
          setProfileIdentity(null);
        }
      }
    }

    loadProfileIdentity();

    window.addEventListener("storage", loadProfileIdentity);
    window.addEventListener("userUpdated", loadProfileIdentity);

    return () => {
      mounted = false;
      window.removeEventListener("storage", loadProfileIdentity);
      window.removeEventListener("userUpdated", loadProfileIdentity);
    };
  }, [currentUser]);

  useEffect(() => {
    function handlePointerDown(event) {
      const clickedInsideAccount =
        accountRef.current && accountRef.current.contains(event.target);
      const clickedInsideMobileMenu =
        mobileMenuPanelRef.current &&
        mobileMenuPanelRef.current.contains(event.target);

      if (!clickedInsideAccount) setAccountOpen(false);
      if (mobileMenuOpen && !clickedInsideMobileMenu) setMobileMenuOpen(false);
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setAccountOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    const previousFocus = document.activeElement;
    const panel = mobileMenuPanelRef.current;
    const focusable = () => [...(panel?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]') || [])].filter(node => node.getClientRects().length);
    if (mobileMenuOpen) focusable()[0]?.focus();
    function trapFocus(event) {
      if (!mobileMenuOpen || event.key !== "Tab") return;
      const nodes = focusable();
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (!first) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", trapFocus);
      if (mobileMenuOpen && previousFocus?.isConnected) previousFocus.focus();
    };
  }, [mobileMenuOpen]);

  const emailConfirmed = Boolean(currentUser?.email_confirmed_at);
  const showEmailConfirmationBanner = Boolean(currentUser && !emailConfirmed);

  const identityUser = useMemo(
    () => ({
      ...(currentUser || {}),
      profile: profileIdentity || currentUser?.profile,
      first_name: profileIdentity?.first_name || currentUser?.first_name,
      last_name: profileIdentity?.last_name || currentUser?.last_name,
      email:
        profileIdentity?.email ||
        currentUser?.email ||
        currentUser?.username ||
        currentUser?.preferred_username ||
        currentUser?.profile?.email ||
        currentUser?.profile?.username,
      display_name:
        profileIdentity?.display_name ||
        profileIdentity?.full_name ||
        profileIdentity?.name ||
        currentUser?.display_name ||
        currentUser?.full_name ||
        currentUser?.name,
    }),
    [currentUser, profileIdentity]
  );

  const displayName = useMemo(
    () => getUserDisplayName(identityUser, ""),
    [identityUser]
  );

  const initials = useMemo(() => {
    const parts = displayName.split(" ").filter(Boolean);
    return (parts[0]?.[0] || "N") + (parts[1]?.[0] || "B");
  }, [displayName]);

  const roleLabel = translateRoleLabel(currentUser?.role, language);

  const navGroups = navigationForRole(currentUser?.role);

  function handleLogout() {
    logoutUser();
    navigate("/auth");
  }

  function switchLanguage(lang) {
    i18n.changeLanguage(lang);
    localStorage.setItem("language", lang);
  }

  async function handleResendConfirmation() {
    if (!currentUser?.email) return;

    try {
      setConfirmationSending(true);
      setConfirmationMessage("");
      const res = await requestEmailConfirmation(currentUser.email);
      setConfirmationMessage(
        res?.data?.message ||
          (language === "fr"
            ? "Si ce compte existe, un courriel de confirmation a été envoyé."
            : "If that account exists, a confirmation email has been sent.")
      );
    } catch (err) {
      console.error(err);
      setConfirmationMessage(
        language === "fr"
          ? "Impossible d'envoyer le courriel de confirmation."
          : "Unable to send confirmation email."
      );
    } finally {
      setConfirmationSending(false);
    }
  }

  function goTo(path) {
    setAccountOpen(false);
    setMobileMenuOpen(false);
    navigate(path);
  }

  function handleUpgradeClick() {
    if (effectivePlan === "free") {
      navigate("/pricing?plan=pro&source=shell&intent=execute");
      return;
    }

    navigate("/chat");
  }

  const upgradeLabel =
    effectivePlan !== "free"
      ? t("nav.aiAssistant")
      : language === "fr"
      ? "Passer Pro"
      : "Upgrade";

  return (
    <div className="nb-workspace nb-premium-shell min-h-screen bg-[var(--nb-page)] text-slate-950">
      <a href="#workspace-content" className="nb-skip-link">{language === "fr" ? "Aller au contenu" : "Skip to content"}</a>
      <div className="min-h-screen lg:flex" inert={mobileMenuOpen || undefined}>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-white/10 bg-[var(--nb-navy)] text-white lg:flex">
          <div className="flex h-full flex-col p-5">
            <Link
              to="/dashboard"
              className="group rounded-3xl border border-white/10 bg-white/[0.06] p-4 transition hover:bg-white/[0.09]"
              aria-label="NorthBridgeAI dashboard"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-bold text-slate-950 shadow-sm">
                  NB
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-tight">
                    NorthBridgeAI
                  </p>
                  <p className="truncate text-xs text-white/55">
                    {t("layout.personalWorkspace")}
                  </p>
                </div>
              </div>
            </Link>

            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.05] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-xs font-semibold text-slate-950">
                  {initials.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{displayName}</p>
                  <p className="truncate text-xs text-white/50">
                    {roleLabel || t("common.unknown")}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                {!loadingPlan && (
                  <PlanPill plan={effectivePlan} language={language} dark />
                )}
              </div>
            </div>

            <WorkspaceNavigation groups={navGroups} onNavigate={() => { setAccountOpen(false); setMobileMenuOpen(false); }} onHelp={() => setGuideOpen(true)} />

            <div className="mt-6 space-y-3">
              <Button
                variant="white"
                className="w-full rounded-2xl"
                onClick={handleUpgradeClick}
              >
                {upgradeLabel}
              </Button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-2xl border border-white/10 px-4 py-3 text-left text-sm font-medium text-white/65 transition hover:bg-white/[0.06] hover:text-white"
              >
                {t("nav.logout")}
              </button>
            </div>
          </div>
        </aside>

        <div className="min-h-screen flex-1 lg:pl-72">
          <header className={`${feedbackEnabled ? "top-12" : "top-0"} sticky z-30 border-b border-slate-200/80 bg-[#f5f7fb]/88 backdrop-blur-xl`}>
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:h-16 sm:px-4 md:px-6">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
                aria-label={language === "fr" ? "Ouvrir le menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
              >
                <MenuGlyph />
              </button>

              <WorkspaceLocation groups={navGroups} />

              <Link to="/dashboard" className="min-w-0 lg:hidden">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-950 text-xs font-bold text-white">
                    NB
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-950">
                    NorthBridgeAI
                  </p>
                </div>
              </Link>

              <div className="ml-auto flex items-center gap-3">
                <Button
                  variant={effectivePlan === "premium" ? "secondary" : "primary"}
                  size="sm"
                  className="hidden rounded-2xl md:inline-flex"
                  onClick={handleUpgradeClick}
                >
                  {upgradeLabel}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  className="hidden rounded-2xl md:inline-flex"
                  onClick={() => setGuideOpen(true)}
                >
                  {language === "fr" ? "Guide" : "Guide"}
                </Button>

                <div className="relative hidden md:block" ref={accountRef}>
                  <button
                    type="button"
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    className="flex h-10 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2.5 text-slate-700 shadow-sm transition hover:bg-slate-50"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-950 text-[10px] font-semibold text-white">
                      {initials.toUpperCase()}
                    </span>
                    <span className="hidden max-w-[130px] truncate text-sm font-semibold text-slate-900 xl:block">
                      {displayName}
                    </span>
                    <MenuChevron open={accountOpen} />
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-12 z-50 w-80 rounded-3xl border border-slate-200 bg-white p-3 shadow-[0_22px_70px_rgba(15,23,42,0.14)]"
                    >
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {displayName}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {t("layout.personalWorkspace")}
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          {!loadingPlan && (
                            <PlanPill plan={effectivePlan} language={language} />
                          )}
                          <span className="text-xs capitalize text-slate-500">
                            {roleLabel || t("common.unknown")}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 grid gap-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => goTo("/pricing")}
                          className="rounded-2xl px-4 py-3 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                        >
                          {language === "fr" ? "Tarifs" : "Pricing & Billing"}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => goTo("/profile")}
                          className="rounded-2xl px-4 py-3 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                        >
                          {t("nav.profile")}
                        </button>
                      </div>

                      <div className="mt-2 border-t border-slate-100 pt-3">
                        <SectionLabel>{language === "fr" ? "Langue" : "Language"}</SectionLabel>
                        <div className="mt-2 flex gap-2 px-3">
                          {["en", "fr"].map((lang) => (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => switchLanguage(lang)}
                              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                                i18n.language === lang
                                  ? "bg-slate-950 text-white"
                                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              {lang.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isDevEnvironment && (
                        <div className="mt-3 border-t border-slate-100 px-3 pt-3">
                          <DevPlanSwitcher />
                        </div>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="mt-2 w-full rounded-2xl px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        {t("nav.logout")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {!['/legal/disclosure', '/onboarding'].includes(location.pathname) && (
            <>
              <OnboardingModal />
              <SOPGuideModal
                forceOpen={guideOpen}
                onClose={() => setGuideOpen(false)}
              />
              <FeatureGuidePopover />
            </>
          )}

          <main id="workspace-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4 sm:py-6 md:px-6 lg:py-8">
            {showEmailConfirmationBanner && (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-950 shadow-sm sm:px-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-semibold">
                      {language === "fr"
                        ? "Confirmez votre adresse courriel"
                        : "Confirm your email address"}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-amber-900/80">
                      {language === "fr"
                        ? "Vous pouvez continuer à explorer NorthBridgeAI. La confirmation du courriel est requise pour la facturation et certaines actions protégées."
                        : "You can keep exploring NorthBridgeAI. Email confirmation is required for billing and some protected actions."}
                    </p>
                    {confirmationMessage && (
                      <p className="mt-2 text-sm font-medium text-amber-950">
                        {confirmationMessage}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="shrink-0 rounded-2xl border-amber-300 bg-white"
                    onClick={handleResendConfirmation}
                    disabled={confirmationSending}
                    loading={confirmationSending}
                  >
                    {confirmationSending
                      ? language === "fr"
                        ? "Envoi..."
                        : "Sending..."
                      : language === "fr"
                      ? "Renvoyer le courriel"
                      : "Resend email"}
                  </Button>
                </div>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" />
          <div
            ref={mobileMenuPanelRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label={language === "fr" ? "Menu principal" : "Main menu"}
            className="absolute right-0 top-0 flex h-full w-[84vw] max-w-sm flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-950">
                  {displayName}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {t("layout.personalWorkspace")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                aria-label={language === "fr" ? "Fermer le menu" : "Close menu"}
              >
                <span aria-hidden="true">x</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="mb-6 rounded-3xl bg-slate-50 p-4">
                <div className="mb-3 flex items-center gap-2">
                  {!loadingPlan && (
                    <PlanPill plan={effectivePlan} language={language} />
                  )}
                  <span className="text-xs capitalize text-slate-500">
                    {roleLabel || t("common.unknown")}
                  </span>
                </div>
                <Button
                  variant="primary"
                  className="w-full rounded-2xl"
                  onClick={handleUpgradeClick}
                >
                  {upgradeLabel}
                </Button>
              </div>

              <WorkspaceNavigation groups={navGroups} mobile onNavigate={() => { setAccountOpen(false); setMobileMenuOpen(false); }} onHelp={() => setGuideOpen(true)} />

              <div className="mb-6">
                <SectionLabel>{language === "fr" ? "Langue" : "Language"}</SectionLabel>
                <div className="mt-2 flex gap-2 px-3">
                  {["en", "fr"].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => switchLanguage(lang)}
                      className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                        i18n.language === lang
                          ? "bg-slate-950 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 p-5 space-y-4">
              {isDevEnvironment && <DevPlanSwitcher />}
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                {t("nav.logout")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
