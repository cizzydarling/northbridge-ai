import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
import fs from 'node:fs';
const api = 'http://127.0.0.1:8010';
for (const language of ['en', 'fr']) test(`Sprint 5 malformed language evidence stays unavailable ${language}`, async ({ page, request }) => {
  const a = await commandAccount(request, 'sprint5-evidence-unavailable-' + language);
  await commandLogin(page, a.session, language);
  await page.route(url => url.pathname === '/language-assessments', route => route.fulfill({ status: 200, json: {} }));
  await page.goto('/profile?section=learning');
  await expect(page.getByText(language === 'fr' ? 'Résultats indisponibles ; leur absence n’est pas supposée.' : 'Evidence unavailable, not assumed missing.', { exact: true })).toBeVisible();
  await expect(page.getByText(language === 'fr' ? 'Chargement des résultats sélectionnés…' : 'Loading selected records…', { exact: true })).toHaveCount(0);
});
async function json(response) {
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}
async function premium(request, a) {
  await json(await request.post(api + '/_test/sprint2-access', {
    headers: a.headers,
    data: {
      plan: 'individual_pro'
    }
  }));
  await json(await request.post(api + '/billing/dev/set-plan', {
    headers: a.headers,
    data: {
      plan: 'premium',
      subscription_status: 'active'
    }
  }));
}
for (const language of ['en', 'fr']) test(`Sprint 5 tablet navigation and preserved eight six eight requests ${language}`, async ({
  page,
  request
}) => {
  test.setTimeout(180000);
  const fr = language === 'fr',
    a = await commandAccount(request, 'sprint5-tablet-' + language);
  await commandLogin(page, a.session, language);
  await json(await request.get(api + '/application-cases/context', {
    headers: a.headers
  }));
  await page.setViewportSize({
    width: 768,
    height: 1024
  });
  fs.mkdirSync('../docs/commercial-experience-v2/sprint-5/after', {
    recursive: true
  });
  for (const [name, url] of [['explore', '/strategy'], ['learning', '/profile?section=learning']]) {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', {
      name: name === 'explore' ? fr ? 'Explorer le Canada' : 'Explore Canada' : fr ? 'Langue et formation' : 'Language & Education',
      exact: true
    })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({
      path: '../docs/commercial-experience-v2/sprint-5/after/' + language + '-768-' + name + '.png',
      fullPage: true
    });
  }
  const nav = page.getByRole('navigation', {
    name: fr ? 'Sections Langue et formation' : 'Language and education sections'
  });
  await nav.getByRole('link', {
    name: fr ? 'Vue d’ensemble' : 'Overview',
    exact: true
  }).focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', {
    name: fr ? 'Résultats linguistiques' : 'Language evidence',
    exact: true
  })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/section=learning.*learning=evidence/);
  await page.goBack();
  await expect(page.getByTestId('learning-workspace')).toBeVisible();
  let calls = [];
  const counts = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) calls.push({
      path: new URL(r.url()).pathname,
      method: r.method()
    });
  });
  for (const [name, url, id, n] of [['dashboard', '/dashboard', 'premium-overview', 8], ['assessment', '/strategy#assess-my-options', 'assessment-workspace', 6], ['preparation', '/self/application', 'preparation-workspace', 8]]) {
    calls = [];
    await page.goto(url);
    if (name === 'assessment') await expect(page.locator('.assessment-context')).toBeVisible();
    else await expect(page.getByTestId(id)).toHaveAttribute('data-state', 'ready');
    await page.waitForLoadState('networkidle');
    expect(calls.length).toBe(n);
    counts.push({
      name,
      calls: [...calls]
    });
  }
  fs.writeFileSync('../docs/commercial-experience-v2/sprint-5/counts-' + language + '.json', JSON.stringify(counts, null, 2));
});
test('Sprint 5 failed career and saved-job sources remain unavailable without fabricated results', async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'sprint5-errors');
  await commandLogin(page, a.session);
  await json(await request.get(api + '/application-cases/context', {
    headers: a.headers
  }));
  await page.route(url => url.pathname === '/career-match/match', r => r.fulfill({
    status: 503,
    json: {
      detail: 'Synthetic source unavailable'
    }
  }));
  await page.goto('/career-match');
  await expect(page.getByLabel('Occupation', {
    exact: true
  })).toHaveValue('Administrative officer');
  await page.getByRole('button', {
    name: 'Research opportunities',
    exact: true
  }).click();
  await expect(page.getByRole('alert')).toContainText('No substitute rankings, wages or job postings were invented');
  await expect(page.getByRole('heading', {
    name: 'Research results',
    exact: true
  })).toHaveCount(0);
  await page.unrouteAll();
  await premium(request, a);
  await page.route(url => url.pathname === '/career-match/saved-jobs', r => r.fulfill({
    status: 503,
    json: {
      detail: 'Synthetic saved-source unavailable'
    }
  }));
  await page.goto('/career-match/saved');
  await expect(page.getByRole('alert')).toContainText('unavailable, not empty');
  await expect(page.getByText('No saved jobs yet.', {
    exact: false
  })).toHaveCount(0);
});
test('Sprint 5 unavailable practice history is never a zero learning total', async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'sprint5-practice-errors');
  await premium(request, a);
  await commandLogin(page, a.session);
  await page.route(url => url.pathname === '/citizenship/language-sessions', r => r.fulfill({
    status: 503,
    json: {
      detail: 'Synthetic history unavailable'
    }
  }));
  await page.goto('/language-practice?target_language=en');
  await expect(page.getByRole('alert')).toContainText('unavailable, not empty');
  await expect(page.getByText('No saved sessions yet.', {
    exact: false
  })).toHaveCount(0);
  await expect(page.getByLabel('Prompt', {
    exact: true
  })).toBeEnabled();
});
for (const outcome of ['success', 'error']) test(`Sprint 5 delayed practice history cannot cross accounts ${outcome}`, async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'sprint5-race-a'),
    b = await commandAccount(request, 'sprint5-race-b');
  await premium(request, a);
  await premium(request, b);
  for (const user of [a, b]) await json(await request.get(api + '/application-cases/context', {
    headers: user.headers
  }));
  await json(await request.post(api + '/citizenship/language-sessions', {
    headers: a.headers,
    data: {
      target_language: 'en',
      prompt: 'SYNTHETIC PRIVATE A PROMPT',
      response_text: 'SYNTHETIC PRIVATE A RESPONSE'
    }
  }));
  await commandLogin(page, a.session);
  let enter,
    release,
    held = false;
  const entered = new Promise(r => {
      enter = r;
    }),
    gate = new Promise(r => {
      release = r;
    });
  await page.route(url => url.pathname === '/citizenship/language-sessions', async route => {
    if (held || !route.request().headers().authorization?.includes(a.session.access_token)) return route.continue();
    held = true;
    const response = await route.fetch();
    enter();
    await gate;
    if (outcome === 'success') await route.fulfill({
      response
    });else await route.fulfill({
      status: 503,
      json: {
        detail: 'Synthetic old failure'
      }
    });
  });
  await page.goto('/language-practice?target_language=en');
  await entered;
  await page.evaluate(session => {
    localStorage.setItem('token', session.access_token);
    localStorage.setItem('current_user', JSON.stringify(session.user));
    localStorage.setItem('user', JSON.stringify(session.user));
    window.dispatchEvent(new Event('nbai-auth-state-refresh'));
  }, b.session);
  release();
  await expect(page.getByText('No saved sessions yet.', {
    exact: false
  })).toBeVisible();
  await expect(page.getByText('SYNTHETIC PRIVATE A PROMPT', {
    exact: true
  })).toHaveCount(0);
});
