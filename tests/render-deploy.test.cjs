'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { deploy } = require('../tools/render-deploy.cjs');

const old = 'a'.repeat(40), sha = 'b'.repeat(40);
const base = {
  GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/agartuu-16', GITHUB_SHA: sha,
  RENDER_SERVICE_ID: 'srv-testfixture', RENDER_API_KEY: 'fake-key-for-ci-test'
};
const head = () => sha, wait = async () => {};
const practiceFiles = ['ort1942-ky.js','ort213-practice.js','ort214-math.js','ort214-kyrgyz.js','ort215-math.js','ort215-kyrgyz.js','ort216-math.js','ort216-kyrgyz.js','ort23.js','ort25.js','ort25-reading.js','ort26.js','ort217-math.js','ort217-kyrgyz.js','ort217b-math.js','ort217b-verbal.js','ort217c-math.js','ort217c-verbal.js','ort217d-math.js','ort217d-verbal.js','ort217e-reading.js','ort217f-math.js','ort217f-verbal.js','short-result213.js','question-format1942.js','answer-explanation1944.js','answer-review1944.js','ort1944-explanations.js','ort1945-comparisons.js','ort1945-mathematics.js','ort1945-verbal.js','ort1945-reading.js','ort1945-grammar.js'];
const reply = data => new Response(JSON.stringify(data), { status: 200 });

function render(ready = true, branch = 'agartuu-16', assetsReady = true, bankReady = true) {
  const api = 'https://api.render.com/v1/services/srv-testfixture';
  const site = 'https://agartuu-staging.onrender.com';
  let current = 'dep-old', auto = 'commit';
  const calls = [];
  const release = '1'.repeat(16);
  const fetcher = async (url, options) => {
    if (url.startsWith(site)) {
      assert.equal(options.headers, undefined);
      if (url.endsWith('/health')) return reply({ ok: true, commit: current === 'dep-new' ? sha : old, assetRelease: release });
      if (url.endsWith('/api/account/status')) return reply({ ok: true, storage: 'postgres', durable: true, writeReady: current !== 'dep-new' || ready });
      if (url.endsWith('/api/account/journey23') || url.endsWith('/api/account/learning20/map') || url.endsWith('/api/account/ai20/status') || url.endsWith('/api/account/subscription') || url.endsWith('/api/account/subscription/orders') || url.endsWith('/api/account/subscription/rewards'))
        return new Response(null,{status:401});
      const headers = { 'X-AGARTUU-Release': release };
      if (url.endsWith('/api/assessment17/status'))
        return reply({readiness:'missing',variants:0,modes:{mathematics:false,full:false}});
      if (url.endsWith('/api/plans')) {
        const plans = require('../subscription-catalog-server');
        return Response.json({...plans.view(plans.settings()),plans:[],audience:null,sandbox:true}, {headers:{'Cache-Control':'no-store'}});
      }
      if (url.endsWith('/api/winter21')) return reply({enabled:true,expiresAt:require('../winter21-server').expiresAt});
      if (/\/artwork\/(heart|brain|lungs|skeleton)26\.glb$/.test(url)) return new Response(null,{headers:{...headers,'Content-Type':'model/gltf-binary'}});
      if (/\/artwork\/winter21(?:7-(?:banner|footer))?\.webp$/.test(url)) return new Response(null,{headers:{...headers,'Content-Type':'image/webp'}});
      if (url===site+'/winter21.css?v='+release) return new Response(null,{headers:{...headers,'Content-Type':'text/css'}});
      if (url===site+'/manifest.webmanifest') return Response.json(JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../manifest.webmanifest'),'utf8')),
        {headers:{...headers,'Cache-Control':'no-store'}});
      if (url === site + '/') return new Response(`<link href="/classic-home.css?v=${release}"><script src="/navigation16.js?v=${release}"></script>`, { headers });
      if (url.endsWith('/sw.js')) return new Response(`const RELEASE = '${release}';
const CORE = [${practiceFiles.map(file=>"'/"+file+"'").join(', ')}];`, { headers });
      if (url.endsWith('/ort-platform.html')) return new Response(
        practiceFiles.map(file=>`<script src="/${file}?v=${release}"></script>`).join(''), {headers});
      for (const name of ['learning20','ai20','plans','checkout','journey23','challenge23','lab23','subject15','cabinet23','geometry23','subject-studio23','lab23-webgl',
        'assets/three-r180/three.core.min','assets/three-r180/three.module.min']) {
        if (url===site+'/'+name+'.html') return new Response(`<script src="/${name}.js?v=${release}"></script>`,{headers});
        if (url===site+'/'+name+'.js?v='+release) return new Response(null,{headers:{...headers,'Content-Type':'application/javascript'}});
      }
      if ([site+'/school22.html',site+'/olympiad22.html'].includes(url)) return new Response('<script src="/school22.js?v='+release+'"></script>',{headers});
      if (url===site+'/school22.js?v='+release) return new Response(null,{headers:{...headers,'Content-Type':'application/javascript'}});
      if (url.endsWith('/api/school22/catalog')) return reply(require('../school-program22-server').metadata());
      if (url.endsWith('/api/question-bank17/practice?language=ky')) return new Response(
        JSON.stringify({revision:bankReady ? require('../package.json').version : '19.4.1'}), {headers:{'Cache-Control':'no-store'}});
      if (practiceFiles.some(file=>url===site+'/'+file+'?v='+release))
        return new Response(null,{headers:{...headers,'Content-Type':'application/javascript'}});
      if (url === site + '/classic-home.css?v=' + release) return new Response(null, { headers: { ...headers, 'Content-Type': assetsReady ? 'text/css' : 'text/html' } });
      if (url === site + '/navigation16.js?v=' + release) return new Response(null, { headers: { ...headers, 'Content-Type': 'application/javascript' } });
      assert.fail('An unexpected staging asset was requested');
    }
    assert.equal(options.headers.Authorization, 'Bearer ' + base.RENDER_API_KEY);
    const path = url.slice(api.length);
    const body = options.body && JSON.parse(options.body);
    calls.push([options.method, path, body]);
    if (!path) {
      if (options.method === 'PATCH') auto = body.autoDeployTrigger;
      return reply({ repo: 'https://github.com/andrejmihail59-crypto/ort-math-lab', serviceDetails: { url: site },
        branch, autoDeployTrigger: auto });
    }
    if (path === '/deploys?limit=20')
      return reply([{ deploy: { status: 'live', id: current, commit: { id: current === 'dep-new' ? sha : old } } }]);
    if (path === '/deploys') { assert.equal(body.commitId, sha); current = 'dep-new'; return reply({ id: current }); }
    if (path === '/deploys/dep-new') return reply({ status: 'live', id: current, commit: { id: sha } });
    if (path === '/rollback') { assert.equal(body.deployId, 'dep-old'); current = 'dep-rollback'; return reply({ id: current }); }
    if (path === '/deploys/dep-rollback') return reply({ status: 'live', id: current, commit: { id: old } });
    assert.fail('An unexpected Render endpoint was requested');
  };
  return { fetcher, calls };
}

