import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
import fs from 'node:fs';
for(const language of ['en','fr'])test(`Sprint 4 unexpected source 404 is unavailable, never empty ${language}`,async({page,request})=>{
 await page.setViewportSize({width:1440,height:1000});
 const a=await commandAccount(request,'prep-source-'+language);await commandLogin(page,a.session,language);const fr=language==='fr';
 await page.route(url=>url.pathname==='/self/application/saved',route=>route.fulfill({status:404,json:{detail:'Synthetic source unavailable'}}));
 await page.goto('/self/application');await expect(page.getByTestId('preparation-workspace')).toHaveAttribute('data-state','ready');
 const forms=page.locator('.prep-summary-grid section').first();await expect(forms).toContainText(fr?'Indisponible':'Unavailable');await expect(forms).not.toContainText(fr?'Non commencés':'Not started');
 await expect(page.getByRole('status')).toContainText(fr?'ne sont pas considérés comme vides':'not treated as empty');
 await page.screenshot({path:'../docs/commercial-experience-v2/sprint-4/after/'+language+'-1440-unavailable-forms-source.png',fullPage:true});
 await page.unrouteAll();
 let calls=[];page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:8010'))calls.push({path:new URL(r.url()).pathname,method:r.method()});});
 await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');await page.waitForLoadState('networkidle');expect(calls).toHaveLength(8);const dashboard=[...calls];calls=[];
 await page.goto('/strategy#assess-my-options');await expect(page.locator('.assessment-tabs')).toBeVisible();await page.waitForLoadState('networkidle');expect(calls).toHaveLength(6);
 fs.writeFileSync('../docs/commercial-experience-v2/sprint-4/source-status-'+language+'.json',JSON.stringify({dashboard,assessment:calls},null,2));
});
