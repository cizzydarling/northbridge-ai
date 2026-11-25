import {test,expect} from './fixtures';
import {commandAccount,commandLogin} from './command-fixtures';
import fs from 'node:fs';
import {Buffer} from 'node:buffer';
import {unzipSync,strFromU8} from 'fflate';
import {createHash} from 'node:crypto';
const api='http://127.0.0.1:8010';
async function json(r){expect(r.ok(),await r.text()).toBeTruthy();return r.json();}
for(const lang of ['en','fr'])test(`Sprint 8 retained standalone and Forms export contents ${lang}`,async({page,request})=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);const fr=lang==='fr',a=await commandAccount(request,'release8-persist-'+lang);await commandLogin(page,a.session,lang);
 await json(await request.post(api+'/_test/sprint2-access',{headers:a.headers,data:{plan:'individual_pro',confirmed_email:true}}));
 // Exercise every supported case type with actual JSON export contents, not only filenames.
 const cases=[];
 for(const type of ['permanent_residence','study_permit','work_permit','visitor_visa','spousal_sponsorship']){
  const c=await json(await request.post(api+'/application-cases',{headers:a.headers,data:{application_type:type,case_title:'Synthetic '+type}}));
  cases.push(c);
  const payload={case_id:c.id,application_type:type==='permanent_residence'?'express_entry':type,language:lang,application_data:{first_name:'Synthetic Export',preparation_note:'SOURCE_ONLY_EXPORT_MARKER'},download_format:'json'};
  const preview=await json(await request.post(api+'/forms/package/preview',{headers:a.headers,data:payload}));expect(preview.forms.length).toBeGreaterThan(0);
  const response=await request.post(api+'/forms/package/download',{headers:a.headers,data:payload});expect(response.ok(),await response.text()).toBeTruthy();const content=await response.text();expect(content).toContain(a.profile.first_name);expect(JSON.parse(content).family_mapping_status).toBe('REQUIRES RULE VERIFICATION');expect(JSON.parse(content).family_context.case_id).toBe(c.id);
 }
 const record=await json(await request.post(api+'/self-documents/',{headers:a.headers,data:{matter_type:'case_'+cases[0].id,document_key:'release8_integrity',document_name:'Synthetic replacement evidence',required:false}}));
 for(const marker of ['FIRST_SYNTHETIC_BYTES','REPLACEMENT_SYNTHETIC_BYTES']){
  const bytes=Buffer.from('%PDF-1.4\n'+marker+'\n%%EOF');await json(await request.post(api+'/self-documents/'+record.id+'/upload',{headers:a.headers,multipart:{file:{name:'synthetic.pdf',mimeType:'application/pdf',buffer:bytes}}}));const response=await request.get(api+'/self-documents/'+record.id+'/file',{headers:a.headers});expect(response.ok()).toBe(true);expect(await response.body()).toEqual(bytes);
 }
 const b=await commandAccount(request,'release8-other-'+lang);expect((await request.get(api+'/self-documents/'+record.id+'/file',{headers:b.headers})).status()).toBe(404);
 await json(await request.delete(api+'/self-documents/'+record.id+'/file',{headers:a.headers}));expect((await request.get(api+'/self-documents/'+record.id+'/file',{headers:a.headers})).status()).toBe(404);await json(await request.delete(api+'/self-documents/'+record.id,{headers:a.headers}));
 await page.goto('/applications?case_id='+cases[0].id);const switchStart=Date.now();await page.getByRole('button',{name:/Synthetic study_permit/}).click();await expect(page.getByLabel(fr?'Titre de la demande':'Case title',{exact:true})).toHaveValue('Synthetic study_permit');const switchMs=Date.now()-switchStart;
 await page.goto('/documents/generator?draft_scope=standalone');await page.locator('.standalone-editor textarea').first().fill(fr?'Reformulez seulement une liste datée de questions.':'Only rephrase a dated list of questions.');const generated=page.waitForResponse(r=>new URL(r.url()).pathname==='/ai/generate-document'&&r.request().method()==='POST');await page.getByRole('button',{name:fr?'Générer le document':'Generate document',exact:true}).click();expect((await generated).ok()).toBe(true);
 const editor=page.locator('.standalone-editor textarea[rows="18"]');await expect(editor).toBeVisible();const edited=fr?'Je garde une liste datée de questions. MODIFICATION_SYNTHÉTIQUE_8342':'I keep a dated list of questions. SYNTHETIC_EDIT_8342';await editor.fill(edited);await page.getByRole('button',{name:fr?'Enregistrer':'Save',exact:true}).click();await expect(page.getByText(fr?'Brouillon enregistré.':'Draft saved.',{exact:true})).toBeVisible();
 const rows=await json(await request.get(api+'/documents/',{headers:a.headers}));const saved=rows.find(r=>r.application_case_id===null);expect(saved).toBeTruthy();expect((await json(await request.get(api+'/documents/'+saved.id,{headers:a.headers}))).content).toBe(edited);
 await page.reload();await page.locator('.standalone-editor button').filter({hasText:saved.title}).first().click();await expect(editor).toHaveValue(edited);
 await page.locator('.standalone-editor .prep-review-ack input').check();const download=page.waitForEvent('download');await page.getByRole('button',{name:fr?'Télécharger Word':'Download Word',exact:true}).click();const file=await download,parts=unzipSync(fs.readFileSync(await file.path()));expect(strFromU8(parts['word/document.xml'])).toContain(fr?'MODIFICATION_SYNTHÉTIQUE_8342':'SYNTHETIC_EDIT_8342');
 await json(await request.post(api+'/billing/dev/set-plan',{headers:a.headers,data:{plan:'premium',subscription_status:'active'}}));await page.reload();await page.locator('.standalone-editor button').filter({hasText:saved.title}).first().click();await page.locator('.standalone-editor .prep-review-ack input').check();const pdfDownload=page.waitForEvent('download');await page.getByRole('button',{name:fr?'Télécharger PDF':'Download PDF',exact:true}).click();const pdf=await pdfDownload,pdfBytes=fs.readFileSync(await pdf.path());expect(pdfBytes.subarray(0,5).toString()).toBe('%PDF-');expect(pdfBytes.toString('latin1')).toContain(fr?'MODIFICATION_SYNTHÉTIQUE_8342':'SYNTHETIC_EDIT_8342');
 // Review uses the exact saved text; no provider request is sent automatically.
 await page.getByRole('button',{name:fr?'Continuer vers la révision IA':'Continue to AI Review',exact:true}).click();await expect(page.locator('#preparation-review-content')).toHaveValue(edited);
 fs.writeFileSync(`../docs/commercial-experience-v2/sprint-8/${lang}-persistence.json`,JSON.stringify({forms_case_types:cases.map(c=>c.application_type),actual_json_contents_verified:true,standalone_saved_reopened:true,standalone_case_id:null,docx_contents_verified:true,pdf_contents_verified:true,docx_sha256:createHash('sha256').update(fs.readFileSync(await file.path())).digest('hex'),pdf_sha256:createHash('sha256').update(pdfBytes).digest('hex'),review_received_saved_text:true,case_switch_ms:switchMs,condition:'Local Chromium synthetic fixtures, explicit case-button click to title update; actual DOCX XML and uncompressed PDF text inspected'},null,2));
});
