'use strict';

const { execFileSync } = require('node:child_process');
const { setTimeout: pause } = require('node:timers/promises');

const destinations = {
  staging: { branch: 'agartuu-16', url: 'https://agartuu-staging.onrender.com' },
  production: { branch: 'main', url: 'https://ort-math-lab.onrender.com' }
};
const terminal = new Set(['build_failed', 'pre_deploy_failed', 'update_failed', 'canceled', 'deactivated']);

async function deploy(target, env, fetcher = fetch, wait = pause, head = branch => {
  const stdout = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/' + branch], { encoding: 'utf8', timeout: 15000 });
  return stdout.trim().split(/\s+/)[0];
}) {
  const destination = destinations[target];
  const { GITHUB_SHA: sha, RENDER_SERVICE_ID: serviceId, RENDER_API_KEY: secret } = env;
  if (!destination || env.GITHUB_EVENT_NAME !== 'push' || env.GITHUB_REF !== 'refs/heads/' + destination.branch ||
      (target === 'production' && env.RENDER_PRODUCTION_ENABLED !== 'true'))
    throw Error('Release target or approval configuration is invalid.');
  const missing = [];
  if (!/^srv-[a-z0-9]+$/.test(serviceId || '')) missing.push('RENDER_SERVICE_ID');
  if (!secret) missing.push('RENDER_API_KEY');
  if (!/^[a-f0-9]{40}$/.test(sha || '')) missing.push('GITHUB_SHA');
  if (missing.length) throw Error('Missing or invalid release configuration: ' + missing.join(', ') + '.');
  if (head(destination.branch) !== sha) throw Error('The tested commit is no longer the branch head.');

  async function resource(url, options = {}) {
    const controller = AbortSignal.timeout(20000);
    let response;
    try { response = await fetcher(url, { ...options, redirect: 'error', signal: controller }); }
    catch { throw Error('Service connection failed.'); }
    if (!response.ok) throw Error('Service request failed with HTTP ' + response.status + '.');
    return response;
  }
  async function request(url, options) {
    const response = await resource(url, options);
    try { return await response.json(); } catch { throw Error('Service returned an invalid JSON response.'); }
  }
  const base = 'https://api.render.com/v1/services/' + serviceId;
  const api = (path = '', method = 'GET', body) => request(base + path, {
    method, headers: { Authorization: 'Bearer ' + secret, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body)
  });
  const checkService = service => {
    if (service.branch !== destination.branch || service.serviceDetails?.url?.replace(/\/$/, '') !== destination.url ||
        service.repo?.replace(/\.git$/, '') !== 'https://github.com/andrejmihail59-crypto/ort-math-lab')
      throw Error('Render service does not match the expected branch, URL and repository.');
  };
  let service = await api();
  checkService(service);
  const autoDeployOff = value => value.autoDeployTrigger ? value.autoDeployTrigger === 'off' : value.autoDeploy === 'no';
  if (!autoDeployOff(service)) {
    if (target === 'production') throw Error('Set Render Auto-Deploy to Off before any production merge.');
    await api('', 'PATCH', { autoDeployTrigger: 'off' });
    service = await api();
    checkService(service);
    if (!autoDeployOff(service)) throw Error('Render Auto-Deploy is still enabled.');
  }

  async function verifyAssets(release) {
    if (!/^[a-f0-9]{16}$/.test(release || '')) throw Error('Asset version is missing from /health.');
    const cssPath = '/classic-home.css?v=' + release;
    const jsPath = '/navigation16.js?v=' + release;
    const [home, worker, css, js] = await Promise.all([
      resource(destination.url + '/'), resource(destination.url + '/sw.js'),
      resource(destination.url + cssPath, { method: 'HEAD' }), resource(destination.url + jsPath, { method: 'HEAD' })
    ]);
    const [html, script] = await Promise.all([home.text(), worker.text()]);
    if (![home, worker, css, js].every(response => response.headers.get('X-AGARTUU-Release') === release) ||
      !html.includes(cssPath) || !html.includes(jsPath) || !script.includes(`const RELEASE = '${release}';`) ||
      !css.headers.get('Content-Type')?.startsWith('text/css') ||
      !/^(text|application)\/(javascript|ecmascript)/i.test(js.headers.get('Content-Type') || ''))
      throw Error('HTML, CSS, JavaScript or the PWA worker belongs to a different release.');
  }

  async function verifyPractice(release) {
    const files = ['ort1942-ky.js','ort213-practice.js','ort214-math.js','ort214-kyrgyz.js','ort215-math.js','ort215-kyrgyz.js','ort216-math.js','ort216-kyrgyz.js','ort23.js','ort25.js','ort25-reading.js','ort26.js','ort217-math.js','ort217-kyrgyz.js','ort217b-math.js','ort217b-verbal.js','ort217c-math.js','ort217c-verbal.js','ort217d-math.js','ort217d-verbal.js','ort217e-reading.js','ort217f-math.js','ort217f-verbal.js','short-result213.js', 'question-format1942.js', 'answer-explanation1944.js', 'answer-review1944.js', 'ort1944-explanations.js','ort1945-comparisons.js','ort1945-mathematics.js','ort1945-verbal.js','ort1945-reading.js','ort1945-grammar.js'];
    const [page, worker, bank, ...scripts] = await Promise.all([
      resource(destination.url + '/ort-platform.html'),
      resource(destination.url + '/sw.js'),
      resource(destination.url + '/api/question-bank17/practice?language=ky'),
      ...files.map(file => resource(destination.url + '/' + file + '?v=' + release, {method:'HEAD'}))
    ]);
    const [html, cache, changes] = await Promise.all([page.text(), worker.text(), bank.json()]);
    const currentAssets = [page, worker, ...scripts].every(response => response.headers.get('X-AGARTUU-Release') === release);
    if (!currentAssets || files.some(file => !html.includes('/' + file + '?v=' + release) || !cache.includes("'/" + file + "'")) ||
        scripts.some(response => !/^(text|application)\/(javascript|ecmascript)/i.test(response.headers.get('Content-Type') || '')) ||
        changes.revision !== require('../package.json').version || !bank.headers.get('Cache-Control')?.includes('no-store'))
      throw Error('Practice question assets, cache, or public bank revision do not match the staging release.');
  }

  async function verifyLearning(release) {
    const files = ['learning20','ai20','journey23','challenge23','lab23','subject15'].map(name=>[name+'.html',name+'.js']);
    for (const [path,script] of files) {
      const [page,asset] = await Promise.all([resource(destination.url+'/'+path),
        resource(destination.url+'/'+script+'?v='+release,{method:'HEAD'})]);
      if (page.headers.get('X-AGARTUU-Release')!==release || asset.headers.get('X-AGARTUU-Release')!==release ||
          !/javascript/i.test(asset.headers.get('Content-Type') || '') ||
          !(await page.text()).includes('/'+script+'?v='+release))
        throw Error('Learning page assets do not match the staging release.');
    }
    await Promise.all(['cabinet23.js','geometry23.js','subject-studio23.js','lab23-webgl.js',
      'assets/three-r180/three.core.min.js','assets/three-r180/three.module.min.js'].map(async path=>{
      const asset=await resource(destination.url+'/'+path+'?v='+release,{method:'HEAD'});
      if(asset.headers.get('X-AGARTUU-Release')!==release || !/javascript/i.test(asset.headers.get('Content-Type')||''))
        throw Error('Stale or missing cabinet or subject asset '+path);
    }));
    if (destination.url === 'https://agartuu-staging.onrender.com') {
      for (const id of ['heart','brain','lungs','skeleton']) {
        const asset=await resource(destination.url+'/artwork/'+id+'26.glb',{method:'HEAD'});
        if (asset.headers.get('X-AGARTUU-Release')!==release ||
            !asset.headers.get('Content-Type')?.startsWith('model/gltf-binary'))
          throw Error('Missing or stale staging anatomy asset '+id);
      }
    }
    for (const path of ['/api/account/learning20/map','/api/account/ai20/status','/api/account/journey23']) {
      const response = await fetcher(destination.url+path,{redirect:'error',signal:AbortSignal.timeout(15000)});
      if (response.status!==401) throw Error('Private learning and AI endpoints must require authentication.');
    }
  }

  async function verifyWinter(release) {
    const [winter, artwork, banner, footer, stylesheet, manifest] = await Promise.all([
      request(destination.url+'/api/winter21'),
      resource(destination.url+'/artwork/winter21.webp',{method:'HEAD'}),
      resource(destination.url+'/artwork/winter217-banner.webp',{method:'HEAD'}),
      resource(destination.url+'/artwork/winter217-footer.webp',{method:'HEAD'}),
      resource(destination.url+'/winter21.css?v='+release,{method:'HEAD'}),
      resource(destination.url+'/manifest.webmanifest')
    ]);
    if (typeof winter.enabled!=='boolean' || winter.expiresAt!==require('../winter21-server').expiresAt ||
        [artwork,banner,footer].some(asset=>!asset.headers.get('Content-Type')?.startsWith('image/webp')) ||
        !stylesheet.headers.get('Content-Type')?.startsWith('text/css') ||
        !manifest.headers.get('Cache-Control')?.includes('no-store') ||
        [artwork,banner,footer,stylesheet,manifest].some(asset=>asset.headers.get('X-AGARTUU-Release')!==release))
      throw Error('Winter settings or versioned assets do not match the staging release.');
    const app = await manifest.json();
    if (app.id!=='/' || app.short_name!==app.name || app.name!==`AGARTUU ${require('../package.json').version.replace(/\.0$/,'')}` ||
        !app.icons?.some(icon=>icon.src==='/icons/agartuu-app22-maskable-512.png' && icon.purpose==='maskable'))
      throw Error('The installed app identity or name does not match the staging release.');
  }

  async function verifySubscriptions(release) {
    const [page, asset, catalog, account, checkout, script, orders, rewards, school, schoolBank, olympiad, schoolCatalog] = await Promise.all([
      resource(destination.url+'/plans.html'),
      resource(destination.url+'/plans.js?v='+release,{method:'HEAD'}),
      resource(destination.url+'/api/plans'),
      fetcher(destination.url+'/api/account/subscription',{redirect:'error',signal:AbortSignal.timeout(15000)}),
      resource(destination.url+'/checkout.html'),
      resource(destination.url+'/checkout.js?v='+release,{method:'HEAD'}),
      fetcher(destination.url+'/api/account/subscription/orders',{redirect:'error',signal:AbortSignal.timeout(15000)}),
      fetcher(destination.url+'/api/account/subscription/rewards',{redirect:'error',signal:AbortSignal.timeout(15000)}),
      resource(destination.url+'/school22.html'),
      resource(destination.url+'/school22.js?v='+release,{method:'HEAD'}),
      resource(destination.url+'/olympiad22.html'),
      resource(destination.url+'/api/school22/catalog')
    ]);
    const data = await catalog.json();
    const curriculum = await schoolCatalog.json();
    if ([page,asset,checkout,script,school,schoolBank,olympiad].some(response=>response.headers.get('X-AGARTUU-Release')!==release) ||
        !(await page.text()).includes('/plans.js?v='+release) || !(await checkout.text()).includes('/checkout.js?v='+release) ||
        !(await school.text()).includes('/school22.js?v='+release) || !(await olympiad.text()).includes('/school22.js?v='+release) ||
        curriculum.grades?.length!==11 || curriculum.units?.length<52 || curriculum.olympiads?.length<4 ||
        !/javascript/i.test(asset.headers.get('Content-Type') || '') ||
        !catalog.headers.get('Cache-Control')?.includes('no-store') || account.status!==401 || orders.status!==401 || rewards.status!==401 ||
        data.mode!=='preview' || data.sandbox!==true || data.currency!=='KGS' || !Array.isArray(data.plans) ||
        data.plans.length!==0 || data.audience!==null || Object.hasOwn(data,'settings') || Object.hasOwn(data,'examPacks'))
      throw Error('Staging subscription preview, assets or access controls are not ready.');
    console.log('Staging subscription sandbox: role-scoped catalog, protected orders and rewards, school and checkout assets, exam packs unpublished.');
  }

  async function verifyAssessment() {
    const { readiness, modes, variants } = await request(destination.url+'/api/assessment17/status');
    if (!['missing','invalid','insufficient','available'].includes(readiness) ||
        typeof modes?.mathematics !== 'boolean' || modes.full !== (readiness === 'available') ||
        (modes.full && !modes.mathematics) || (variants !== null && (!Number.isInteger(variants) || variants < 0)) ||
        (variants !== null && modes.full !== (variants > 0)))
      throw Error('Staging assessment availability response is inconsistent.');
    console.log('Staging assessment bank: ' + readiness + ' (mathematics: ' + modes.mathematics + ', full: ' + modes.full + ', variants: ' + (variants ?? 'unreported') + ').');
  }

  async function verify(commit, strict) {
    let reason = 'Health, commit or PostgreSQL write-fence verification failed.';
    for (let i = 0; i < 6; i++) {
      try {
        const [health, db] = await Promise.all(['/health', '/api/account/status'].map(path => request(destination.url + path)));
        if (health.ok === true && (!strict || health.commit === commit) && (!health.commit || health.commit === commit) &&
            db.ok === true && db.storage === 'postgres' && db.durable === true && db.writeReady === true) {
          if (strict) {
            await verifyAssets(health.assetRelease);
            if (target === 'staging') {
              await verifyPractice(health.assetRelease);
              await verifyLearning(health.assetRelease);
              await verifyWinter(health.assetRelease);
              await verifyAssessment();
              await verifySubscriptions(health.assetRelease);
            }
          }
          return;
        }
      } catch (error) { reason = error.message; }
      await wait(10000);
    }
    throw Error(reason);
  }
  const live = async () => (await api('/deploys?limit=20')).map(item => item.deploy).find(deployment => deployment?.status === 'live');
  const previous = await live();
  if (!previous?.id || !/^[a-f0-9]{40}$/.test(previous.commit?.id || ''))
    throw Error('A live rollback baseline could not be identified.');
  // A suspended staging instance can leave the last deployment marked live
  // while Render's router has no backend. Never treat an app or DB error as this case.
  try { await verify(previous.commit.id, false); }
  catch (failure) {
    if (target !== 'staging') throw failure;
    for (const path of ['/health','/api/account/status']) {
      const response = await fetcher(destination.url + path, { redirect:'error', signal:AbortSignal.timeout(15000) });
      if (response.status !== 502 || response.headers.get('x-render-routing') !== 'no-deploy') throw failure;
    }
    if ((await live())?.id !== previous.id) throw failure;
    console.warn('Staging router has no deployment. Retaining previous Render revision for rollback. Readiness required after deploy.');
  }
  if (head(destination.branch) !== sha) throw Error('Branch head changed during preflight.');

  const pathFor = id => {
    if (!/^dep-[a-z0-9]+$/.test(id || '')) throw Error('Invalid Render deployment ID.');
    return '/deploys/' + id;
  };
  async function awaitDeploy(id, commit, attempts = 45) {
    let previousStatus;
    for (let i = 0; i < attempts; i++) {
      const build = await api(pathFor(id));
      const status = /^[a-z_]{1,40}$/.test(build.status || '') ? build.status : 'unknown';
      if (target === 'staging' && status !== previousStatus)
        console.log('Render deployment status: ' + status + '.');
      previousStatus = status;
      if (build.status === 'live') {
        if (build.commit?.id !== commit) throw Error('Render activated an unexpected commit.');
        return;
      }
      if (terminal.has(build.status)) throw Error('Render deployment failed (' + status + ').');
      await wait(10000);
    }
    throw Error('Timed out waiting for Render deployment (' + previousStatus + ').');
  }
  const candidate = await api('/deploys', 'POST', { commitId: sha });
  try {
    await awaitDeploy(candidate.id, sha, target === 'staging' ? 90 : 45);
    await verify(sha, true);
  } catch (error) {
    const candidateState = await api(pathFor(candidate.id));
    if (candidateState.status !== 'live' && !terminal.has(candidateState.status)) {
      await api(pathFor(candidate.id) + '/cancel', 'POST');
      for (let i = 0; i < 10; i++) {
        const { status } = await api(pathFor(candidate.id));
        if (status === 'live' || terminal.has(status)) break;
        if (i === 9) throw Error('Could not confirm cancellation of the failed deployment.');
        await wait(5000);
      }
    }
    const active = await live();
    if (active?.id === previous.id) {
      await verify(previous.commit.id, false);
      throw Error('Release failed. The previously verified deployment is still live. ' + error.message);
    }
    if (active?.id !== candidate.id) throw Error('The live deployment changed outside this workflow. Check Render before rolling back.');
    const rollback = await api('/rollback', 'POST', { deployId: previous.id });
    await awaitDeploy(rollback.id, previous.commit.id);
    await verify(previous.commit.id, false);
    throw Error('Release failed. Render rolled back to the previous verified deployment. ' + error.message);
  }
}

if (require.main === module) {
  deploy(process.argv[2], process.env).then(() => {
    console.log('Render deployed the tested commit. Health, PostgreSQL write readiness and web assets passed.');
  }).catch(error => {
    const message = String(error.message).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    console.error(process.env.GITHUB_ACTIONS ? '::error title=Render deployment::' + message : error.message);
    process.exitCode = 1;
  });
}
module.exports = { deploy };
