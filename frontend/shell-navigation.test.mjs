import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { navigationForRole, activeNavigation, workspaceNavigation } from './src/navigation/workspaceNavigation.js';
import { normalizePreparationFacts, preparationTasks } from './src/utils/preparationNextAction.js';

const old = JSON.parse(fs.readFileSync(new URL('../docs/commercial-experience-v2/inventory.json', import.meta.url)));
const loc = path => { const u = new URL(path, 'https://local.invalid'); return {pathname:u.pathname,search:u.search,hash:u.hash}; };
test('all 23 historical menu targets remain unique and reachable; admin stays role restricted', () => {
  const all = workspaceNavigation.flatMap(g => g.items).filter(i => i.path);
  for (const item of old.navigation) assert.ok(all.some(i => i.path === item.path), item.path);
  assert.equal(new Set(all.map(i => i.path)).size, all.length);
  assert.ok(!navigationForRole('individual').some(g => g.adminOnly));
  assert.ok(navigationForRole('admin').some(g => g.adminOnly));
  assert.deepEqual(navigationForRole('agent'), navigationForRole('individual'));
});
test('active matching distinguishes query/hash destinations, extra case parameters and nested paths', () => {
  for (const [path,id] of [
    ['/profile','profile'], ['/pricing?source=shell','billing'], ['/official-finders','tests'], ['/profile?section=language#language-evidence','language'],
    ['/official-finders?tab=tests&case_id=4','tests'], ['/official-finders?tab=schools','schools'],
    ['/strategy#immigration-updates','updates'], ['/strategy#assess-my-options','assess'],
    ['/strategy/simulator','explore'], ['/documents/generator?case_id=7','generator'],
    ['/career-match/saved','career'], ['/citizenship/quiz','citizenship'], ['/billing/success','billing']
  ]) assert.equal(activeNavigation(loc(path))?.id,id,path);
  assert.equal(activeNavigation(loc('/profile-other')),null);
});
test('all 39 route declarations preserved in App.jsx', () => {
  const app=fs.readFileSync(new URL('./src/App.jsx',import.meta.url),'utf8');
  const routes=[...app.matchAll(/<Route\s+path="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(routes,old.frontend_routes.map(r=>r.path));
});
test('navigation translation keys resolve equally in English and French', () => {
  const en=JSON.parse(fs.readFileSync(new URL('./src/locales/en.json',import.meta.url)));
  const fr=JSON.parse(fs.readFileSync(new URL('./src/locales/fr.json',import.meta.url)));
  const flatten=(v,p='')=>Object.entries(v).flatMap(([k,x])=>x&&typeof x==='object'?flatten(x,p+k+'.'):[p+k]);
  assert.deepEqual(flatten(en).sort(),flatten(fr).sort());
  for(const group of workspaceNavigation) for(const key of [group.labelKey,...group.items.flatMap(i=>[i.labelKey,...(i.noteKey?[i.noteKey]:[])])])
    for(const dictionary of [en,fr]) assert.equal(typeof key.split('.').reduce((o,k)=>o?.[k],dictionary),'string',key);
});
const context={case_id:4,case:{id:4,owner_user_id:3,application_type:'permanent_residence'},family_size:1};
const facts=language=>normalizePreparationFacts({userId:3,context,language});
test('missing selection, unavailable response, invalid selection and unusable evidence are distinct', () => {
  assert.equal(facts(null).languageState,'unknown');
  assert.equal(facts({selected:{},assessments:[]}).languageState,'missing');
  assert.equal(facts({selected:{english:88},assessments:[]}).languageState,'unknown');
  assert.equal(facts({selected:{english:8},assessments:[{id:8,status:'expired'}]}).languageState,'needs_review');
  assert.equal(facts({selected:{english:8},assessments:[{id:8,usable:true}]}).languageState,'recorded');
  assert.equal(preparationTasks(facts(null))[0].id,'language-unavailable');
  assert.equal(preparationTasks(facts({selected:{},assessments:[]}))[0].id,'language-missing');
});
test('owned incomplete profile prompts review; absent or failed profile never becomes incomplete', () => {
  assert.ok(!preparationTasks(facts(null)).some(t=>t.id==='profile'));
  const f=normalizePreparationFacts({userId:3,context,profile:{user_id:3,first_name:'Synthetic'}});
  assert.equal(preparationTasks(f)[0].id,'profile');
  assert.throws(()=>normalizePreparationFacts({userId:9,context}));
  assert.throws(()=>normalizePreparationFacts({userId:3,context,profile:{user_id:9}}));
  for(const task of preparationTasks(f)) assert.ok(!/score|probability|\d+%/.test(task.label));
});
