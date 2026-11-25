import process from 'node:process';
import { test, expect } from './fixtures';
import { commandAccount, commandLogin } from './command-fixtures';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
const api = 'http://127.0.0.1:8010',
  out = path.resolve(process.env.NBAI_PREPARATION_EVIDENCE_DIR||'../docs/commercial-experience-v2/sprint-4');
async function json(response) {
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}
async function paid(request, a, plan = 'pro') {
  await json(await request.post(api + '/_test/sprint2-access', {
    headers: a.headers,
    data: {
      plan: plan === 'free' ? 'free' : 'individual_pro'
    }
  }));
  if (plan === 'premium') await json(await request.post(api + '/billing/dev/set-plan', {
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
for (const lang of ['en', 'fr']) for (const width of [390, 1440]) test(`Sprint 4 connected preparation ${lang} ${width}`, async ({
  page,
  request
}) => {
  test.setTimeout(240000);
  page.setDefaultTimeout(15000);
  const fr = lang === 'fr',
    a = await commandAccount(request, 'prep-' + lang + width);
  await commandLogin(page, a.session, lang);
  await page.setViewportSize({
    width,
    height: width === 390 ? 844 : 1000
  });
  fs.mkdirSync(path.join(out, 'after'), {
    recursive: true
  });
  const prefix = lang + '-' + width,
    failures = [];
  page.on('pageerror', e => failures.push(e.message));
  let calls = [];
  page.on('request', r => {
    if (r.url().startsWith(api)) calls.push({
      path: new URL(r.url()).pathname,
      method: r.method()
    });
  });
  const metrics = [];
  for (const [name, url] of [['overview', '/self/application'], ['documents', '/documents'], ['drafts', '/documents/generator'], ['review', '/documents/review']]) {
    calls = [];
    const start = Date.now();
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    if (name === 'overview') await expect(page.getByTestId('preparation-workspace')).toHaveAttribute('data-state', 'ready');
    if (name === 'documents') await expect(page.getByLabel(fr ? 'Rechercher des documents' : 'Search documents')).toBeVisible();
    await capture(page, prefix + '-empty-' + name);
    metrics.push({
      name,
      condition: 'Synthetic Free; same complete general profile; no saved Forms/files/drafts',
      calls: [...calls],
      readyAndCaptureMs: Date.now() - start
    });
    expect(calls.filter(r => !['GET', 'OPTIONS', 'HEAD'].includes(r.method))).toEqual([]);
  }
  fs.writeFileSync(path.join(out, `after-${prefix}.json`), JSON.stringify(metrics, null, 2));
  const ctx = await json(await request.get(api + '/application-cases/context', {
      headers: a.headers
    })),
    id = ctx.case_id;
  const member = await json(await request.post(api + '/households/members', {
    headers: a.headers,
    data: {
      first_name: 'Synthetic child',
      relationship_to_primary: 'child'
    }
  }));
  await json(await request.post(api + '/households/members', {
    headers: a.headers,
    data: {
      first_name: 'Not selected',
      relationship_to_primary: 'child'
    }
  }));
  await json(await request.put(api + '/application-cases/' + id, {
    headers: a.headers,
    data: {
      case_title: 'Synthetic family preparation',
      members: [{
        household_member_id: member.id,
        participation: 'unknown'
      }]
    }
  }));
  const other = await json(await request.post(api + '/application-cases', {
    headers: a.headers,
    data: {
      application_type: 'study_permit',
      case_title: 'Other synthetic case'
    }
  }));
  await json(await request.post(api + '/application-cases/' + other.id + '/activate', {
    headers: a.headers
  }));
  await json(await request.post(api + '/self/workspace', {
    headers: a.headers,
    data: {
      case_id: id,
      matter_type: 'permanent_residence',
      intake: {
        first_name: 'Saved synthetic',
        occupation: 'Saved synthetic occupation',
        preparation_note: 'PRESERVE THIS SAVED NOTE',
        representative_used: false
      }
    }
  }));
  const record = await json(await request.post(api + '/self-documents/', {
    headers: a.headers,
    data: {
      matter_type: 'case_' + id,
      document_key: 'synthetic_evidence',
      document_name: 'Synthetic evidence',
      notes: 'Synthetic local file only',
      required: false
    }
  }));
  await json(await request.post(api + '/self-documents/' + record.id + '/upload', {
    headers: a.headers,
    multipart: {
      file: {
        name: 'synthetic.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\nSynthetic isolated evidence only\n%%EOF')
      }
    }
  }));
  await json(await request.post(api + '/self-documents/', {
    headers: a.headers,
    data: {
      matter_type: 'case_' + id,
      document_key: `family:${id}:${member.id}:identity_review`,
      document_name: 'Participant checklist only',
      required: false
    }
  }));
  await page.goto('/self/application?case_id=' + id);
  await expect(page.getByTestId('preparation-workspace')).toHaveAttribute('data-state', 'ready');
  await expect(page.getByRole('heading', {
    name: 'Synthetic family preparation',
    exact: true
  })).toBeVisible();
  await expect(page.getByText(fr ? 'Participant sélectionné' : 'Selected participant', {
    exact: true
  })).toHaveCount(0);
  await expect(page.locator('.prep-case')).toContainText('2');
  await expect(page.getByText('Not selected', {
    exact: true
  })).toHaveCount(0);
  await capture(page, prefix + '-saved-family-overview');
  await page.getByRole('navigation', {
    name: fr ? 'Sections de ma préparation' : 'My Preparation sections'
  }).getByRole('link', {
    name: fr ? 'Feuille de route' : 'Roadmap',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: fr ? 'Votre feuille de route de préparation' : 'Your preparation roadmap',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-roadmap');
  await page.goto('/household?case_id=' + id);
  await expect(page.getByText('Not selected', {
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-household');
  await page.goto('/applications?case_id=' + id + '&source=preparation');
  await expect(page.getByLabel('Synthetic child participation')).toHaveValue('unknown');
  await expect(page.getByLabel('Not selected participation')).toHaveValue('excluded');
  expect(new URL(page.url()).searchParams.get('source')).toBe('preparation');
  await capture(page, prefix + '-participants');
  // Viewing the old case must not switch the active case on other preparation surfaces.
  await json(await request.post(api + '/application-cases/' + other.id + '/activate', {
    headers: a.headers
  }));
  await page.goto('/forms?case_id=' + id);
  await expect(page.getByTestId('forms-save-status')).toBeVisible();
  await expect(page.getByLabel(fr ? 'Profession' : 'Occupation', {
    exact: true
  })).toHaveValue('Saved synthetic occupation');
  await capture(page, prefix + '-forms');
  expect((await json(await request.get(api + '/application-cases/context', {
    headers: a.headers
  }))).case_id).toBe(other.id);
  await page.goto('/documents?case_id=' + id);
  const library = page.getByRole('region', {
    name: fr ? 'Bibliothèque documentaire du dossier' : 'Case document library'
  });
  await expect(library.getByRole('heading', {
    name: 'Synthetic evidence',
    exact: true
  })).toBeVisible();
  await capture(page, prefix + '-library');
  await library.getByLabel(fr ? 'État de la fiche' : 'Record status').selectOption('file');
  await expect(library.locator('article')).toHaveCount(1);
  await library.getByLabel(fr ? 'Rechercher des documents' : 'Search documents').fill('synthetic.pdf');
  await capture(page, prefix + '-filters');
  const download = page.waitForEvent('download');
  await library.getByRole('button', {
    name: fr ? 'Télécharger' : 'Download',
    exact: true
  }).click();
  const downloaded=await download;
  expect(downloaded.suggestedFilename()).toBe('synthetic.pdf');
  expect(fs.readFileSync(await downloaded.path())).toEqual(Buffer.from('%PDF-1.4\nSynthetic isolated evidence only\n%%EOF'));
  await library.getByLabel(fr ? 'Rechercher des documents' : 'Search documents').fill('');
  await library.getByLabel(fr ? 'État de la fiche' : 'Record status').selectOption('checklist');
  await library.getByLabel(fr ? 'Participant' : 'Participant', {
    exact: true
  }).selectOption(String(member.id));
  await expect(library.locator('article')).toHaveCount(1);
  await expect(library.getByRole('button', {
    name: fr ? 'Télécharger' : 'Download',
    exact: true
  })).toHaveCount(0);
  await paid(request, a);
  await page.goto('/documents/generator?case_id=' + id);
  const drafts = page.getByRole('region', {
    name: fr ? 'Préparation du dossier enregistrée' : 'Saved case preparation'
  });
  await drafts.getByRole('button', {
    name: fr ? 'Créer un brouillon depuis les réponses' : 'Create draft from saved answers',
    exact: true
  }).click();
  await expect(drafts.getByRole('textbox', {
    name: fr ? 'Brouillon modifiable' : 'Editable draft',
    exact: true
  })).toBeVisible();
  await drafts.getByRole('textbox', {
    name: fr ? 'Titre du brouillon' : 'Draft title',
    exact: true
  }).fill('Synthetic persisted draft');
  await drafts.getByRole('button', {
    name: fr ? 'Enregistrer le brouillon' : 'Save draft',
    exact: true
  }).click();
  await expect(drafts.getByRole('status').filter({
    hasText: fr ? 'Enregistré sur le serveur' : 'Saved on server'
  })).toBeVisible();
  await expect(drafts.getByRole('button', {
    name: fr ? 'Exporter le DOCX enregistré' : 'Export saved DOCX',
    exact: true
  })).toBeDisabled();
  await drafts.getByRole('checkbox').check();
  const docx = page.waitForEvent('download');
  await drafts.getByRole('button', {
    name: fr ? 'Exporter le DOCX enregistré' : 'Export saved DOCX',
    exact: true
  }).click();
  const generatedDocx=await docx;
  expect(generatedDocx.suggestedFilename()).toMatch(/\.docx$/);
  const docxParts=unzipSync(fs.readFileSync(await generatedDocx.path()));
  expect(strFromU8(docxParts['word/document.xml'])).toContain('Saved synthetic occupation');
  await capture(page, prefix + '-pro-drafts');
  await page.goto('/documents/review?case_id=' + id);await page.locator('details summary').filter({hasText:fr?'Choisir un brouillon de dossier enregistré':'Choose a saved case draft'}).click();
  const saved = page.getByRole('region', {
    name: fr ? 'Préparation du dossier enregistrée' : 'Saved case preparation'
  });
  await saved.getByRole('button', {
    name: /Synthetic persisted draft/
  }).click();
  await saved.getByRole('button', {
    name: fr ? 'Réviser le brouillon enregistré' : 'Review saved draft',
    exact: true
  }).click();
  await expect(saved.getByRole('heading', {
    name: fr ? 'Révision humaine toujours requise' : 'Human review still required',
    exact: true
  })).toBeVisible();
  let aiRequests = 0;
  page.on('request', r => {
    if (new URL(r.url()).pathname === '/documents/review' && r.method() === 'POST') aiRequests++;
  });
  await saved.getByRole('button', {
    name: fr ? 'Utiliser le texte enregistré pour la révision automatisée' : 'Use saved text in automated review',
    exact: true
  }).click();
  await expect(page.locator('#preparation-review-content')).toHaveValue(/Saved synthetic occupation/);
  expect(aiRequests).toBe(0);
  await capture(page, prefix + '-pro-review');
  await paid(request, a, 'premium');
  await page.reload();await page.locator('details summary').filter({hasText:fr?'Choisir un brouillon de dossier enregistré':'Choose a saved case draft'}).click();
  await expect(saved.getByRole('button', {
    name: fr ? 'Créer un brouillon depuis les réponses' : 'Create draft from saved answers',
    exact: true
  })).toBeEnabled();
  await saved.getByRole('button', {
    name: /Synthetic persisted draft/
  }).click();
  await saved.getByRole('checkbox').check();
  const premiumPdf = page.waitForEvent('download');
  await saved.getByRole('button', {
    name: fr ? 'Exporter le PDF enregistré (Premium)' : 'Export saved PDF (Premium)',
    exact: true
  }).click();
  const generatedPdf=await premiumPdf;
  expect(generatedPdf.suggestedFilename()).toMatch(/\.pdf$/);
  expect(fs.readFileSync(await generatedPdf.path()).subarray(0,5).toString()).toBe('%PDF-');
  await capture(page, prefix + '-premium-review');
  await paid(request, a, 'free');
  await page.reload();await page.locator('details summary').filter({hasText:fr?'Choisir un brouillon de dossier enregistré':'Choose a saved case draft'}).click();
  await saved.getByRole('button', {
    name: /Synthetic persisted draft/
  }).click();
  await expect(saved.getByRole('textbox', {
    name: fr ? 'Brouillon modifiable' : 'Editable draft',
    exact: true
  })).toBeDisabled();
  await expect(saved.getByRole('button', {
    name: fr ? 'Dupliquer le brouillon enregistré' : 'Duplicate saved draft',
    exact: true
  })).toBeDisabled();
  await expect(saved.getByRole('button', {
    name: fr ? 'Exporter le PDF enregistré (Premium)' : 'Export saved PDF (Premium)',
    exact: true
  })).toBeDisabled();
  await capture(page, prefix + '-free-readable-draft');
  page.once('dialog', dialog => dialog.accept());
  await saved.getByRole('button', {
    name: fr ? 'Supprimer le brouillon enregistré' : 'Delete saved draft',
    exact: true
  }).click();
  await expect(saved).toContainText(fr ? 'Brouillon supprimé' : 'Draft deleted');
  expect(await json(await request.get(api + '/preparation/cases/' + id + '/drafts', {
    headers: a.headers
  }))).toEqual([]);
  const b = await commandAccount(request, 'prep-other' + lang + width);
  await page.evaluate(session => {
    localStorage.setItem('token', session.access_token);
    localStorage.setItem('current_user', JSON.stringify(session.user));
    window.dispatchEvent(new Event('nbai-auth-state-refresh'));
  }, b.session);
  await page.goto('/self/application?case_id=' + id);
  await expect(page.getByRole('alert')).toContainText(fr ? 'n’a pas pu' : 'could not');
  await expect(page.getByText('Synthetic family preparation', {
    exact: true
  })).toHaveCount(0);
  expect(failures).toEqual([]);
});
