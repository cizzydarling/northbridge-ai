import { expect, test } from "./fixtures";

test("individual routes ignore stale cases and deferred routes never load", async ({ page, request }) => {
  test.setTimeout(600_000);
  const api = "http://127.0.0.1:8010";
  const email = `isolated-${Date.now()}@example.com`;
  const password = "Soft-launch-test-2026";
  expect((await request.post(`${api}/auth/register`, { data: { email, password } })).status()).toBe(200);
  const login = await request.post(`${api}/auth/login`, { form: { username: email, password } });
  expect(login.status()).toBe(200);
  const session = await login.json();
  const headers = { Authorization: `Bearer ${session.access_token}` };
  const requirements = await (await request.get(`${api}/disclosures/requirements`)).json();
  for (const item of requirements.required_disclosures) {
    expect((await request.post(`${api}/disclosures/accept`, { headers, data: {
      disclosure_type: item.disclosure_type,
      disclosure_version: item.disclosure_version,
      accepted_text_snapshot: item.accepted_text_snapshot,
    } })).status()).toBe(200);
  }
  expect((await request.put(`${api}/profiles/me`, { headers, data: {
    first_name: "Individual", last_name: "Launch", nationality: "France", current_country: "France",
    current_city: "Paris", marital_status: "single", preferred_language: "en", age: 28,
    education: "bachelor", english_language_score: 9, language_score: 9, experience_years: 3,
    occupation: "Administrative officer", noc_code: "13100", preferred_province: "Ontario",
  } })).status()).toBe(200);
  await page.addInitScript(({ session }) => {
    localStorage.setItem("token", session.access_token);
    localStorage.setItem("current_user", JSON.stringify(session.user));
    localStorage.setItem("user", JSON.stringify(session.user));
    localStorage.setItem("nbai_active_application_case_id", "777");
    localStorage.setItem("language", "en");
  }, { session });
  const requests = [];
  let preparationWrites = 0;
  page.on("request", req => { if(new URL(req.url()).pathname === "/self/workspace" && req.method() === "POST") preparationWrites++; });
  const errors = [];
  page.on("request", (req) => { if (req.url().startsWith(api)) requests.push(req.url()); });
  page.on("pageerror", (error) => errors.push(error.message));
  const failures = [];
  let verifiedContext;
  let verifiedStrategy;
  let overviewRequests = [];
  const documentStrategy = page.waitForResponse(res => res.url().startsWith(`${api}/self/strategy?`) && res.status() === 200);
  page.on("response", (res) => { if (res.url().startsWith(api) && res.status() >= 500) failures.push(res.url()); });
  const dashboardContext = page.waitForResponse(res =>
    new URL(res.url()).pathname === "/application-cases/context" && res.status() === 200);
  for (const path of ["/dashboard", "/strategy", "/strategy/simulator", "/forms", "/self/application", "/documents"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    // Exercise the real backend and the contained planning views.
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 120_000 });
    await expect(page.locator('a[href^="/clients"]')).toHaveCount(0);
    // Read the real body before navigation can discard its CDP resource. A
    // detached async listener must not outlive the request it is verifying.
    if (path === "/dashboard") {
      verifiedContext = await (await dashboardContext).json();
      overviewRequests = requests.slice();
      expect(overviewRequests.some(url => url.includes("/self/strategy"))).toBe(false);
      await expect(page.locator('.premium-case-hero')).toContainText('Planning workspace #' + verifiedContext.case_id);
      await expect(page.locator('.premium-case-hero h2')).toHaveText(verifiedContext.case.case_title || 'Permanent residence');
      await expect(page.getByText('Best pathway', {exact:true})).toHaveCount(0);
      await expect(page.getByText('pathways detected', {exact:false})).toHaveCount(0);
    }
    if (path === "/documents") verifiedStrategy = await (await documentStrategy).json();
  }
  expect(preparationWrites).toBe(0);
  expect(verifiedStrategy).toBeTruthy();
  // Preserve the real contained Documents response; Overview never needs it.
  await page.route("**/self/strategy?**", route => route.fulfill({json:verifiedStrategy}));
  expect(verifiedContext.case.owner_user_id).toBe(session.user.id);
  expect(verifiedContext.case_id).toBe(verifiedContext.case.id);
  expect(verifiedContext.case_id).not.toBe(777);
  for (const path of ["/clients", "/clients/1", "/clients/1/profile", "/clients/1/strategy",
    "/clients/1/simulations", "/clients/1/documents", "/clients/1/matters"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Welcome back, Individual.", exact: true })).toBeVisible();
  }
  expect(requests.some((url) => /\/clients|\/client-/.test(url))).toBe(false);
  // Owned server-resolved case IDs are valid; the stale browser ID must never be used.
  expect(requests.some((url) => new URL(url).searchParams.get("case_id") === "777")).toBe(false);
  expect(requests.some((url) => url.includes("/self/strategy"))).toBe(true);
  expect(overviewRequests.some(url => url.includes("/self/strategy"))).toBe(false);
  expect(requests.some((url) => new URL(url).pathname === "/application-cases/context")).toBe(true);
  expect(failures).toEqual([]);
  expect(errors).toEqual([]);

  // The contained Strategy page must not request analytical results, even on
  // an event left over from the previous release.
  await page.unroute("**/self/strategy?**");
  let analyticalRequests = 0;
  await page.route("**/self/strategy?**", (route) => {
    analyticalRequests += 1;
    return route.fulfill({ status: 503, json: { detail: "Synthetic strategy failure" } });
  });
  await page.goto("/strategy");
  await expect(page.getByRole("link", { name: "Open the Government of Canada calculator" })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("nbai-strategy-refresh")));
  await page.waitForLoadState("networkidle");
  expect(analyticalRequests).toBe(0);
  await expect(page.getByText("Synthetic strategy failure", { exact: true })).toHaveCount(0);
});