test('staging deploy pins the tested commit and verifies PostgreSQL before and after', async () => {
  const { fetcher, calls } = render();
  await deploy('staging', base, fetcher, wait, head);
  assert(calls.some(([method, , body]) => method === 'PATCH' && body.autoDeployTrigger === 'off'));
  assert(calls.some(([method, path]) => method === 'POST' && path === '/deploys'));
  assert(!calls.some(([, path]) => path === '/rollback'));
});

test('unready release rolls back to the previous verified deployment and fails CI', async () => {
  const { fetcher, calls } = render(false);
  await assert.rejects(deploy('staging', base, fetcher, wait, head), /rolled back/);
  assert(calls.some(([method, path, value]) => method === 'POST' && path === '/rollback' && value.deployId === 'dep-old'));
});

test('an HTML response served for a stylesheet rolls back the staging candidate', async () => {
  const { fetcher, calls } = render(true, 'agartuu-16', false);
  await assert.rejects(deploy('staging', base, fetcher, wait, head), /rolled back.*HTML, CSS, JavaScript/);
  assert(calls.some(([, path]) => path === '/rollback'));
});

test('a stale question API rolls back even when PostgreSQL and static assets are ready', async () => {
  const { fetcher, calls } = render(true, 'agartuu-16', true, false);
  await assert.rejects(deploy('staging', base, fetcher, wait, head), /rolled back.*public bank revision/);
  assert(calls.some(([, path]) => path === '/rollback'));
});

test('production requires an approved main workflow and cannot deploy from staging', async () => {
  const never = () => assert.fail('Render must not be contacted');
  for (const env of [base, { ...base, RENDER_PRODUCTION_ENABLED: 'true' }, { ...base, GITHUB_REF: 'refs/heads/main' }]) {
    await assert.rejects(deploy('production', env, never, wait, head), /approval configuration/);
  }
  await assert.rejects(deploy('staging', { ...base, GITHUB_EVENT_NAME: 'pull_request' }, never, wait, head), /approval configuration/);
  await assert.rejects(deploy('staging', base, never, wait, () => old), /branch head/);
  const { fetcher, calls } = render(true, 'main');
  await assert.rejects(deploy('staging', base, fetcher, wait, head), /does not match/);
  assert(calls.every(([method]) => method === 'GET'));
});

test('release preflight identifies missing configuration without contacting Render or printing values', async () => {
  const never = () => assert.fail('Render must not be contacted');
  await assert.rejects(deploy('staging', { ...base, RENDER_API_KEY: '', RENDER_SERVICE_ID: '' }, never, wait, head),
    { message: 'Missing or invalid release configuration: RENDER_SERVICE_ID, RENDER_API_KEY.' });
});

test('only staging with matching Render no-deploy responses can recover an offline baseline',async()=>{
  for(const [health,db,ready] of [[true,true,true],[true,false,true],[false,true,true],[true,true,false]]){
    const {fetcher,calls}=render(ready);
    const offline=async(url,opts)=>{
      if(!calls.some(([,path])=>path==='/deploys') && /\/(health|account\/status)$/.test(url))
        return new Response(null,{status:502,headers:(url.endsWith('health')?health:db)?{'x-render-routing':'no-deploy'}:{}});
      return fetcher(url,opts);
    };
    const run=deploy('staging',base,offline,wait,head);
    if(health&&db&&ready)await run;
    else await assert.rejects(run,ready?/502/:/rolled back/);
    assert.equal(calls.some(([,path])=>path==='/deploys'),health&&db);
  }
});
