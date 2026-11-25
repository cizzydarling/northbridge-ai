// Bounded read coordination only. Server responses remain authoritative;
// entitlements, tokens and editable profile state are never stored here persistently.
class StaleWorkspaceRead extends Error {
  constructor() { super('Workspace changed; reload current information'); this.code='STALE_WORKSPACE_READ'; }
}
export function createWorkspaceReadPool(getScope, { now=Date.now, copy=structuredClone }={}) {
  const entries=new Map();let lastScope;
  function scope() {
    const current=getScope();
    if(current!==lastScope) { entries.clear();lastScope=current; }
    return current;
  }
  return {
    read(key, load, {maxAge=0,fresh=false}={}) {
      const owner=scope();
      if(!owner)return Promise.reject(new StaleWorkspaceRead());
      let entry=entries.get(key);
      const deliver=record=>value=>{
        if(scope()!==owner || entries.get(key)!==record)throw new StaleWorkspaceRead();
        return copy(value);
      };
      if(entry?.pending)return entry.promise.then(deliver(entry));
      if(!fresh && entry?.hasValue && now()<entry.expires)return Promise.resolve(entry.value).then(deliver(entry));
      entry={pending:true,hasValue:false};
      if(entries.size>=16 && !entries.has(key))entries.delete(entries.keys().next().value);
      entries.set(key,entry);
      const valid=()=>scope()===owner && entries.get(key)===entry;
      entry.promise=Promise.resolve().then(load).then(value=>{
        if(!valid())throw new StaleWorkspaceRead();
        entry.value=value;entry.hasValue=true;entry.expires=now()+maxAge;
        return value;
      },error=>{if(!valid())throw new StaleWorkspaceRead();throw error;}).finally(()=>{
        entry.pending=false;
        if(!entry.hasValue && entries.get(key)===entry)entries.delete(key);
      });
      return entry.promise.then(deliver(entry));
    },
    invalidate(prefix) {
      for(const key of entries.keys())if(key===prefix || key.startsWith(prefix+':'))entries.delete(key);
    },
    reset() { entries.clear();lastScope=undefined; }
  };
}
