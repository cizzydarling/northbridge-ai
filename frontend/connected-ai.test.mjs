import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantWorkspace,assistantResponse,assistantCaseId} from './src/utils/assistantWorkspace.js';
import {resourceDate} from './src/utils/resourcePresentation.js';
import {preparationTasks} from './src/utils/preparationNextAction.js';
import {profileState} from './src/utils/commandCentre.js';
test('context scope is presentation metadata, never raw profile or URL text',()=>{
 assert.equal(assistantWorkspace({pathname:'/strategy',hash:'#assess-my-options',search:'?content=private'}),'assessment');
 assert.equal(assistantWorkspace({pathname:'/language-practice'}),'learning');
 assert.equal(assistantWorkspace({pathname:'/strategy',hash:'#immigration-updates'}),'updates');
});
test('invalid explicit case never becomes an implicit active case',()=>{
 assert.equal(assistantCaseId(null),undefined);assert.equal(assistantCaseId('12'),12);
 for(const raw of ['0','-1','NaN','other','99999999999999999999'])assert.throws(()=>assistantCaseId(raw));
});
test('provider unavailable, application handoff and AI success cannot share a status',()=>{
 for(const [status,mode] of [['available','ai'],['unavailable','fallback'],['not_requested','official_handoff'],['not_requested','product_boundary']]) assert.equal(assistantResponse({reply:'Bounded explanation',ai_status:status,response_mode:mode}).status,status);
 assert.throws(()=>assistantResponse({reply:'Wrong',ai_status:'available',response_mode:'fallback'}));
 assert.throws(()=>assistantResponse({reply:'Missing status'}));
});
test('resource dates use explicit UTC; unavailable and timezone-unknown remain unknown',()=>{
 assert.equal(resourceDate(null),null);assert.equal(resourceDate('internal_identifier'),null);
 assert.equal(resourceDate('2026-11-25T12:00:00'),null);
 assert.equal(resourceDate('2026-02-30'),null);
 assert.ok(resourceDate('2026-11-25T12:00:00Z','fr').endsWith('UTC'));
});
test('profile next actions reuse the same field-presence contract without inferring evidence',()=>{
 assert.equal(profileState(null),'unavailable');
 assert.equal(preparationTasks({profile:null,caseId:3,caseType:'study_permit',languageState:'unknown'}).some(t=>t.id==='profile'),false);
 assert.equal(preparationTasks({profile:{first_name:'Synthetic'},caseId:3,caseType:'study_permit',languageState:'missing'}).some(t=>t.id==='profile'),true);
});
