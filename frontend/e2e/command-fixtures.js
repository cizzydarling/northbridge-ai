import { expect } from './fixtures';
const api='http://127.0.0.1:8010';
export async function commandAccount(request, suffix, complete=true) {
  const email=`sprint2-command-${suffix}-${Date.now()}@example.com`,password='Synthetic-Command-2026!';
  expect((await request.post(api+'/auth/register',{data:{email,password}})).ok()).toBeTruthy();
  const session=await(await request.post(api+'/auth/login',{form:{username:email,password}})).json();
  const headers={Authorization:'Bearer '+session.access_token};
  for(const item of (await(await request.get(api+'/disclosures/requirements')).json()).required_disclosures)
    expect((await request.post(api+'/disclosures/accept',{headers,data:item})).ok()).toBeTruthy();
  const profile={first_name:'Camille',last_name:'Synthetic',nationality:'France',current_country:'France',current_city:'Paris',marital_status:'single',preferred_language:'en',age:28,education:'bachelor',experience_years:3,occupation:'Administrative officer',noc_code:'13100',preferred_province:'Ontario'};
  if(complete)expect((await request.put(api+'/profiles/me',{headers,data:profile})).ok()).toBeTruthy();
  return {session,headers,profile};
}
export async function commandLogin(page,session,language='en') {
  await page.addInitScript(({session,language})=>{
    if(sessionStorage.getItem('command-seeded'))return;
    sessionStorage.setItem('command-seeded','1');
    localStorage.setItem('token',session.access_token);localStorage.setItem('current_user',JSON.stringify(session.user));localStorage.setItem('user',JSON.stringify(session.user));
    localStorage.setItem('language',language);localStorage.setItem('i18nextLng',language);localStorage.setItem('nbai_sop_guide_seen_v1','true');
    for(const k of ['strategy','documents','generator','forms'])localStorage.setItem('nbai_feature_guide_seen_v1_'+k,'true');
  },{session,language});
}
