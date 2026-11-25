import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
const api = 'http://127.0.0.1:8010';
const evidence = path.resolve(process.env.NBAI_E2E_EVIDENCE_DIR || '../docs/commercial-experience-v2/sprint-3.1/screenshots');
async function complete(request, a, language) {
  const exam = language === 'fr' ? {
    language: 'fr',
    exam: 'tcf_canada',
    edition: 'tcf_canada',
    raw_scores: {
      listening: 523,
      reading: 524,
      writing: 14,
      speaking: 14
    }
  } : {
    language: 'en',
    exam: 'ielts_general',
    edition: 'general_training_original',
    raw_scores: {
      listening: 8,
      reading: 7,
      writing: 7,
      speaking: 7
    }
  };
  const created = await request.post(api + '/language-assessments', {
    headers: a.headers,
    data: {
      ...exam,
      test_date: new Date().toISOString().slice(0, 10)
    }
  });
  expect(created.status()).toBe(201);
  expect((await request.put(api + '/language-assessments/current/' + language, {
    headers: a.headers,
    data: {
      assessment_id: (await created.json()).id
    }
  })).ok()).toBe(true);
  const context = await (await request.get(api + '/application-cases/context', {
    headers: a.headers
  })).json();
  const url = api + `/preparation/cases/${context.case_id}/crs-inputs`,
    saved = await (await request.get(url, {
      headers: a.headers
    })).json();
  const facts = {
    age: 29,
    education: 'master',
    education_evidence_current: true,
    spouse_status: 'none',
    first_language: language,
    no_second_language_test: true,
    canadian_work_years: 0,
    foreign_work_years: 3,
    foreign_work_qualified: true,
    certificate_of_qualification: false,
    provincial_nomination: false,
    canadian_education: 'none',
    sibling_in_canada: false,
    additional_evidence_qualified: true,
    has_qualifying_offer: false
  };
  expect((await request.put(url, {
    headers: a.headers,
    data: {
      revision: saved.revision,
      facts
    }
  })).ok()).toBe(true);
  return {
    url,
    facts,
    context,
    snapshot: await (await request.get(url, {
      headers: a.headers
    })).json()
  };
}
async function ready(page) {
  await expect(page.locator('.assessment-context')).toBeVisible();
}
async function shot(page, name) {
  fs.mkdirSync(evidence, {
    recursive: true
  });
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({
    path: path.join(evidence, name + '.png'),
    fullPage: true
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
for (const lang of ['en', 'fr']) for (const width of [390, 768, 1440]) test(`connected assessment ${lang} ${width}: criteria, CRS, scenarios, NOC and preparation`, async ({
  page,
  request
}, info) => {
  test.setTimeout(240000);
  const a = await commandAccount(request, 'assess-' + lang + width);
  await commandLogin(page, a.session, lang);
  await page.setViewportSize({
    width,
    height: width === 390 ? 844 : 1000
  });
  const calls = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) calls.push({
      method: r.method(),
      path: new URL(r.url()).pathname
    });
  });
  const start = Date.now();
  await page.goto('/strategy?source=acceptance#assess-my-options');
  await ready(page);
  await page.waitForLoadState('networkidle');
  const initial = {
    readyMs: Date.now() - start,
    calls: [...calls]
  };
  expect(initial.calls.filter(c => c.path === '/assessments/crs')).toHaveLength(0);
  await shot(page, `${lang}-${width}-overview-incomplete`);
  const tabs = page.getByRole('navigation', {
    name: lang === 'fr' ? 'Sections de l’évaluation' : 'Assessment sections'
  });
  await expect(page.getByRole('heading', {
    level: 1
  })).toHaveCount(1);
  await info.attach('assessment-accessibility-tree', {
    body: await page.locator('main').ariaSnapshot(),
    contentType: 'text/plain'
  });
  const unnamed = await page.locator('.assessment-workspace').evaluate(root => [...root.querySelectorAll('button,a')].filter(node => node.getClientRects().length && !node.textContent.trim() && !node.getAttribute('aria-label')).length);
  expect(unnamed).toBe(0);
  if (width < 1024) {
    await page.getByRole('button', {
      name: lang === 'fr' ? 'Ouvrir le menu' : 'Open menu',
      exact: true
    }).click();
    await expect(page.locator('.nb-shell-navigation:visible .nb-nav-parent-row>a')).toHaveCount(7);
    await shot(page, `${lang}-${width}-navigation`);
    await page.keyboard.press('Escape');
  }
  await expect(tabs.getByRole('link')).toHaveCount(7);
  await tabs.getByRole('link').nth(1).click();
  await expect(page.locator('#program-references')).toContainText(lang === 'fr' ? 'Ouverture non vérifiée' : 'Intake availability unverified');
  await shot(page, `${lang}-${width}-eligibility`);
  await tabs.getByRole('link').nth(4).click();
  await shot(page, `${lang}-${width}-pathways`);
  await tabs.getByRole('link').nth(3).click();
  const nocResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/noc/suggest');
  await page.getByRole('button', {
    name: lang === 'fr' ? 'Suggérer une CNP à partir de ma profession' : 'Suggest a NOC from my occupation',
    exact: true
  }).click();
  const noc = await (await nocResponse).json();
  await expect(page.locator('.assessment-action h3')).toContainText(noc.suggested_title);
  await expect(page.getByTestId('noc-match-qualification')).toBeVisible();
  await shot(page, `${lang}-${width}-noc`);
  const saved = await complete(request, a, lang);
  await page.evaluate(() => window.dispatchEvent(new Event('nbai-workspace-data-updated')));
  await ready(page);
  await tabs.getByRole('link').nth(2).click();
  const review = page.waitForResponse(r => r.url() === api + '/assessments/crs' && r.request().method() === 'POST');
  await page.getByRole('button', {
    name: /^(Calculate from my evidence|Compare hypothetical changes|Calculer avec mes preuves|Comparer les changements hypothétiques)$/,
    exact: true
  }).click();
  expect((await (await review).json()).baseline.score).toBe(lang === 'fr' ? 494 : 469);
  await expect(page.locator('.assessment-score-table').first()).toContainText(lang === 'fr' ? '494' : '469');
  await shot(page, `${lang}-${width}-crs`);
  const breakdown = page.getByText(lang === 'fr' ? 'Voir le détail des facteurs' : 'View factor breakdown', {
    exact: true
  });
  await breakdown.click();
  await expect(page.locator('.assessment-score-table').nth(1).getByRole('row')).toHaveCount(18);
  await shot(page, `${lang}-${width}-factor-breakdown`);
  await breakdown.click();
  await tabs.getByRole('link').first().click();
  await expect(page.locator('.assessment-content')).toContainText(`${lang === 'fr' ? 494 : 469} / 1270`);
  await shot(page, `${lang}-${width}-overview-complete`);
  await tabs.getByRole('link').nth(5).click();
  await page.getByText(lang==='fr'?'Modifier les hypothèses':'Change hypothetical assumptions',{exact:true}).click();
  await page.getByLabel(lang === 'fr' ? 'Âge du scénario (facultatif)' : 'Scenario age (optional)', {
    exact: true
  }).fill('30');
  const simulation = page.waitForResponse(r => r.url() === api + '/assessments/crs' && r.request().method() === 'POST');
  await page.getByRole('button', {
    name: /^(Calculate from my evidence|Compare hypothetical changes|Calculer avec mes preuves|Comparer les changements hypothétiques)$/,
    exact: true
  }).click();
  const compared = await (await simulation).json();
  expect(compared.score_difference).toBe(-5);
  expect(compared.writes).toBe(false);
  await shot(page, `${lang}-${width}-simulation`);
  await page.getByText(lang==='fr'?'Modifier les hypothèses':'Change hypothetical assumptions',{exact:true}).click();
  const skills = page.locator('.assessment-scenario-inputs input[min="1"]');
  for (const field of await skills.all()) await field.fill('10');
  const assumed = page.waitForResponse(r => r.url() === api + '/assessments/crs' && r.request().method() === 'POST');
  await page.getByRole('button', {
    name: /^(Calculate from my evidence|Compare hypothetical changes|Calculer avec mes preuves|Comparer les changements hypothétiques)$/,
    exact: true
  }).click();
  const assumption = await (await assumed).json();
  expect(assumption.baseline.score).toBe(lang === 'fr' ? 494 : 469);
  expect(assumption.scenario.evidence_status).toBe('hypothetical_not_actual_evidence');
  expect(await (await request.get(saved.url, {
    headers: a.headers
  })).json()).toEqual(saved.snapshot);
  await tabs.getByRole('link').nth(6).click();
  await page.getByRole('button', {
    name: lang === 'fr' ? 'Charger les renseignements de stratégie' : 'Load existing strategy information',
    exact: true
  }).click();
  await expect(page.locator('.strategy-service-output')).toContainText(lang === 'fr' ? 'Renseignements de préparation disponibles' : 'Available planning information');
  await shot(page, `${lang}-${width}-strategy`);
  const preparationLinks=page.locator('.assessment-content a[href^="/forms?case_id="]');
  expect(await preparationLinks.count()).toBeGreaterThan(0);
  for(const link of await preparationLinks.all())await expect(link).toHaveAttribute('href', '/forms?case_id=' + saved.context.case_id);
  await page.goBack();
  await expect(tabs.getByRole('link').nth(5)).toHaveAttribute('aria-current', 'page');
  expect(new URL(page.url()).searchParams.get('source')).toBe('acceptance');
  await info.attach('initial-performance', {
    body: JSON.stringify(initial),
    contentType: 'application/json'
  });
  expect((await request.get(api + `/preparation/cases/${saved.context.case_id}/crs-scenarios`, {
    headers: a.headers
  })).status()).toBe(403);
});
test('assessment invalidates profile, language, case, account and delayed calculation on logout', async ({
  page,
  request
}) => {
  test.setTimeout(180000);
  const a = await commandAccount(request, 'assessment-isolation-a'),
    b = await commandAccount(request, 'assessment-isolation-b');
  await complete(request, a, 'en');
  await commandLogin(page, a.session);
  await page.goto('/strategy#assess-my-options');
  await ready(page);
  expect((await request.patch(api + '/profiles/me', {
    headers: a.headers,
    data: {
      occupation: 'UPDATED OCCUPATION'
    }
  })).ok()).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('nbai-workspace-data-updated')));
  await expect(page.locator('.assessment-content')).toContainText('UPDATED OCCUPATION');
  const caseResponse = await request.post(api + '/application-cases', {
    headers: a.headers,
    data: {
      application_type: 'study_permit',
      case_title: 'Synthetic study objective'
    }
  });
  expect(caseResponse.ok()).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('nbai-active-case-updated')));
  await expect(page.locator('.assessment-context')).toContainText('Synthetic study objective');
  await expect(page.locator('.assessment-content')).toContainText('Express Entry ranking is optional');
  await shot(page, 'study-objective');
  await page.evaluate(session => {
    localStorage.setItem('token', session.access_token);
    localStorage.setItem('current_user', JSON.stringify(session.user));
    localStorage.setItem('user', JSON.stringify(session.user));
    window.dispatchEvent(new Event('nbai-bootstrap-refresh'));
  }, b.session);
  await ready(page);
  await expect(page.locator('.assessment-content')).not.toContainText('UPDATED OCCUPATION');
  await expect(page.locator('.assessment-context')).not.toContainText('Synthetic study objective');
  await page.goto('/strategy?assessment=crs#assess-my-options');
  await ready(page);
  let release, entered;
  const gate = new Promise(r => {
      release = r;
    }),
    started = new Promise(r => {
      entered = r;
    });
  await page.route('**/assessments/crs', async route => {
    const response = await route.fetch();
    entered();
    await gate;
    await route.fulfill({
      response
    });
  });
  try {
    await page.getByRole('button', {
      name: /^(Calculate from my evidence|Compare hypothetical changes)$/,
      exact: true
    }).click();
    await started;
    await page.getByRole('button', {
      name: 'Log out',
      exact: true
    }).click();
    release();
    await expect(page).toHaveURL(/\/auth$/);
    await expect(page.locator('.assessment-score-table')).toHaveCount(0);
  } finally {
    release();
    await page.unrouteAll({
      behavior: 'wait'
    });
  }
});
test('newer assessment wins; case and language changes discard old results', async ({
  page,
  request
}) => {
  test.setTimeout(180000);
  const a = await commandAccount(request, 'assessment-concurrency');
  await complete(request, a, 'en');
  await commandLogin(page, a.session);
  await page.goto('/strategy?assessment=simulations#assess-my-options');
  await ready(page);
  let release,
    entered,
    first = true;
  const held = new Promise(r => {
      release = r;
    }),
    started = new Promise(r => {
      entered = r;
    });
  await page.route('**/assessments/crs', async route => {
    if (!first) return route.continue();
    first = false;
    const response = await route.fetch();
    entered();
    await held;
    await route.fulfill({
      response
    });
  });
  try {
    await page.getByRole('button', {
      name: /^(Calculate from my evidence|Compare hypothetical changes)$/,
      exact: true
    }).click();
    await started;
    await page.getByLabel('Scenario age (optional)', {
      exact: true
    }).fill('30');
    await page.getByRole('button', {
      name: /^(Calculate from my evidence|Compare hypothetical changes)$/,
      exact: true
    }).click();
    await expect(page.locator('.assessment-score-table').first()).toContainText('464');
    release();
    await expect(page.locator('.assessment-score-table').first()).toContainText('464');
    const evidence = await (await request.get(api + '/language-assessments', {
      headers: a.headers
    })).json();
    expect((await request.put(api + '/language-assessments/current/en', {
      headers: a.headers,
      data: {
        assessment_id: null
      }
    })).ok()).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event('nbai-workspace-data-updated')));
    await ready(page);
    await expect(page.locator('.assessment-score-table')).toHaveCount(0);
    const reviewed = page.waitForResponse(r => r.url() === api + '/assessments/crs' && r.request().method() === 'POST');
    await page.getByRole('button', {
      name: /^(Calculate from my evidence|Compare hypothetical changes)$/,
      exact: true
    }).click();
    expect((await (await reviewed).json()).baseline.score).toBeNull();
    expect(evidence.selected.en).not.toBeNull();
    for (const title of ['Rapid A', 'Rapid B']) expect((await request.post(api + '/application-cases', {
      headers: a.headers,
      data: {
        application_type: 'work_permit',
        case_title: title
      }
    })).ok()).toBe(true);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('nbai-active-case-updated'));
      window.dispatchEvent(new Event('nbai-active-case-updated'));
    });
    await expect(page.locator('.assessment-context')).toContainText('Rapid B');
    await expect(page.locator('.assessment-score-table')).toHaveCount(0);
  } finally {
    release();
    await page.unrouteAll({
      behavior: 'wait'
    });
  }
});
test('existing paid fixtures retain access gates without enabling persistent scenarios or Checkout', async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'assessment-entitlements');
  await commandLogin(page, a.session);
  await page.goto('/strategy#assess-my-options');
  await ready(page);
  const context = await (await request.get(api + '/application-cases/context', {
    headers: a.headers
  })).json();
  for (const plan of ['individual_pro', 'individual_premium', 'free']) {
    if (plan !== 'free') expect((await request.post(api + '/_test/sprint2-access', {
      headers: a.headers,
      data: {
        plan: 'individual_pro',
        admin: false
      }
    })).ok()).toBe(true);
    expect((await request.post(api + '/billing/dev/set-plan', {
      headers: a.headers,
      data: {
        plan,
        subscription_status: plan === 'free' ? null : 'active'
      }
    })).ok()).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event('nbai-bootstrap-refresh')));
    await ready(page);
    await expect(page.locator('.assessment-tabs a')).toHaveCount(7);
    expect((await request.get(api + `/preparation/cases/${context.case_id}/crs-scenarios`, {
      headers: a.headers
    })).status()).toBe(403);
    await shot(page, 'entitlement-' + plan);
  }
});
test('35 dashboard samples retain eight requests and assessment tabs do not reload owned context', async ({
  page,
  request
}, info) => {
  test.setTimeout(240000);
  const a = await commandAccount(request, 'assessment-performance');
  await commandLogin(page, a.session);
  const samples = [];
  let calls = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) calls.push({
      path: new URL(r.url()).pathname,
      method: r.method()
    });
  });
  for (let i = 0; i < 35; i++) {
    calls = [];
    const start = Date.now();
    await page.goto('/dashboard');
    await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state', 'ready');
    await page.waitForLoadState('networkidle');
    samples.push({
      readyMs: Date.now() - start,
      calls: [...calls]
    });
    expect(calls.length).toBe(8);
    expect(calls.filter(c => c.path === '/profiles/me')).toHaveLength(1);
  }
  calls = [];
  const start = Date.now();
  await page.goto('/strategy#assess-my-options');
  await ready(page);
  await page.waitForLoadState('networkidle');
  const initial = {
    readyMs: Date.now() - start,
    calls: [...calls]
  };
  calls = [];
  await page.locator('.assessment-tabs a').nth(3).click();
  await page.locator('.assessment-tabs a').nth(6).click();
  await page.locator('.assessment-tabs a').first().click();
  expect(calls.filter(c => c.path === '/application-cases/context')).toHaveLength(0);
  const result = {
    dashboard: samples,
    assessment: initial,
    tabReads: calls
  };
  const folder = path.resolve('../docs/commercial-experience-v2/sprint-4');
  fs.mkdirSync(folder, {
    recursive: true
  });
  fs.writeFileSync(path.join(folder, 'performance.json'), JSON.stringify(result, null, 2));
  await info.attach('performance', {
    body: JSON.stringify(result),
    contentType: 'application/json'
  });
});
