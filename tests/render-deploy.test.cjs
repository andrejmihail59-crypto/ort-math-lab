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
const reply = data => new Response(JSON.stringify(data), { status: 200 });

function render(ready = true, branch = 'agartuu-16') {
  const api = 'https://api.render.com/v1/services/srv-testfixture';
  const site = 'https://agartuu-staging.onrender.com';
  let current = 'dep-old', auto = 'commit';
  const calls = [];
  const fetcher = async (url, options) => {
    if (url.startsWith(site)) {
      assert.equal(options.headers, undefined);
      if (url.endsWith('/health')) return reply({ ok: true, commit: current === 'dep-new' ? sha : old });
      return reply({ ok: true, storage: 'postgres', durable: true, writeReady: current !== 'dep-new' || ready });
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
