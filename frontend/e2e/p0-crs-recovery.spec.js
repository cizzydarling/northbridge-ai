import { test, expect } from './fixtures';
const api='http://127.0.0.1:8010';

for (const language of ['en','fr']) {
  test(`November deterministic CRS results and detached scenario ${language}`,async ({page,request})=>{
    test.setTimeout(180000); // Same budget as the existing complete preparation flow.
    const email=`sprint2-crs-recovery-${Date.now()}-${language}@example.com`;
    const password='Synthetic-P0-Recovery-2026!';
    expect((await request.post(api+'/auth/register',{data:{email,password}})).ok()).toBeTruthy();
    const session=await (await request.post(api+'/auth/login',{form:{username:email,password}})).json();
    const headers={Authorization:`Bearer ${session.access_token}`};
    const requirements=await (await request.get(api+'/disclosures/requirements')).json();
    for(const disclosure of requirements.required_disclosures)
      expect((await request.post(api+'/disclosures/accept',{headers,data:disclosure})).ok()).toBeTruthy();
    expect((await request.put(api+'/profiles/me',{headers,data:{first_name:'Synthetic',last_name:'Owner',
      nationality:'France',current_country:'France',current_city:'Paris',marital_status:'single',age:29,
      education:'master',experience_years:3,occupation:'Administrative officer',noc_code:'13100',preferred_province:'Ontario'}})).ok()).toBeTruthy();
    const exam=language==='en'?{language:'en',exam:'ielts_general',edition:'general_training_original',raw_scores:{listening:8,reading:7,writing:7,speaking:7}}:
      {language:'fr',exam:'tcf_canada',edition:'tcf_canada',raw_scores:{listening:523,reading:524,writing:14,speaking:14}};
    const created=await request.post(api+'/language-assessments',{headers,data:{...exam,test_date:new Date().toISOString().slice(0,10)}});
    expect(created.status()).toBe(201);
    expect((await request.put(api+'/language-assessments/current/'+language,{headers,data:{assessment_id:(await created.json()).id}})).ok()).toBeTruthy();
    const context=await (await request.get(api+'/application-cases/context',{headers})).json();
    const url=api+`/preparation/cases/${context.case_id}/crs-inputs`;
    const saved=await (await request.get(url,{headers})).json();
    const facts={age:29,education:'master',education_evidence_current:true,spouse_status:'none',first_language:language,
      no_second_language_test:true,language_evidence_current:true,canadian_work_years:0,foreign_work_years:3,
      foreign_work_qualified:true,certificate_of_qualification:false,provincial_nomination:false,
      canadian_education:'none',sibling_in_canada:false,additional_evidence_qualified:true,has_qualifying_offer:false};
    expect((await request.put(url,{headers,data:{revision:saved.revision,facts}})).ok()).toBeTruthy();
    await page.addInitScript(({session,language})=>{
      localStorage.setItem('token',session.access_token);
      localStorage.setItem('current_user',JSON.stringify(session.user));localStorage.setItem('user',JSON.stringify(session.user));
      localStorage.setItem('language',language);localStorage.setItem('i18nextLng',language);
    },{session,language});
    await page.setViewportSize({width:390,height:844});
    await page.goto('/strategy');
    await page.getByRole('button',{name:language==='fr'?'Compris':'Got it',exact:true}).first().click();
    const region=page.getByRole('region',{name:language==='fr'?'Préparation des données SCG':'CRS input readiness'});
    await region.getByLabel(language==='fr'?'Âge du scénario (facultatif)':'Scenario age (optional)',{exact:true}).fill('30');
    const calculated=page.waitForResponse(r=>r.url()===api+'/assessments/crs'&&r.request().method()==='POST');
    await region.getByRole('button',{name:language==='fr'?'Vérifier les preuves manquantes':'Check missing evidence',exact:true}).click();
    const result=await (await calculated).json();
    const expected=language==='fr'?494:469;
    expect(result.baseline.score).toBe(expected);
    expect(result.score_difference).toBe(-5);
    expect(result.writes).toBe(false);
    await expect(region).toContainText(`${expected} / 1270`);
    await expect(region).toContainText(language==='fr'?'Estimation du scénario non enregistré':'Unsaved scenario estimate');
    await expect(region).toContainText(language==='fr'?'indépendamment de l’IA':'independently of AI');
    await expect(region.getByLabel(language==='fr'?'Totaux des sections SCG':'CRS section totals')).toContainText('369');
    expect((await (await request.get(url,{headers})).json()).facts.age).toBe(29);
    expect((await (await request.get(api+'/profiles/me',{headers})).json()).age).toBe(29);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
  });
}
