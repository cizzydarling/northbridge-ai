import process from 'node:process';
import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
import fs from 'node:fs';
import path from 'node:path';
const api = 'http://127.0.0.1:8010',
  out = path.resolve(process.env.NBAI_DISCOVERY_EVIDENCE_DIR||'../docs/commercial-experience-v2/sprint-5');
async function json(response) {
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}
async function plan(request, a, value) {
  await json(await request.post(api + '/_test/sprint2-access', {
    headers: a.headers,
    data: {
      plan: value === 'free' ? 'free' : 'individual_pro'
    }
  }));
  if (value === 'premium') await json(await request.post(api + '/billing/dev/set-plan', {
    headers: a.headers,
    data: {
      plan: 'premium',
      subscription_status: 'active'
    }
  }));
}
async function capture(page, name) {
  await page.evaluate(() => {
    document.activeElement?.blur();
    scrollTo(0, 0);
  });
  await page.screenshot({
    path: path.join(out, 'after', name + '.png'),
    fullPage: true
  });
}
for (const language of ['en', 'fr']) for (const width of [390, 1440]) test(`Sprint 5 connected discovery and learning ${language} ${width}`, async ({
  page,
  request
}) => {
  test.setTimeout(300000);
  page.setDefaultTimeout(20000);
  const fr = language === 'fr',
    prefix = language + '-' + width,
    a = await commandAccount(request, 'sprint5-' + prefix);
  await commandLogin(page, a.session, language);
  await page.setViewportSize({
    width,
    height: width === 390 ? 844 : 1000
  });
  fs.mkdirSync(path.join(out, 'after'), {
    recursive: true
  });
  const context = await json(await request.get(api + '/application-cases/context', {
    headers: a.headers
  }));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let calls = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) calls.push({
      path: new URL(r.url()).pathname,
      method: r.method()
    });
  });
  const metrics = [];
  for (const [name, url] of [['explore', '/strategy'], ['learning', '/profile?section=learning'], ['career', '/career-match'], ['practice', '/language-practice'], ['citizenship', '/citizenship']]) {
    calls = [];
    const start = Date.now();
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    await page.locator('main').first().waitFor();
    await capture(page, prefix + '-initial-' + name);
    metrics.push({
      name,
      calls: [...calls],
      readyAndCaptureMs: Date.now() - start,
      condition: 'Synthetic Free, general profile, no selected language test, practice, quiz attempts or saved jobs; canonical case initialized'
    });
    expect(calls.filter(r => !['GET', 'HEAD', 'OPTIONS'].includes(r.method))).toEqual([]);
  }
  fs.writeFileSync(path.join(out, `after-${prefix}.json`), JSON.stringify(metrics, null, 2));
  await page.goto('/strategy?discovery=provinces&source=sprint5');
  await expect(page.locator('.destination-cover')).toHaveCount(13);
  await capture(page, prefix + '-destinations');
  await page.getByLabel(fr ? 'Parcourir par région' : 'Browse by region').selectOption('North');
  await expect(page.locator('.destination-cover')).toHaveCount(3);
  await capture(page, prefix + '-north');
  await page.getByLabel(fr ? 'Parcourir par région' : 'Browse by region').selectOption('');
  await page.getByRole('link', {
    name: fr ? 'Explorer Québec →' : 'Explore Québec →',
    exact: true
  }).click();
  await expect(page.getByText(fr ? 'Le Québec applique des processus' : 'Québec has separate', {
    exact: false
  })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('source')).toBe('sprint5');
  await capture(page, prefix + '-quebec-detail');
  await page.goto('/career-match?province=QC&case_id=' + context.case_id);
  await expect(page.getByLabel(fr ? 'Profession' : 'Occupation', {
    exact: true
  })).toHaveValue('Administrative officer');
  await page.getByRole('button', {
    name: fr ? 'Explorer les possibilités' : 'Research opportunities',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: fr ? 'Résultats de recherche' : 'Research results',
    exact: true
  })).toBeVisible();
  await expect(page.getByRole('button', {
    name: fr ? 'Sauvegarder la référence (Pro)' : 'Save reference (Pro)',
    exact: true
  }).first()).toBeDisabled();
  await capture(page, prefix + '-career-free-results');
  await page.getByLabel(fr ? 'Type de référence' : 'Reference type').selectOption('posting');
  await expect(page.getByText(fr ? 'Cela ne signifie pas' : 'This is not a statement', {
    exact: false
  })).toBeVisible();
  await capture(page, prefix + '-career-empty-filter');
  await plan(request, a, 'pro');
  await page.reload();
  await page.getByRole('button', {
    name: fr ? 'Explorer les possibilités' : 'Research opportunities',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: fr ? 'Sauvegarder la référence (Pro)' : 'Save reference (Pro)',
    exact: true
  }).first().click();
  await expect(page.getByRole('status').filter({
    hasText: fr ? 'Enregistré sur le serveur' : 'Saved on server'
  })).toBeVisible();
  await page.goto('/career-match/saved');
  await expect(page.getByRole('heading', {
    name: fr ? 'Recherche Guichet-Emplois' : 'Job Bank search',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-saved-job');
  await page.reload();
  await expect(page.getByRole('heading', {
    name: fr ? 'Recherche Guichet-Emplois' : 'Job Bank search',
    exact: true
  })).toBeVisible();
  page.once('dialog', d => d.accept());
  await page.getByRole('button', {
    name: fr ? 'Retirer la référence' : 'Remove reference',
    exact: true
  }).click();
  await expect(page.getByText(fr ? 'Aucun emploi sauvegardé.' : 'No saved jobs yet.', {
    exact: false
  })).toBeVisible();
  await capture(page, prefix + '-saved-empty');
  await page.goto('/profile?section=learning');
  await expect(page.getByTestId('learning-workspace')).toBeVisible();
  await expect(page.getByText(fr ? 'Aucun résultat d’examen reconnu' : 'No qualifying test record', {
    exact: false
  })).toBeVisible();
  await page.getByRole('navigation', {
    name: fr ? 'Sections Langues et études' : 'Language and education sections'
  }).getByRole('link', {
    name: fr ? 'Résultats linguistiques' : 'Language evidence',
    exact: true
  }).click();
  const evidence = page.getByRole('region', {
    name: fr ? 'Résultats d’examen' : 'Test evidence',
    exact: true
  });
  await evidence.getByLabel(fr ? 'Examen et édition pris en charge' : 'Approved test and edition', {
    exact: true
  }).selectOption('ielts_general');
  await evidence.getByLabel(fr ? 'Date de l’examen' : 'Test date', {
    exact: true
  }).fill('2026-10-01');
  for (const [en, french, value] of [['Listening', 'Compréhension orale', '8'], ['Reading', 'Compréhension écrite', '7'], ['Writing', 'Expression écrite', '7'], ['Speaking', 'Expression orale', '7']]) await evidence.getByLabel(fr ? french : en, {
    exact: true
  }).fill(value);
  await evidence.getByRole('button', {
    name: fr ? 'Enregistrer les résultats' : 'Save test record',
    exact: true
  }).click();
  await expect(evidence.getByRole('heading', {
    name: /2026-10-01/
  })).toBeVisible();
  expect((await json(await request.get(api + '/language-assessments', {
    headers: a.headers
  }))).selected.en ?? null).toBeNull();
  await evidence.getByRole('button', {
    name: fr ? 'Utiliser actuellement' : 'Use as current',
    exact: true
  }).click();
  await expect(evidence.getByRole('button', {
    name: fr ? 'Sélectionné' : 'Selected',
    exact: true
  })).toBeDisabled();
  await capture(page, prefix + '-actual-language-evidence');
  const beforePractice = await json(await request.get(api + '/language-assessments', {
    headers: a.headers
  }));
  await page.goto('/profile?section=learning&learning=education');
  await expect(page.getByRole('heading', {
    name: fr ? 'Vos qualifications déclarées' : 'Your recorded qualifications',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-education');
  await page.goto('/official-finders?tab=schools');
  await expect(page.getByRole('heading', {
    name: fr ? 'Liste de préparation aux études' : 'Study research checklist',
    exact: true
  })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await capture(page, prefix + '-dli-reference');
  await page.goto('/official-finders?tab=tests&provider=ielts');
  await expect(page.getByRole('heading', {
    name: fr ? 'Vérification et inscription auprès du fournisseur' : 'Provider verification and booking',
    exact: true
  })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await capture(page, prefix + '-test-centres');
  await page.goto('/language-practice?target_language=en');
  await expect(page.getByRole('heading', {
    name: fr ? 'Droits Premium existants requis' : 'Existing Premium entitlement required',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-practice-locked');
  await plan(request, a, 'premium');
  for (const target of ['en', 'fr']) {
    await page.goto('/language-practice?target_language=' + target);
    await expect(page.getByLabel(fr ? 'Invite' : 'Prompt', {
      exact: true
    })).toBeEnabled();
    await page.getByLabel(fr ? 'Votre réponse' : 'Your response', {
      exact: true
    }).fill('SYNTHETIC ' + target.toUpperCase() + ' PRACTICE RESPONSE');
    await page.getByRole('button', {
      name: fr ? 'Enregistrer la séance' : 'Save session',
      exact: true
    }).click();
    await expect(page.getByRole('status').filter({
      hasText: fr ? 'Session enregistrée sur le serveur' : 'Session saved on server'
    })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', {
      name: fr ? 'Historique de pratique enregistré' : 'Saved practice history',
      exact: true
    })).toBeVisible();
    await expect(page.getByText(fr ? 'Aucune confiance déclarée' : 'No self-confidence recorded', {
      exact: false
    }).first()).toBeVisible();
    await capture(page, prefix + '-practice-' + target);
  }
  expect(await json(await request.get(api + '/language-assessments', {
    headers: a.headers
  }))).toEqual(beforePractice);
  await page.goto('/citizenship');
  await expect(page.getByRole('heading', {
    name: fr ? 'Progression de pratique enregistrée' : 'Recorded practice progress',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-citizenship');
  await page.goto('/citizenship/quiz');
  await expect(page.getByRole('button', {
    name: fr ? 'Corriger le quiz' : 'Grade quiz',
    exact: true
  })).toBeVisible();
  const questions = page.locator('.space-y-4 > .nb-card').filter({ has: page.locator('button') });
  await expect(questions.first()).toBeVisible();
  expect(await questions.count()).toBeGreaterThan(0);
  for (let index = 0; index < await questions.count(); index++) await questions.nth(index).getByRole('button').first().click();
  await page.getByRole('button', {
    name: fr ? 'Corriger le quiz' : 'Grade quiz',
    exact: true
  }).click();
  await expect(page.getByText(fr ? 'bonnes réponses' : 'correct answers', {
    exact: false
  }).first()).toBeVisible();
  await capture(page, prefix + '-quiz-result');
  await page.goto('/citizenship/progress');
  await expect.poll(async () => (await json(await request.get(api + '/citizenship/progress', {
    headers: a.headers
  }))).attempts_count).toBe(1);
  await capture(page, prefix + '-learning-progress');
  const b = await commandAccount(request, 'sprint5-other-' + prefix);
  await json(await request.get(api + '/application-cases/context', {
    headers: b.headers
  }));
  await plan(request, b, 'premium');
  await page.evaluate(session => {
    localStorage.setItem('token', session.access_token);
    localStorage.setItem('current_user', JSON.stringify(session.user));
    localStorage.setItem('user', JSON.stringify(session.user));
    window.dispatchEvent(new Event('nbai-auth-state-refresh'));
  }, b.session);
  await page.goto('/language-practice?target_language=en');
  await expect(page.getByText(fr ? 'Aucune séance enregistrée.' : 'No saved sessions yet.', {
    exact: false
  })).toBeVisible();
  expect(await json(await request.get(api + '/citizenship/language-sessions', {
    headers: b.headers
  }))).toEqual([]);
  expect((await json(await request.get(api + '/language-assessments', {
    headers: b.headers
  }))).selected.en ?? null).toBeNull();
  expect(await json(await request.get(api + '/career-match/saved-jobs', {
    headers: b.headers
  }))).toEqual([]);
  await plan(request, a, 'free');
  await plan(request, b, 'free');
  expect(errors).toEqual([]);
});
