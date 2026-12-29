'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');
const marker='ort12_active_profile',id='a'.repeat(32);
function state(){
  const listeners={},data=new Map([[marker,id]]),calls=[];
  const root={setAttribute(){},innerHTML:''};
  const scope={
    localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},
    window:{addEventListener:(key,fn)=>(listeners[key]??=[]).push(fn),
      AG_UI:{icon:()=>''},dispatchEvent(){}},
    document:{readyState:'loading',getElementById:()=>root,querySelectorAll:()=>[]},
    fetch:async url=>{calls.push(url);return {ok:true,json:async()=>({profileId:id,results:[]})}},
    setInterval(){},setTimeout,navigator:{onLine:true},CustomEvent:class {}
  };
  const run=name=>vm.runInNewContext(code(name),scope);
  run('profile12');
  return {scope,run,root,calls,data,emit:(key,event)=>listeners[key].forEach(fn=>fn(event))};
}
test('28 · cancellation of /me never chains another fetch into an unloading dashboard',async()=>{
  const {scope,calls,run,emit}=state();
  const gate=Promise.withResolvers();
  scope.window.AGARTUU16={account:gate.promise};
  run('dashboard14');
  gate.reject(new TypeError('Load request cancelled'));
  // WebKit can reject the GET before pagehide.
  await new Promise(r=>setImmediate(r));
  emit('pagehide');
  assert.deepEqual(calls,[]);
});
test('28 · late result reads cannot merge or acknowledge after a profile change or navigation',async()=>{
  for(const reason of ['profile','pagehide']){
    const {scope,run,emit,data,calls}=state();
    const started=Promise.withResolvers(),response=Promise.withResolvers();
    const original=scope.fetch;
    scope.fetch=async (url,options)=>{
      if(url!=='/api/account/results')return original(url);
      assert.equal(options.headers['X-AGARTUU-Profile'],id);
      started.resolve();
      return response.promise;
    };
    run('sync73');
    const flush=scope.window.ORT_SYNC12.flush();
    await started.promise;
    if(reason==='profile')data.set(marker,'b'.repeat(32));
    else emit('pagehide');
    response.resolve({ok:true,json:async()=>({profileId:id,results:[{id:'stale'}]})});
    await flush;
    assert.equal(data.size,1);
    assert.deepEqual(calls,[]);
  }
});
