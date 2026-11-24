import { test, expect } from "./fixtures";
const api = "http://127.0.0.1:8010";
const contract = {
  version: "pro-30d-v2", approved: true, status: "approved_for_configured_pilot",
  seller: "Synthetic Seller", address: "Synthetic address", tax_behavior: "exclusive",
  en: "CAD 39 every 30 days. Preparation drafts, review and DOCX. Deterministic CRS requires sufficient evidence and is not an official IRCC result.",
  fr: "39 CAD tous les 30 jours. Brouillons, révision et DOCX. Une estimation déterministe du SCG exige des preuves suffisantes et ne constitue pas un résultat officiel d’IRCC.",
};
async function setup(page, request, language, eligible) {
  const email = `pilot-${language}-${Date.now()}@example.com`, password = "Synthetic-Pilot-2026!";
  expect((await request.post(api + "/auth/register", { data: { email, password } })).ok()).toBeTruthy();
  const session = await (await request.post(api + "/auth/login", { form: { username: email, password } })).json();
  const headers = { Authorization: `Bearer ${session.access_token}` };
  const requirements = await (await request.get(api + "/disclosures/requirements")).json();
  for (const d of requirements.required_disclosures) expect((await request.post(api + "/disclosures/accept", { headers, data: d })).ok()).toBeTruthy();
  expect((await request.put(api + "/profiles/me", { headers, data: { first_name: "Synthetic", last_name: "Pilot", nationality: "France", current_country: "France", current_city: "Paris", marital_status: "single", age: 28, education: "bachelor", experience_years: 3, occupation: "Administrative officer", noc_code: "13100", preferred_province: "Ontario" } })).ok()).toBeTruthy();
  await page.addInitScript(({ session, language }) => {
    localStorage.setItem("token", session.access_token);
    localStorage.setItem("current_user", JSON.stringify(session.user)); localStorage.setItem("user", JSON.stringify(session.user));
    localStorage.setItem("language", language); localStorage.setItem("i18nextLng", language);
    localStorage.setItem("nbai_sop_guide_seen_v1", "true");
  }, { session, language });
  await page.route("**/billing/me", r => r.fulfill({ json: { ...session.user, pilot_checkout_eligible: eligible } }));
  await page.route("**/billing/plans", r => r.fulfill({ json: { checkout_available: true, available_plans: ["free", "pro", "premium"], commercial_terms: contract } }));
  await page.setViewportSize({ width: language === "fr" ? 390 : 320, height: 844 });
  return { session, headers };
}
for (const language of ["en", "fr"]) {
  test(`Pro pilot explicit ${language} recurring consent and owned payload`, async ({ page, request }) => {
    await setup(page, request, language, true);
    let sent;
    await page.route("**/billing/create-checkout-session", r => { sent = r.request().postDataJSON(); return r.fulfill({ json: { url: "http://127.0.0.1:4173/pricing?cancelled=true" } }); });
    await page.goto("/pricing");
    const consent = page.getByRole("checkbox", { name: language === "fr" ? /J’accepte les conditions Pro/ : /I accept the displayed Pro terms/ });
    await expect(consent).toBeVisible(); await expect(consent).not.toBeChecked();
    await expect(page.getByText("pro-30d-v2", { exact: false }).first()).toBeVisible();
    await expect(page.locator("article").filter({ has: page.getByRole("heading", { name: "Premium", exact: true }) })).toContainText(language === "fr" ? "Indisponible" : "Unavailable");
    await expect(page.getByRole("button", { name: language === "fr" ? "Choisir Pro" : "Choose Pro", exact: true })).toHaveCount(0);
    await consent.check();
    const choices = page.getByRole("button", { name: language === "fr" ? "Choisir Pro" : "Choose Pro", exact: true });
    await expect(choices).toHaveCount(2);
    const action = page.locator("article").filter({ has: page.getByRole("heading", { name: "Pro", exact: true }) })
      .getByRole("button", { name: language === "fr" ? "Choisir Pro" : "Choose Pro", exact: true });
    await expect(action).toBeEnabled();
    const response = page.waitForResponse(r => r.url() === api + "/billing/create-checkout-session").then(value => value, () => null);
    try { await action.click(); expect((await response)?.status()).toBe(200); }
    finally { await response; }
    expect(sent).toEqual({ plan: "individual_pro", recurring_consent: true, terms_version: contract.version, language });
    await page.waitForURL("**/pricing?cancelled=true");
    await expect(consent).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await expect(page.getByRole("button", { name: language === "fr" ? "Choisir Premium" : "Choose Premium", exact: true })).toHaveCount(0);
  });
  test(`Pro pilot ${language} nonparticipant cannot start purchase`, async ({ page, request }) => {
    await setup(page, request, language, false);
    let writes = 0;
    await page.route("**/billing/create-checkout-session", r => { writes++; return r.abort(); });
    await page.goto("/pricing");
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByTestId("beta-checkout-disabled").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "billing@northbridgeia.com", exact: true })).toBeVisible();
    expect(writes).toBe(0);
  });
  test(`Pro subscriber ${language} cancellation and payment management`, async ({ page, request }) => {
    const { session, headers } = await setup(page, request, language, false);
    const access = { ...(await (await request.get(api + "/billing/access", { headers })).json()), plan: "pro", is_pro: true, is_premium: false, is_free: false };
    let canceling = false, portalCalls = 0, cancelCalls = 0;
    const status = () => ({ ...session.user, plan: "pro", raw_plan: "individual_pro", subscription_status: canceling ? "canceling" : "active", stripe_subscription_id: "sub_synthetic", stripe_customer_id: "cus_synthetic", subscription_current_period_end: "2030-01-31T00:00:00Z", subscription_cancel_at_period_end: canceling, pilot_checkout_eligible: false });
    const bootstrap = await (await request.get(api + "/app/bootstrap", { headers })).json();
    await page.route("**/app/bootstrap", r => r.fulfill({ json: { ...bootstrap, user: status(), access } }));
    await page.route("**/auth/me", r => r.fulfill({ json: status() }));
    await page.route("**/billing/access", r => r.fulfill({ json: access }));
    await page.route("**/billing/me", r => r.fulfill({ json: status() }));
    await page.route("**/billing/cancel-subscription", r => { cancelCalls++; canceling = true; return r.fulfill({ json: { email_status: "not_sent" } }); });
    await page.route("**/billing/create-portal-session", r => { portalCalls++; return r.fulfill({ json: { url: "http://127.0.0.1:4173/pricing?portal=test" } }); });
    await page.goto("/pricing");
    page.on("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: language === "fr" ? "Annuler l'abonnement" : "Cancel subscription", exact: true }).click();
    await expect(page.getByText(language === "fr" ? "Annulation programmée. Le courriel de confirmation est indisponible. Vérifiez la date de fin d’accès affichée." : "Cancellation scheduled. Email confirmation is unavailable. Check the access end date shown here.", { exact: true })).toBeVisible();
    expect(cancelCalls).toBe(1);
    await page.getByRole("button", { name: language === "fr" ? "Gérer ma facturation" : "Manage billing", exact: true }).click();
    await expect(page).toHaveURL(/portal=test/);
    expect(portalCalls).toBe(1);
  });
  test(`Pro terms ${language} are available while signed out`, async ({ page }) => {
    await page.addInitScript(language => { localStorage.setItem("language", language); localStorage.setItem("i18nextLng", language); }, language);
    await page.route("**/billing/plans", r => r.fulfill({ json: { checkout_available: false, commercial_terms: { ...contract, approved: false } } }));
    await page.goto("/terms#pro-subscription");
    const section = page.locator("#pro-subscription");
    await expect(section).toContainText(language === "fr" ? "39 CAD tous les 30 jours" : "CAD 39 every 30 days");
    await expect(section).toContainText(language === "fr" ? "Projet non approuvé" : "Unapproved draft");
    await expect(section.getByRole("link", { name: "billing@northbridgeia.com" })).toHaveAttribute("href", "mailto:billing@northbridgeia.com");
  });
}

for (const language of ["en", "fr"]) {
  test(`Versioned Pro agreement ${language} does not substitute another version`, async ({ page }) => {
    await page.addInitScript(language => { localStorage.setItem("language", language); localStorage.setItem("i18nextLng", language); }, language);
    await page.route("**/billing/plans", r => r.fulfill({ json: { checkout_available: false, commercial_terms: contract } }));
    await page.goto("/terms?billing_terms=unavailable-version#pro-subscription");
    const section = page.locator("#pro-subscription");
    await expect(section).toContainText(language === "fr" ? "Cette version des conditions est indisponible" : "This terms version is unavailable");
    await expect(section.getByRole("button", { name: language === "fr" ? "Imprimer ou enregistrer une copie" : "Print or save a copy" })).toBeVisible();
    await expect(section).not.toContainText(contract[language]);
  });
}
