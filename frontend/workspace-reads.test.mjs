import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspaceReadPool } from './src/utils/workspaceReads.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
test('concurrent profile readers share transport and receive independent snapshots',async()=>{
  const pool=createWorkspaceReadPool(()=> 'A');let calls=0;const pending=deferred();
  const load=()=>{calls++;return pending.promise;};
  const a=pool.read('profile',load,{maxAge:2000}),b=pool.read('profile',load,{maxAge:2000});
  await Promise.resolve();assert.equal(calls,1);pending.resolve({name:'Synthetic'});
  const [x,y]=await Promise.all([a,b]);x.name='changed';assert.equal(y.name,'Synthetic');
});
test('short profile cache expires; fresh reads bypass settled values; context is never TTL cached',async()=>{
  let time=0,calls=0;const pool=createWorkspaceReadPool(()=> 'A',{now:()=>time});const load=async()=>({version:++calls});
  assert.equal((await pool.read('profile',load,{maxAge:2000})).version,1);
  assert.equal((await pool.read('profile',load,{maxAge:2000})).version,1);
  assert.equal((await pool.read('profile',load,{maxAge:2000,fresh:true})).version,2);
  time=3000;assert.equal((await pool.read('profile',load,{maxAge:2000})).version,3);
  await pool.read('context:current',load);await pool.read('context:current',load);assert.equal(calls,5);
});
test('account switching and logout reject both successful and failed old responses',async()=>{
  for(const end of ['B',null])for(const fail of [false,true]){
    let scope='A';const pool=createWorkspaceReadPool(()=>scope);const p=deferred();
    const result=pool.read('profile',()=>p.promise);await Promise.resolve();scope=end;
    if(fail)p.reject(new Error('old failure'));else p.resolve({name:'PRIVATE-A'});
    await assert.rejects(result,{code:'STALE_WORKSPACE_READ'});
    if(end)assert.deepEqual(await pool.read('profile',async()=>({name:'B'})),{name:'B'});
  }
});
test('rapid case changes invalidate pending context without changing profile scope',async()=>{
  const pool=createWorkspaceReadPool(()=> 'A');const old=deferred();
  const pending=pool.read('context:current',()=>old.promise);await Promise.resolve();
  pool.invalidate('context');const latest=await pool.read('context:current',async()=>({case_id:2}));
  old.resolve({case_id:1});await assert.rejects(pending,{code:'STALE_WORKSPACE_READ'});assert.equal(latest.case_id,2);
});
test('profile writes invalidate before and after mutation; stale reads cannot overwrite the update',async()=>{
  const pool=createWorkspaceReadPool(()=> 'A');const pending=deferred();
  const old=pool.read('profile',()=>pending.promise,{maxAge:2000});await Promise.resolve();pool.invalidate('profile');
  await pool.read('profile',async()=>({version:1}),{maxAge:2000});pool.invalidate('profile');
  pending.resolve({version:0});await assert.rejects(old,{code:'STALE_WORKSPACE_READ'});
  assert.equal((await pool.read('profile',async()=>({version:2}),{maxAge:2000})).version,2);
});
test('errors are not cached and reset invalidates an in-flight read',async()=>{
  const pool=createWorkspaceReadPool(()=> 'A');await assert.rejects(pool.read('profile',async()=>{throw new Error('offline');}));
  assert.equal(await pool.read('profile',async()=>42),42);
  const p=deferred(),old=pool.read('context:current',()=>p.promise);await Promise.resolve();pool.reset();p.resolve(1);
  await assert.rejects(old,{code:'STALE_WORKSPACE_READ'});
});
test('cached snapshot delivery is rejected if ownership or mutation changes in the same turn',async()=>{
  let scope='A';const pool=createWorkspaceReadPool(()=>scope);
  await pool.read('profile',async()=>({name:'A'}),{maxAge:2000});
  const old=pool.read('profile',async()=>({name:'unused'}),{maxAge:2000});scope='B';
  await assert.rejects(old,{code:'STALE_WORKSPACE_READ'});
  await pool.read('profile',async()=>({name:'B'}),{maxAge:2000});
  const invalid=pool.read('profile',async()=>({name:'unused'}),{maxAge:2000});pool.invalidate('profile');
  await assert.rejects(invalid,{code:'STALE_WORKSPACE_READ'});
});
