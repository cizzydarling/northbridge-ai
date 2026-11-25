import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
import fs from 'node:fs';
import path from 'node:path';
const api = 'http://127.0.0.1:8010',
  folder = path.resolve('../docs/commercial-experience-v2/sprint-3.1/screenshots');
async function seed(request, suffix, lang = 'en') {
  const a = await commandAccount(request, 'refine-' + suffix);
  const exam = lang === 'en' ? {
    language: 'en',
    exam: 'ielts_general',
    edition: 'general_training_original',
    raw_scores: {
      listening: 8,
      reading: 7,
      writing: 7,
      speaking: 7
    }
  } : {
    language: 'fr',
    exam: 'tcf_canada',
    edition: 'tcf_canada',
    raw_scores: {
      listening: 523,
      reading: 524,
      writing: 14,
      speaking: 14
    }
  };
  const record = await request.post(api + '/language-assessments', {
    headers: a.headers,
    data: {
      ...exam,
      test_date: new Date().toISOString().slice(0, 10)
    }
  });
  expect(record.status()).toBe(201);
  expect((await request.put(api + '/language-assessments/current/' + lang, {
    headers: a.headers,
    data: {
      assessment_id: (await record.json()).id
    }
  })).ok()).toBe(true);
  const context = await (await request.get(api + '/application-cases/context', {
      headers: a.headers
    })).json(),
    url = api + `/preparation/cases/${context.case_id}/crs-inputs`,
    before = await (await request.get(url, {
      headers: a.headers
    })).json();
  const facts = {
    age: 29,
    education: 'master',
    education_evidence_current: true,
    spouse_status: 'none',
    first_language: lang,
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
      revision: before.revision,
      facts
    }
  })).ok()).toBe(true);
  return {
    ...a,
    url,
    context,
    saved: await (await request.get(url, {
      headers: a.headers
    })).json()
  };
}
async function capture(page, name) {
  fs.mkdirSync(folder, {
    recursive: true
  });
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({
    path: path.join(folder, name + '.png'),
    fullPage: true
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
const calculate = page => page.getByRole('button', {
  name: /^(Calculate from my evidence|Calculer avec mes preuves)$/
});
test('Sprint 3.1 duty evidence stays distinct from a job description and unavailable profile', async ({
  page,
  request
}) => {
  const a = await seed(request, 'duties');
  expect((await request.patch(api + '/profiles/me', {
    headers: a.headers,
    data: {
      job_duties: null,
      job_description: 'SYNTHETIC generic job description'
    }
  })).ok()).toBe(true);
  await commandLogin(page, a.session);
  await page.goto('/strategy?assessment=noc#assess-my-options');
  await expect(page.locator('.assessment-context')).toBeVisible();
  await expect(page.locator('.assessment-content')).toContainText('Duties not added');
  await expect(page.getByRole('heading', {
    name: 'Recorded job description',
    exact: true
  })).toBeVisible();
  await expect(page.locator('.assessment-content')).toContainText('SYNTHETIC generic job description');
  await capture(page, 'duties-and-description');
  await page.route('**/profiles/me', route => route.fulfill({
    status: 503,
    json: {
      detail: 'Synthetic source unavailable'
    }
  }));
  await page.evaluate(() => window.dispatchEvent(new Event('nbai-workspace-data-updated')));
  await expect(page.locator('.assessment-content')).toContainText('Duties unavailable because the profile could not be loaded.');
  await expect(page.locator('.assessment-content')).not.toContainText('Duties not added');
  await page.locator('.assessment-tabs a').last().click();
  await expect(page.locator('.strategy-insights')).toContainText('Unavailable');
  await expect(page.locator('.strategy-insights')).not.toContainText('Not added');
  expect((await (await request.get(api + '/profiles/me', {
    headers: a.headers
  })).json()).noc_code).toBe('13100');
});
for (const lang of ['en', 'fr']) for (const width of [390, 1440]) test(`Sprint 3.1 commercial intelligence ${lang} ${width}`, async ({
  page,
  request
}, info) => {
  test.setTimeout(180000);
  const a = await seed(request, lang + width, lang);
  await commandLogin(page, a.session, lang);
  await page.setViewportSize({
    width,
    height: width === 390 ? 844 : 1000
  });
  let reads = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) reads.push(new URL(r.url()).pathname);
  });
  await page.goto('/strategy#assess-my-options');
  await expect(page.locator('.assessment-context')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(reads.length).toBe(6);
  await expect(page.locator('.evidence-reconciliation')).toContainText('28');
  await expect(page.locator('.evidence-reconciliation')).toContainText('29');
  await capture(page, `${lang}-${width}-conflicting-evidence`);
  await page.locator('.evidence-reconciliation a').last().click();
  await expect(page.locator('#crs-declarations')).toHaveAttribute('open', '');
  await page.locator('.assessment-tabs a').nth(2).click();
  const response = page.waitForResponse(r => r.url() === api + '/assessments/crs');
  await calculate(page).click();
  const data = await (await response).json();
  expect(data.baseline.score).toBe(lang === 'en' ? 469 : 494);
  expect(data.baseline.input_evidence.facts.age).toBe(29);
  expect(data.baseline.input_evidence.origins.education).toBe('crs_declaration');
  await expect(page.locator('.crs-total')).toContainText(lang === 'en' ? '469' : '494');
  await expect(page.locator('.crs-total')).toContainText('1270');
  await expect(page.locator('.crs-contributions')).toContainText(lang === 'fr' ? 'pas une progression' : 'not progress');
  const sizes = await page.locator('.crs-bar>span').evaluateAll(nodes => nodes.map(node => parseFloat(node.style.width)));
  expect(sizes.reduce((sum, n) => sum + n, 0)).toBeCloseTo(100, 3);
  await capture(page, `${lang}-${width}-crs`);
  await page.locator('.assessment-tabs a').nth(5).click();
  await page.getByText(lang === 'fr' ? 'Modifier les hypothèses' : 'Change hypothetical assumptions', {
    exact: true
  }).click();
  await page.getByLabel(lang === 'fr' ? 'Âge du scénario (facultatif)' : 'Scenario age (optional)', {
    exact: true
  }).fill('30');
  const compared = page.waitForResponse(r => r.url() === api + '/assessments/crs');
  await page.getByRole('button', {
    name: /^(Compare hypothetical changes|Comparer les changements hypothétiques)$/
  }).click();
  expect((await (await compared).json()).score_difference).toBe(-5);
  await expect(page.locator('.crs-scenario-total')).toContainText('-5');
  await capture(page, `${lang}-${width}-simulation`);
  expect(await (await request.get(a.url, {
    headers: a.headers
  })).json()).toEqual(a.saved);
  expect((await (await request.get(api + '/profiles/me', {
    headers: a.headers
  })).json()).age).toBe(28);
  await page.locator('.assessment-tabs a').nth(4).click();
  const region = page.locator('#program-references');
  await expect(region.locator('article').first()).toBeVisible();
  expect(await region.locator('article').count()).toBeLessThanOrEqual(6);
  await region.getByRole('combobox', {
    name: lang === 'fr' ? 'Lieu d’établissement' : 'Settlement jurisdiction',
    exact: true
  }).selectOption('QC');
  await region.getByRole('button', {
    name: lang === 'fr' ? 'Consulter les références' : 'Browse references',
    exact: true
  }).click();
  await expect(region.locator('article').first()).toContainText('QC');
  await region.getByRole('combobox', {
    name: lang === 'fr' ? 'Type de programme dans ces résultats' : 'Program type in these results',
    exact: true
  }).selectOption('quebec_selection');
  await capture(page, `${lang}-${width}-filtered-pathways`);
  const requirements = region.locator('article').first().locator('details').first();
  await requirements.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(requirements).toHaveAttribute('open', '');
  await page.locator('.assessment-tabs a').nth(3).click();
  await page.getByRole('button', {
    name: lang === 'fr' ? 'Suggérer une CNP à partir de ma profession' : 'Suggest a NOC from my occupation',
    exact: true
  }).click();
  await expect(page.getByTestId('noc-match-qualification')).toBeVisible();
  await expect(page.locator('.assessment-content')).toContainText(lang === 'fr' ? 'Ce n’est pas une probabilité' : 'not a probability');
  await expect(page.locator('.assessment-content')).toContainText(lang === 'fr' ? 'Tâches réelles enregistrées' : 'Actual duties recorded');
  await capture(page, `${lang}-${width}-noc`);
  await page.locator('.assessment-tabs a').last().click();
  await page.getByRole('button', {
    name: lang === 'fr' ? 'Charger les renseignements de stratégie' : 'Load existing strategy information',
    exact: true
  }).click();
  await expect(page.locator('.strategy-service-output')).toContainText(lang === 'fr' ? 'quel que soit le forfait' : 'for all plans');
  await expect(page.locator('.strategy-insights')).toContainText(lang === 'fr' ? 'Résultats déterministes' : 'Deterministic findings');
  await capture(page, `${lang}-${width}-strategy`);
  await info.attach('assessment-initial-requests', {
    body: JSON.stringify(reads.slice(0, 6)),
    contentType: 'application/json'
  });
});
test('Sprint 3.1 concurrent declaration revision change discards stale calculation', async ({
  page,
  request
}) => {
  const a = await seed(request, 'revision');
  await commandLogin(page, a.session);
  await page.goto('/strategy?assessment=crs#assess-my-options');
  await expect(page.locator('.assessment-context')).toBeVisible();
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
    await calculate(page).click();
    await started;
    expect((await request.put(a.url, {
      headers: a.headers,
      data: {
        revision: a.saved.revision,
        facts: {
          ...a.saved.facts,
          age: 35
        }
      }
    })).ok()).toBe(true);
    release();
    await expect(page.getByRole('alert')).toContainText('stale result was discarded');
    await expect(page.locator('.crs-result-summary')).toHaveCount(0);
  } finally {
    release();
    await page.unrouteAll({
      behavior: 'wait'
    });
  }
});
test('Sprint 3.1 keyboard skip link and profile invalidation retain accessible boundaries', async ({
  page,
  request
}) => {
  const a = await seed(request, 'stale-profile');
  await commandLogin(page, a.session);
  await page.goto('/strategy?assessment=crs#assess-my-options');
  await expect(page.locator('.assessment-context')).toBeVisible();
  await calculate(page).click();
  await expect(page.locator('.crs-result-summary')).toBeVisible();
  expect((await request.patch(api + '/profiles/me', {
    headers: a.headers,
    data: {
      age: 30
    }
  })).ok()).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('nbai-workspace-data-updated')));
  await expect(page.locator('.crs-result-summary')).toHaveCount(0);
  await expect(page.locator('.assessment-context')).toBeVisible();
  await page.evaluate(() => {
    document.activeElement?.blur();
    document.body.focus();
  });
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    if (await page.locator('.nb-skip-link').evaluate(node => node === document.activeElement)) break;
  }
  await expect(page.locator('.nb-skip-link')).toBeFocused();
  expect(await page.locator('.nb-skip-link').evaluate(node => getComputedStyle(node).transform)).toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.locator('#workspace-content')).toBeFocused();
});
