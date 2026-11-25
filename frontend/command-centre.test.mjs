import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {commandObjective,commandRoadmap,profileState,preparationState,profileFields} from './src/utils/commandCentre.js';
test('supported objectives use existing functional destinations; no invented citizenship case or eligibility',()=>{
  const types=['permanent_residence','study_permit','work_permit','visitor_visa','spousal_sponsorship'];
  assert.equal(new Set(types.map(t=>commandObjective(t).key)).size,5);
  for(const type of types)assert.ok(commandObjective(type).resource.startsWith('/'));
  for(const type of ['study_permit','work_permit','visitor_visa','spousal_sponsorship'])assert.ok(!commandObjective(type).assessment.includes('assess-my-options'));
  assert.equal(commandObjective('citizenship').key,'explore');assert.equal(commandObjective(null).key,'explore');
});
test('complete profile means field presence only; no score or percentage is inferred',()=>{
  assert.equal(profileState(null),'unavailable');assert.equal(profileState({first_name:'Synthetic'}),'incomplete');
  assert.equal(profileState(Object.fromEntries(profileFields.map(k=>[k,k==='experience_years'?0:'Synthetic']))),'added');
});
test('roadmap distinguishes no saved work from a source failure and keeps case-scoped form links',()=>{
  const base={profile:null,caseId:7,caseType:'study_permit',saved:null,savedState:'unknown',drafts:null,documents:null};
  assert.equal(preparationState(base),'unavailable');
  assert.deepEqual(commandRoadmap(base).map(s=>s.state),['unavailable','available','unavailable','unavailable']);
  const known={...base,savedState:'absent',drafts:[],documents:[]};assert.equal(preparationState(known),'empty');
  assert.equal(commandRoadmap(known)[2].path,'/forms?case_id=7');
  assert.equal(preparationState({...known,saved:{id:2}}),'saved');
  assert.ok(!JSON.stringify(commandRoadmap(known)).match(/percentage|probability|score/));
});
test('shared shell and command-centre source retain clean UTF-8 French text',()=>{
  for(const path of ['src/components/Layout.jsx','src/components/CommandCentre.jsx','src/locales/fr.json']){
    const source=fs.readFileSync(new URL('./'+path,import.meta.url),'utf8');
    assert.ok(!/Ã|â€|Â[\s\u00a0©®]/.test(source),path);
  }
});
