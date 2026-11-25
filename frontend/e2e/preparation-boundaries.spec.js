import process from 'node:process';
import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
const api = 'http://127.0.0.1:8010';
const json = async response => {
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
};
for (const language of ['en', 'fr']) test(`Sprint 4 keyboard navigation and honest unavailable documents ${language}`, async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'prep-keyboard-' + language);
  await commandLogin(page, a.session, language);
  const fr = language === 'fr';
  await page.setViewportSize({
    width: 390,
    height: 844
  });
  await page.goto('/self/application?source=keyboard');
  await expect(page.getByTestId('preparation-workspace')).toHaveAttribute('data-state', 'ready');
  const nav = page.getByRole('navigation', {
    name: fr ? 'Sections de ma préparation' : 'My Preparation sections'
  });
  await nav.getByRole('link', {
    name: fr ? 'Vue d’ensemble' : 'Overview',
    exact: true
  }).focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', {
    name: fr ? 'Ménage' : 'Household',
    exact: true
  })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', {
    name: fr ? 'Formulaires' : 'Forms',
    exact: true
  })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/forms\?.*source=keyboard/);
  await expect(page.getByTestId('forms-save-status')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('preparation-workspace')).toHaveAttribute('data-state', 'ready');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.route(url => url.pathname === '/self-documents/', route => route.fulfill({
    status: 503,
    json: {
      detail: 'Synthetic source unavailable'
    }
  }));
  await page.goto('/documents');
  const library = page.getByRole('region', {
    name: fr ? 'Bibliothèque documentaire du dossier' : 'Case document library'
  });
  await expect(library).toContainText(fr ? 'indisponibles, pas vides' : 'unavailable, not empty');
  await expect(library.locator('article')).toHaveCount(0);
  await page.screenshot({
    path: (process.env.NBAI_PREPARATION_EVIDENCE_DIR||'../docs/commercial-experience-v2/sprint-4')+'/after/' + language + '-390-unavailable-documents.png',
    fullPage: true
  });
  await expect(library).not.toContainText(fr ? 'Aucune fiche pour ce dossier' : 'No document records for this case yet');
  await page.unrouteAll();
  await page.goto('/documents?case_id=999999');
  await expect(library).toContainText(fr ? 'indisponibles, pas vides' : 'unavailable, not empty');
  await expect(library.getByRole('status').filter({
    hasText: fr ? 'Chargement' : 'Loading'
  })).toHaveCount(0);
});
for (const outcome of ['success', 'error']) test(`Sprint 4 document response cannot cross an account switch ${outcome}`, async ({
  page,
  request
}) => {
  const a = await commandAccount(request, 'prep-scope-a'),
    b = await commandAccount(request, 'prep-scope-b');
  const context = await json(await request.get(api + '/application-cases/context', {
    headers: a.headers
  }));
  await json(await request.post(api + '/self-documents/', {
    headers: a.headers,
    data: {
      matter_type: 'case_' + context.case_id,
      document_key: 'scope_record',
      document_name: 'PRIVATE SYNTHETIC ACCOUNT A',
      required: false
    }
  }));
  await json(await request.get(api + '/application-cases/context', {
    headers: b.headers
  }));
  await commandLogin(page, a.session);
  let enter, release;
  const entered = new Promise(resolve => {
      enter = resolve;
    }),
    gate = new Promise(resolve => {
      release = resolve;
    });
  let held = false;
  await page.route(url => url.pathname === '/self-documents/', async route => {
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
        detail: 'Synthetic stale failure'
      }
    });
  });
  await page.goto('/documents?case_id=' + context.case_id);
  await entered;
  await page.evaluate(session => {
    localStorage.setItem('token', session.access_token);
    localStorage.setItem('current_user', JSON.stringify(session.user));
    localStorage.setItem('user', JSON.stringify(session.user));
    window.dispatchEvent(new Event('nbai-auth-state-refresh'));
  }, b.session);
  release();
  await expect(page.getByRole('region', {
    name: 'Case document library'
  })).toContainText('unavailable, not empty');
  await expect(page.getByText('PRIVATE SYNTHETIC ACCOUNT A', {
    exact: true
  })).toHaveCount(0);
});
