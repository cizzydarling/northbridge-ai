import test from 'node:test';
import assert from 'node:assert/strict';
import {assessmentTab,assessmentLink,assessmentEntry,scenarioFacts} from './src/utils/assessmentWorkspace.js';
test('assessment deep links preserve unrelated query state and simulator history',()=>{
 const location={pathname:'/strategy',search:'?case_id=7&source=overview',hash:'#assess-my-options'};
 assert.equal(assessmentEntry(location),true);
 assert.equal(assessmentTab(location),'overview');
 assert.equal(assessmentLink(location,'crs'),'/strategy?case_id=7&source=overview&assessment=crs#assess-my-options');
 assert.equal(assessmentTab({...location,pathname:'/strategy/simulator'}),'simulations');
 assert.equal(assessmentEntry({...location,hash:'#immigration-updates'}),false);
});
test('scenario copies retain qualifications, zero values, and dated history precedence',()=>{
 const baseline={age:29,canadian_work_years:0,foreign_work_years:3,foreign_work_qualified:false};
 const snapshot=structuredClone(baseline);
 assert.deepEqual(scenarioFacts(baseline,{age:'30',foreign_work_years:'0',education:'master'}),{...baseline,age:30,foreign_work_years:0,education:'master'});
 assert.deepEqual(baseline,snapshot);
 assert.equal(scenarioFacts({...baseline,work_periods:[]},{canadian_work_years:'3'}).canadian_work_years,0);
 assert.equal(scenarioFacts(baseline,{provincial_nomination:'false'}).provincial_nomination,false);
});

test('profile and CRS differences retain independent declarations without mutation',async()=>{
 const {evidenceDifferences}=await import('./src/utils/assessmentEvidence.js');
 const profile={age:28,education:'bachelor'},facts={age:29,education:'master'};
 assert.deepEqual(evidenceDifferences(profile,facts).map(item=>item.key),['age','education']);
 assert.deepEqual(evidenceDifferences(profile,{...profile}),[]);
 assert.deepEqual(evidenceDifferences(null,facts),[]);
 assert.equal(profile.age,28);assert.equal(facts.age,29);
});
