import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
import fs from 'node:fs';
import path from 'node:path';
const api='http://127.0.0.1:8010';
const screenshots=path.resolve('../docs/commercial-experience-v2/sprint-3/screenshots');
for(const language of ['en','fr'])test(`unavailable sources are distinct from empty evidence; explanation containment ${language}`,async({page,request})=>{
 const a=await commandAccount(request,'assessment-unavailable-'+language);await commandLogin(page,a.session,language);await page.setViewportSize({width:390,height:844});
 await page.route('**/profiles/me',route=>route.fulfill({status:503,json:{detail:'Synthetic unavailable source'}}));
 await page.route('**/language-assessments',route=>route.fulfill({status:503,json:{detail:'Synthetic unavailable source'}}));
 await page.goto('/strategy#assess-my-options');await expect(page.locator('.assessment-context')).toBeVisible();
 const profile=page.locator('.assessment-card').filter({has:page.getByRole('heading',{name:language==='fr'?'Profil enregistré':'Recorded profile',exact:true})});
 await expect(profile).toContainText(language==='fr'?'Indisponible':'Unavailable');await expect(profile).not.toContainText(language==='fr'?'Non ajouté':'Not added');
 await expect(page.locator('.assessment-content')).toContainText(language==='fr'?'Preuves linguistiques indisponibles':'Language evidence unavailable');
 const response=page.waitForResponse(r=>r.url()===api+'/ai/chat');
 await page.getByRole('button',{name:language==='fr'?'Comprendre le classement et les preuves avec l’IA':'Explain ranking and evidence with AI',exact:true}).click();
 const body=await(await response).json();expect(body.response_mode).toBe('official_handoff');expect(body.ai_status).toBe('not_requested');
 await expect(page.locator('.assessment-help')).toContainText(body.reply);await expect(page.locator('.assessment-help')).toContainText(language==='fr'?'aucun calcul par l’IA':'no AI calculation');
 await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});fs.mkdirSync(screenshots,{recursive:true});await page.screenshot({path:path.join(screenshots,`${language}-unavailable-explanation.png`),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('household context follows the active work objective and preserves preparation case links',async({page,request})=>{
 const a=await commandAccount(request,'assessment-household');
 const member=await request.post(api+'/households/members',{headers:a.headers,data:{first_name:'Synthetic child',relationship_to_primary:'child'}});expect(member.ok()).toBe(true);
 const created=await request.post(api+'/application-cases',{headers:a.headers,data:{application_type:'work_permit',case_title:'Synthetic work and household',members:[{household_member_id:(await member.json()).id,participation:'accompanying'}]}});expect(created.ok()).toBe(true);
 await commandLogin(page,a.session);await page.goto('/strategy#assess-my-options');await expect(page.locator('.assessment-context')).toContainText('Synthetic work and household');await expect(page.locator('.assessment-context')).toContainText('Household · 2');
 await expect(page.locator('.assessment-primary')).toHaveAttribute('href','/career-match');
 await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});await page.screenshot({path:path.join(screenshots,'work-household.png'),fullPage:true});
 await page.locator('.assessment-tabs a').last().click();await page.getByRole('button',{name:'Load existing strategy information',exact:true}).click();await expect(page.locator('.assessment-content')).toContainText('Optional identity evidence review');await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(screenshots,'strategy-household-evidence.png'),fullPage:true});await page.locator('.assessment-content a[href^="/forms?case_id="]').click();await expect(page).toHaveURL(/\/forms\?case_id=\d+$/);await page.waitForLoadState('networkidle');await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(screenshots,'strategy-to-forms.png'),fullPage:true});
});

test('delayed old-account explanation cannot cross an account switch',async({page,request})=>{
 const a=await commandAccount(request,'assessment-old-ai'),b=await commandAccount(request,'assessment-new-ai');await commandLogin(page,a.session);await page.goto('/strategy#assess-my-options');await expect(page.locator('.assessment-context')).toBeVisible();
 let release,entered;const held=new Promise(resolve=>{release=resolve;}),started=new Promise(resolve=>{entered=resolve;});
 await page.route('**/ai/chat',async route=>{const response=await route.fetch();entered();await held;await route.fulfill({response});});
 try{
  await page.getByRole('button',{name:'Explain ranking and evidence with AI',exact:true}).click();await started;
  await page.evaluate(session=>{localStorage.setItem('token',session.access_token);localStorage.setItem('current_user',JSON.stringify(session.user));localStorage.setItem('user',JSON.stringify(session.user));window.dispatchEvent(new Event('nbai-bootstrap-refresh'));},b.session);
  await expect(page.locator('.assessment-context')).toBeVisible();release();await expect(page.locator('.assessment-help [role="status"]')).toHaveCount(0);
 }finally{release();await page.unrouteAll({behavior:'wait'});}
});
