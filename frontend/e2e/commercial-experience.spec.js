import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
import fs from 'node:fs';
const out='../docs/commercial-experience-v2/sprint-7/after',api='http://127.0.0.1:8010';
for(const language of ['en','fr'])for(const width of [390,1440])test(`Sprint 7 rendered commercial ${language} ${width}`,async({page,request})=>{
 test.setTimeout(300000);fs.mkdirSync(out,{recursive:true});await page.setViewportSize({width,height:width===390?844:1000});
 await page.addInitScript(lang=>{localStorage.setItem('language',lang);localStorage.setItem('i18nextLng',lang);},language);
 for(const [name,url] of [['landing','/'],['registration','/auth']]){await page.goto(url);await page.waitForLoadState('networkidle');await page.screenshot({path:`${out}/${language}-${width}-${name}.png`,fullPage:true});}
 const a=await commandAccount(request,'sprint7-after-'+language+width);await commandLogin(page,a.session,language);await request.get(api+'/application-cases/context',{headers:a.headers});await request.post(api+'/_test/sprint2-access',{headers:a.headers,data:{plan:'individual_pro'}});
 const pages=[['onboarding','/onboarding'],['dashboard','/dashboard'],['assessment','/strategy#assess-my-options'],['simulations','/strategy?assessment=simulations#assess-my-options'],['household','/household'],['cases','/applications'],['forms','/forms'],['documents','/documents'],['writing','/documents/generator'],['review','/documents/review'],['explore','/strategy'],['career','/career-match'],['learning','/profile?section=learning'],['evidence','/profile?section=learning&learning=evidence'],['citizenship','/citizenship'],['assistant','/chat'],['updates','/strategy#immigration-updates'],['pricing','/pricing'],['institutions','/official-finders?tab=schools'],['test-centres','/official-finders?tab=tests']];
 for(const [name,url] of pages){await page.goto(url);await page.waitForLoadState('networkidle');await expect(page.locator('body')).not.toHaveText('Loading...');if(name==='pricing')await expect(page.getByRole('heading',{name:language==='fr'?'Forfaits et facturation':'Plans and billing',exact:true})).toBeVisible();await page.screenshot({path:`${out}/${language}-${width}-${name}.png`,fullPage:true});}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
