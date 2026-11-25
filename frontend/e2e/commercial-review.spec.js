import process from 'node:process';
import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
const api='http://127.0.0.1:8010';
for(const lang of ['en','fr'])test(`Sprint 7 review hierarchy ${lang}`,async({page,request})=>{
 const a=await commandAccount(request,'sprint7-review-'+lang);await commandLogin(page,a.session,lang);expect((await request.post(api+'/_test/sprint2-access',{headers:a.headers,data:{plan:'individual_pro'}})).ok()).toBeTruthy();
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:width===390?844:1000});await page.goto('/documents/review');await page.waitForLoadState('networkidle');const heading=page.getByRole('heading',{level:1});await expect(heading).toBeVisible();const selector=page.locator('details summary').filter({hasText:lang==='fr'?'Choisir un brouillon de dossier enregistré':'Choose a saved case draft'});expect((await heading.boundingBox()).y).toBeLessThan((await selector.boundingBox()).y);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`${process.env.NBAI_COMMERCIAL_EVIDENCE_DIR||'../docs/commercial-experience-v2/sprint-7/after'}/${lang}-${width}-review.png`,fullPage:true});
 }
});
