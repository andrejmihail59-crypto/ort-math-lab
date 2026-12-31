'use strict';
// Read-only release check. The public target cannot be supplied by a variable.
const assert=require('node:assert/strict');
const {version}=require('../package.json');
const expected='AGARTUU '+version.split('.').slice(0,2).join('.');
async function check(base,commit){
  async function read(path,release){
    const r=await fetch(base+path,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)}).catch(error=>{throw Error(path+' '+(error.cause?.code||error.cause?.message||error.name))});
    assert.equal(r.status,200,path);
    if(release)assert.equal(r.headers.get('x-agartuu-release'),release,path);
    return r;
  }
  const health=await (await read('/health')).json();
  const {version:live,assetRelease:release}=health;
  console.log('Detected',health.service,live,release,health.commit||'local');
  assert.equal(health.ok,true);
  assert.match(release,/^[0-9a-f]{16}$/);
  if(commit)assert.equal(health.commit,commit);
  assert.equal(live,version);
  assert.equal(health.service,expected);
  if(base.startsWith('https:')){
    const db=await (await read('/api/account/status')).json();
    assert.ok(db.ok&&db.storage==='postgres'&&db.durable&&db.writeReady,'Staging storage not ready');
  }
  const suffix='?v='+release;
  const manifest=await read('/manifest.webmanifest'+suffix,release);
  assert.match(manifest.headers.get('cache-control'),/no-store/);
  const app=await manifest.json();
  assert.deepEqual([app.name,app.short_name,app.id,app.scope,app.start_url],[expected,expected,'/','/','/index.html']);
  const worker=await read('/sw.js',release);
  assert.match(worker.headers.get('cache-control'),/no-store/);
  const js=await worker.text();
  assert.ok(js.includes("const RELEASE = '"+release+"'"));
  for(const route of ['/','/login14.html','/ort-platform.html','/subject15.html','/lab23.html']){
    const html=await (await read(route,release)).text();
    assert.ok(html.match(/<title[^>]*>([^<]*)/i)?.[1].includes(expected),route);
    for(const label of ['application-name','apple-mobile-web-app-title'])
      assert.ok(html.includes('name="'+label+'" content="'+expected+'"'),route);
    for(const f of ['premium31.js','premium31.css'])assert.ok(html.includes('/'+f+suffix),route);
    if(route==='/lab23.html')assert.ok(html.includes('/lab31.js'+suffix));
    if(route==='/')assert.ok(html.includes('/manifest.webmanifest'+suffix));
  }
  if(base.startsWith('http://127.0.0.1:')){
    const files=require('node:fs').readdirSync(require('node:path').join(__dirname,'..')).filter(f=>f.endsWith('.html'));
    let redirects=0;
    for(const file of files){
      const r=await fetch(base+'/'+file,{redirect:'manual',signal:AbortSignal.timeout(30000)});
      if(r.status===302){
        const next=new URL(r.headers.get('location'),base);
        assert.equal(next.origin,base);
        assert.ok(['/','/study-guide.html','/login14.html','/question-bank17.html'].includes(next.pathname),file);
        if(next.pathname==='/login14.html')assert.equal(next.searchParams.get('next'),'/'+file);
        redirects++;
        await r.body?.cancel();
        continue;
      }
      assert.equal(r.status,200,file);
      assert.equal(r.headers.get('x-agartuu-release'),release,file);
      const html=await r.text();
      const title=html.match(/<title([^>]*)>([^<]*)<\/title>/i);
      assert.ok(title?.[2].includes(expected),file);
      for(const [,value] of title[1].matchAll(/data-(?:ky|ru)="([^"]*)"/g))assert.ok(value.includes(expected),file);
      if(/http-equiv="refresh"/i.test(html))continue;
      for(const key of ['application-name','apple-mobile-web-app-title']){
        assert.equal(html.split('name="'+key+'" content="'+expected+'"').length,2,file+' '+key);
      }
    }
    console.log('PASS local titles and app labels across',files.length-redirects,'pages and',redirects,'local redirects');
  }
  for(const file of ['premium31.js','premium31.css','navigation16.js','mobile181.js','lab31.js','managed-practice17.js','artwork/tian31.webp']){
    const path='/'+file;
    assert.ok(js.includes("'"+path+"'"),path);
    const r=await read(path+(file.endsWith('webp')?'':suffix),release);
    if(file.endsWith('webp')){assert.match(r.headers.get('content-type'),/^image\/webp/);await r.arrayBuffer();continue}
    const body=await r.text();
    if(['mobile181.js','navigation16.js'].includes(file))assert.ok(body.includes(expected.slice(8)));
    if(file==='managed-practice17.js')assert.ok(body.includes("const revision = '"+version+"'"));
    if(file==='premium31.js')assert.ok(body.includes('shortOrder')&&body.includes('summit31'));
  }
  console.log('PASS',expected,'single release + manifest + shell + practice client + laboratory');
}
async function main(){
  if(process.argv[2]==='--staging'){
    const sha=process.argv[3];
    if(sha)assert.match(sha,/^[0-9a-f]{40}$/);
    return check('https://agartuu-staging.onrender.com',sha);
  }
  assert.equal(process.argv.length,2,'Use no arguments for local checks or --staging [sha]');
  for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[key];
  const fs=require('node:fs');
  const dir=process.env.ORT_DATA_DIR=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'ag31-'));
  const {server,io}=require('../server');
  try{
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    await check('http://127.0.0.1:'+server.address().port);
  }finally{await new Promise(r=>io.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
