import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
const api='http://127.0.0.1:8010';
for(const lang of ['en','fr'])for(const width of [390,768,1440])test(`command centre ${lang} ${width}: visible capabilities objective adaptation and semantics`,async({page,request},info)=>{
  const a=await commandAccount(request,lang+width);await commandLogin(page,a.session,lang);await page.setViewportSize({width,height:width===390?844:1000});
  let assessmentCalls=0;page.on('request',r=>{if(new URL(r.url()).pathname==='/assessments/crs')assessmentCalls++;});
  await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
  await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(page.getByRole('heading',{level:1})).toHaveText(lang==='fr'?'Bon retour, Camille.':'Welcome back, Camille.');
  await expect(page.locator('body')).not.toContainText(/Ã|â€|Â[\s\u00a0©®]/);
  const contrast=await page.evaluate(()=>{
    const rgb=value=>{const m=value.match(/[\d.]+/g);return m?m.slice(0,3).map(Number):[255,255,255];};
    const luminance=color=>rgb(color).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
    return ['.command-context h2','.command-assistant h2','.command-assistant a'].map(selector=>{
      const node=document.querySelector(selector),foreground=getComputedStyle(node).color;let parent=node,background;
      while(parent){background=getComputedStyle(parent).backgroundColor;if(background!=='rgba(0, 0, 0, 0)'&&background!=='transparent')break;parent=parent.parentElement;}
      const [a,b]=[luminance(foreground),luminance(background||'rgb(255,255,255)')].sort((x,y)=>x-y);
      return {selector,ratio:(b+.05)/(a+.05)};
    });
  });
  for(const result of contrast)expect(result.ratio,result.selector).toBeGreaterThanOrEqual(4.5);
  await info.attach('computed-contrast',{body:JSON.stringify(contrast),contentType:'application/json'});
  await expect(page.getByTestId('objective-assessment')).toContainText(lang==='fr'?'Aucun total n’est déduit ici':'No total is inferred here');
  const menu=page.getByRole('button',{name:lang==='fr'?'Ouvrir le menu':'Open menu',exact:true});
  if(width<1024)await menu.click();
  const primary=page.locator('.nb-shell-navigation:visible .nb-shell-primary');await expect(primary.getByRole('link')).toHaveCount(7);
  for(const link of await primary.getByRole('link').all()){
    await expect(link).toBeVisible();expect(await link.evaluate(n=>n.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    expect(await link.evaluate(node=>{const r=node.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&node.contains(document.elementFromPoint(r.x+30,r.y+r.height/2));})).toBe(true);
  }
  await expect(primary.locator('svg[aria-hidden="true"]')).toHaveCount(7);
  if(width<1024)await page.keyboard.press('Escape');
  const types=[['study_permit','schools'],['work_permit','career-match'],['spousal_sponsorship','program-references'],['visitor_visa','official-resources']];
  for(const [type,route] of types){
    expect((await request.post(api+'/application-cases',{headers:a.headers,data:{application_type:type,case_title:'Synthetic '+type}})).ok()).toBeTruthy();
    await page.reload();await expect(page.getByTestId('active-workspace')).toContainText('Synthetic '+type);
    await expect(page.getByTestId('pathway-discovery').getByRole('link')).toHaveAttribute('href',new RegExp(route));
    await expect(page.getByTestId('objective-assessment').locator('a[href*="assess-my-options"]')).toHaveCount(0);
  }
  expect(assessmentCalls).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('.command-centre')).not.toContainText(/\d+%|approval probability|pathways detected/i);
  await info.attach('dashboard-accessibility-tree',{body:await page.locator('main').ariaSnapshot(),contentType:'text/plain'});
  const unnamed=await page.locator('.command-centre').evaluate(root=>[...root.querySelectorAll('a,button')].filter(n=>n.getClientRects().length&&!n.textContent.trim()&&!n.getAttribute('aria-label')).map(n=>n.tagName));expect(unnamed).toEqual([]);
  if(width<1024)await menu.click();
  const nav=page.locator('.nb-shell-navigation:visible');const group=nav.locator('details').filter({has:page.locator('a[href="/dashboard#workspace-roadmap"]')});
  await group.locator('summary').click();let reads=0;const count=r=>{if(r.url().startsWith(api))reads++;};page.on('request',count);
  await nav.locator('a[href="/dashboard#workspace-roadmap"]').click();await expect(page.locator('#workspace-roadmap')).toBeFocused();
  expect(reads).toBe(0);page.off('request',count);
});

test('profile update invalidates the shared snapshot and restores the correct shell identity',async({page,request})=>{
  const a=await commandAccount(request,'profile-write');await commandLogin(page,a.session);
  await page.goto('/dashboard');await expect(page.getByTestId('premium-overview')).toHaveAttribute('data-state','ready');
  await page.goto('/profile');await page.locator('input[name="first_name"]').fill('UpdatedSynthetic');
  const write=page.waitForResponse(r=>new URL(r.url()).pathname==='/profiles/me'&&r.request().method()==='PATCH');
  await page.locator('button[type="submit"]').click();expect((await write).ok()).toBeTruthy();
  await page.locator('.nb-shell-navigation:visible a[href="/dashboard"]').click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Welcome back, UpdatedSynthetic.');
  await expect(page.locator('.nb-shell-identity')).toContainText('UpdatedSynthetic');
});

test('delayed old-account profile cannot cross a same-tab account switch or logout',async({page,request})=>{
  const a=await commandAccount(request,'late-a'),b=await commandAccount(request,'late-b');
  expect((await request.patch(api+'/profiles/me',{headers:a.headers,data:{first_name:'PRIVATE-A'}})).ok()).toBeTruthy();
  expect((await request.patch(api+'/profiles/me',{headers:b.headers,data:{first_name:'CURRENT-B'}})).ok()).toBeTruthy();
  await commandLogin(page,a.session);let release,entered;const gate=new Promise(r=>{release=r;}),started=new Promise(r=>{entered=r;});let held=false;
  await page.route('**/profiles/me',async route=>{
    if(!held&&route.request().headers().authorization==='Bearer '+a.session.access_token){held=true;const response=await route.fetch();entered();await gate;await route.fulfill({response});}
    else await route.continue();
  });
  try{
    await page.goto('/dashboard');await started;
    await page.evaluate(session=>{localStorage.setItem('token',session.access_token);localStorage.setItem('current_user',JSON.stringify(session.user));localStorage.setItem('user',JSON.stringify(session.user));window.dispatchEvent(new Event('nbai-bootstrap-refresh'));},b.session);
    await expect(page.getByRole('heading',{level:1})).toHaveText('Welcome back, CURRENT-B.');
    release();await expect(page.locator('.nb-shell-identity')).toContainText('CURRENT-B');await expect(page.locator('body')).not.toContainText('PRIVATE-A');
    await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page).toHaveURL(/\/auth$/);expect(await page.evaluate(()=>localStorage.getItem('token'))).toBeNull();
  }finally{release();await page.unrouteAll({behavior:'wait'});}
});
