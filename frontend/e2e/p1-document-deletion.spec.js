import { test, expect } from './fixtures';

const api = 'http://127.0.0.1:8010';
for (const language of ['en', 'fr']) {
  test(`Free owner can delete a saved draft ${language}`, async ({ page, request }) => {
    test.setTimeout(180000);
    const email = `p1-delete-${Date.now()}-${language}@example.com`;
    const password = 'Synthetic-P1-Deletion-2026!';
    expect((await request.post(api + '/auth/register', { data: { email, password } })).status()).toBe(200);
    const session = await (await request.post(api + '/auth/login', { form: { username: email, password } })).json();
    const headers = { Authorization: `Bearer ${session.access_token}` };
    const requirements = await (await request.get(api + '/disclosures/requirements')).json();
    for (const disclosure of requirements.required_disclosures) {
      expect((await request.post(api + '/disclosures/accept', { headers, data: disclosure })).ok()).toBeTruthy();
    }
    expect((await request.put(api + '/profiles/me', { headers, data: {
      first_name: 'Synthetic', last_name: 'Owner', nationality: 'France', current_country: 'France',
      current_city: 'Paris', marital_status: 'single', age: 29, education: 'master',
      language_score: 9, english_language_score: 9, experience_years: 3,
      occupation: 'Administrative officer', noc_code: '13100', preferred_language: language,
      preferred_province: 'Ontario',
    } })).ok()).toBeTruthy();
    const title = `Synthetic saved draft ${language}`;
    const created = await request.post(api + '/documents/', { headers, data: {
      document_type: 'letter_of_explanation', title, language, content: 'Synthetic draft only.',
    } });
    expect(created.status()).toBe(200);
    const doc = await created.json();
    const access = await (await request.get(api + '/billing/access', { headers })).json();
    expect(access.is_free).toBe(true);
    expect(access.can_download_document_docx).toBe(false);
    await page.addInitScript(({ session, language }) => {
      localStorage.setItem('token', session.access_token);
      localStorage.setItem('current_user', JSON.stringify(session.user));
      localStorage.setItem('user', JSON.stringify(session.user));
      localStorage.setItem('language', language);
      localStorage.setItem('i18nextLng', language);
    }, { session, language });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/documents/generator');
    await page.getByRole('button', { name: language === 'fr' ? 'Compris' : 'Got it', exact: true }).click();
    await page.getByRole('button').filter({ hasText: title }).click();
    const deleted = page.waitForResponse(r => r.url() === `${api}/documents/${doc.id}` && r.request().method() === 'DELETE');
    await page.getByRole('button', { name: language === 'fr' ? 'Supprimer' : 'Delete', exact: true }).click();
    expect((await deleted).status()).toBe(200);
    await expect(page.getByRole('button').filter({ hasText: title })).toHaveCount(0);
    expect((await request.get(`${api}/documents/${doc.id}`, { headers })).status()).toBe(404);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
