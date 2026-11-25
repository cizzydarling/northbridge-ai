import { test, expect } from './fixtures';
import { workspaceNavigation } from '../src/navigation/workspaceNavigation';
const api='http://127.0.0.1:8010';
async function account(request, suffix) {
  const email=`sprint2-shell-${suffix}-${Date.now()}@example.com`,password='Synthetic-Shell-2026!';
  expect((await request.post(api+'/auth/register',{data:{email,password}})).ok()).toBeTruthy();
  const session=await(await request.post(api+'/auth/login',{form:{username:email,password}})).json();
  const headers={Authorization:'Bearer '+session.access_token};
  for(const d of (await(await request.get(api+'/disclosures/requirements')).json()).required_disclosures)
    expect((await request.post(api+'/disclosures/accept',{headers,data:d})).ok()).toBeTruthy();
  expect((await request.put(api+'/profiles/me',{headers,data:{first_name:'Synthetic',last_name:'Shell',nationality:'France',current_country:'France',current_city:'Paris',marital_status:'single',preferred_language:'en',age:28,education:'bachelor',experience_years:3,occupation:'Administrative officer',noc_code:'13100',preferred_province:'Ontario'}})).ok()).toBeTruthy();
  const context=await(await request.get(api+'/application-cases/context',{headers})).json();
  return {session,headers,context};
}
async function login(page,session,lang) {
  await page.addInitScript(({session,lang})=>{
    if(sessionStorage.getItem('shell-seeded'))return;
    sessionStorage.setItem('shell-seeded','1');
    localStorage.setItem('token',session.access_token);localStorage.setItem('current_user',JSON.stringify(session.user));localStorage.setItem('user',JSON.stringify(session.user));
    localStorage.setItem('language',lang);localStorage.setItem('i18nextLng',lang);localStorage.setItem('nbai_sop_guide_seen_v1','true');
    for(const k of ['strategy','documents','generator','forms'])localStorage.setItem('nbai_feature_guide_seen_v1_'+k,'true');
  },{session,lang});
}
for(const lang of ['en','fr']) for(const width of [390,1440]) {
  test(`journey shell ${lang} ${width}: navigation history keyboard session and request neutrality`,async({page,request},info)=>{
    const a=await account(request,lang+width);await login(page,a.session,lang);
    await page.setViewportSize({width,height:width===390?844:1000});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
    await expect(page.locator('.premium-next-action h2')).toHaveText(lang==='fr'?'Vérifier la sélection des preuves linguistiques':'Review language evidence selection');
    const menu=page.getByRole('button',{name:lang==='fr'?'Ouvrir le menu':'Open menu',exact:true});
    if(width<1024)await menu.click();
    const nav=page.locator('.nb-shell-navigation:visible');
    const expected=workspaceNavigation.filter(g=>!g.adminOnly).flatMap(g=>g.items).filter(i=>i.path);
    for(const item of expected)await expect(nav.locator(`a[href="${item.path}"]`)).toHaveCount(1);
    await expect(nav.locator('a[href="/admin/promo-codes"]')).toHaveCount(0);
    let calls=0;const count=r=>{if(r.url().startsWith(api))calls++;};page.on('request',count);
    for(const details of await nav.locator('details').all()) {await details.locator('summary').click();await details.locator('summary').click();}
    const firstGroup=nav.locator('details').first();
    await firstGroup.locator('summary').focus();await page.keyboard.press('Enter');await expect(firstGroup).toHaveAttribute('open','');
    await page.keyboard.press('Space');await expect(firstGroup).not.toHaveAttribute('open','');
    expect(calls).toBe(0);page.off('request',count);
    const discover=nav.locator('details').filter({has:page.locator('a[href="/strategy#assess-my-options"]')});
    await discover.locator('summary').click();
    await nav.locator('a[href="/strategy#assess-my-options"]').click();
    await expect(page).toHaveURL(/\/strategy#assess-my-options$/);
    if(width<1024)await expect(page.getByRole('dialog',{name:lang==='fr'?'Menu principal':'Main menu'})).toHaveCount(0);
    await expect(page.locator('#assess-my-options')).toBeFocused();
    if(width<1024)await menu.click();
    await expect(page.locator('.nb-shell-navigation:visible a[aria-current="page"]')).toHaveAttribute('href','/strategy#assess-my-options');
    if(width<1024) {
      const dialog=page.getByRole('dialog',{name:lang==='fr'?'Menu principal':'Main menu'});
      const focusables=dialog.locator('a[href]:visible,button:visible,summary:visible');
      await focusables.last().focus();await page.keyboard.press('Tab');await expect(focusables.first()).toBeFocused();
      await page.keyboard.press('Escape');await expect(menu).toBeFocused();
    }
    await page.goBack();await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
    await page.goForward();await expect(page).toHaveURL(/#assess-my-options$/);
    await page.reload();await expect(page).toHaveURL(/#assess-my-options$/);
    await expect(page.locator('#assess-my-options')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath(`shell-${lang}-${width}.png`),fullPage:false});
    await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
    if(width<1024)await menu.click();
    await page.getByRole('button',{name:lang==='fr'?'Se déconnecter':'Log out',exact:true}).click();
    await expect(page).toHaveURL(/\/auth$/);expect(await page.evaluate(()=>localStorage.getItem('token'))).toBeNull();
    expect(errors).toEqual([]);
  });
}
test('shell preserves valid Free Pro Premium access and case switching',async({page,request})=>{
  const a=await account(request,'plans');await login(page,a.session,'en');
  for(const plan of ['free','individual_pro','individual_premium']) {
    if(plan !== 'free') expect((await request.post(api+'/_test/sprint2-access',{headers:a.headers,data:{plan:'individual_pro',admin:false}})).ok()).toBeTruthy();
    expect((await request.post(api+'/billing/dev/set-plan',{headers:a.headers,data:{plan,subscription_status:plan==='free'?null:'active'}})).ok()).toBeTruthy();
    await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
    const access=await(await request.get(api+'/billing/access',{headers:a.headers})).json();
    expect(access.is_premium).toBe(plan==='individual_premium');
    expect(access.is_pro).toBe(plan!=='free');
    await expect(page.getByTestId('premium-availability')).toContainText('not offered for sale');
  }
  const other=await(await request.post(api+'/application-cases',{headers:a.headers,data:{application_type:'study_permit',case_title:'Synthetic second case'}})).json();
  expect((await request.post(api+`/application-cases/${other.id}/activate`,{headers:a.headers})).ok()).toBeTruthy();
  await page.reload();await expect(page.locator('.premium-case-hero')).toContainText('Synthetic second case');
  await expect(page.locator('.premium-next-action a').first()).toHaveAttribute('href','/profile?section=language#language-evidence');
});
