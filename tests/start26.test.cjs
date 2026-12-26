'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync(require.resolve('../practice-exposure194.js'),'utf8');
function client(fetch,sessionStorage,online=true,id='student'){
  const window={ORT_PROFILE12:{id,key:key=>id+key},AGARTUU_QUESTION_SELECTION:{},addEventListener(){}};
  vm.runInNewContext(script,{window,fetch,navigator:{onLine:online},sessionStorage,crypto,AbortController,
    localStorage:{getItem:()=>null,setItem(){}},setTimeout:(fn,ms)=>{assert.equal(ms,45000);return setImmediate(fn)},clearTimeout:clearImmediate});
  return window.AGARTUU_QUESTION_EXPOSURE194;
}
const ok={ok:true,json:async()=>({counts:{},revision:1,items:[{}]})};
test('timeout survives reload with the same build receipt, then expires on success',async()=>{
  const storage=new Map(),session={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const ids=[];
  const fetch=async(url,{signal,body})=>{
    ids.push(JSON.parse(body).id);
    if(ids.length===1)return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error())));
    return ok;
  };
  const api=client(fetch,session);
  const first=api.build({count:20});
  assert.equal(api.build({count:20}),first);
  await assert.rejects(first,{code:'TIMEOUT'});
  const next=client(fetch,session);
  await next.build({count:20});
  await next.build({count:20});
  assert.equal(ids.length,3);
  assert.equal(ids[0],ids[1]);
  assert.notEqual(ids[1],ids[2]);
  assert.equal(storage.size,0);
});
test('signed-in offline requests fail closed and guest selection remains local',async()=>{
  await assert.rejects(client(assert.fail,null,false).build({}),{code:'NETWORK'});
  assert.equal(await client(assert.fail,null,false,'').build({}),null);
});
