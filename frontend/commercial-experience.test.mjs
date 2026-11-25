import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./src/utils/onboardingWorkspace.js',import.meta.url),'utf8');
const {essentialProfile,canEnterWorkspace,onboardingObjectives}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('progressive entry contains only actual essential identity, never assessment placeholders',()=>{
 const values={first_name:' Camille ',last_name:' Synthetic ',current_country:' Canada ',preferred_language:'fr',age:28,noc_code:'13100',education:'bachelor'};
 assert.deepEqual(essentialProfile(values),{first_name:'Camille',last_name:'Synthetic',current_country:'Canada',preferred_language:'fr'});
 assert.equal(canEnterWorkspace(values),true);
 for(const field of ['first_name','last_name','current_country','preferred_language'])assert.equal(canEnterWorkspace({...values,[field]:'  '}),false);
 assert.equal(canEnterWorkspace({...values,preferred_language:'de'}),false);
 assert.deepEqual(essentialProfile({}),{first_name:'',last_name:'',current_country:'',preferred_language:''});
});
test('all seven objectives retain existing destinations and only supported application types',()=>{
 assert.equal(onboardingObjectives.length,7);
 assert.equal(onboardingObjectives.find(x=>x.id==='explore').caseType,undefined);
 assert.equal(onboardingObjectives.find(x=>x.id==='citizenship').caseType,undefined);
 assert.deepEqual(onboardingObjectives.filter(x=>x.caseType).map(x=>x.caseType).sort(),['permanent_residence','spousal_sponsorship','study_permit','visitor_visa','work_permit']);
 for(const item of onboardingObjectives)assert.ok(item.en&&item.fr&&item.path.startsWith('/'));
});
