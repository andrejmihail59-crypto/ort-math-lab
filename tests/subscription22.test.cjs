'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const register = require('../account-server');
const firebase = require('../firebase-server');
const plans = require('../subscription-catalog-server');

const owner = 'owner@example.invalid';
const teacher = 'teacher@example.invalid';
const student = 'student@example.invalid';
const confirmation = 'ЫРАСТАЙМ';

test('subscription access expires and is isolated by active account role', () => {
  const now = Date.parse('2027-01-01T14:00:00Z');
  const base = plans.settings();
  const subscriptions22 = plans.applyGrant({}, 'student', 'grant', 30, now);
  const user = { subscriptions22 };
  assert.equal(plans.access(base, user, 'student', now).plan, 'studentPremium');
  assert.equal(plans.access(base, user, 'teacher', now).plan, 'teacherFree');
  assert.equal(plans.access(base, user, 'student', Date.parse('2027-01-31T14:00:00Z')).plan, 'studentFree');
  assert.equal(plans.applyGrant(user, 'admin', 'grant', 30, now), null);
  assert.equal(plans.applyGrant(user, 'student', 'grant', 0, now), null);
  assert.equal(plans.applyGrant(user, 'student', 'grant', 730.5, now), null);
});

test('HTTP catalog, preview quote and Super Admin grants preserve account history', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-subscription-'));
  delete process.env.DATABASE_URL;
  process.env.ORT_DATA_DIR = root;
  process.env.ORT_ADMIN_EMAIL = owner;
  process.env.ORT_ADMIN_UID = 'uid:' + owner;
  const results = [{ id:'existing-score', mode:'fast', day:'2026-01-01', score:80, correct:8, total:10 }];
  const entry = (email, extra) => ({firebaseUid:'uid:'+email, verified:true, ...extra});
  const dataPath = path.join(root, 'accounts.json');
  await fs.writeFile(dataPath, JSON.stringify({
    [owner]:entry(owner, {adminGranted:true}),
    [teacher]:entry(teacher, {role:'teacher'}),
    [student]:entry(student, {profile16:{name:'Нур'}, results})
  }));
  t.mock.method(firebase, 'verify', async token => ({email:token, sub:'uid:'+token, exp:Date.now()/1000+3600}));
  const app = express();
  register(app, express);
  const server = await new Promise(resolve => { const listener = app.listen(0,'127.0.0.1',()=>resolve(listener)); });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(root,{recursive:true,force:true});
  });

  async function request(route, cookie, body, headers = {}) {
    const response = await fetch('http://127.0.0.1:'+server.address().port+route, {
      method:body ? 'POST' : 'GET',
      headers:{ ...headers, ...(cookie ? {Cookie:cookie} : {}), ...(body ? {'Content-Type':'application/json'} : {}) },
      body:body ? JSON.stringify(body) : undefined
    });
    return {status:response.status, data:await response.json(),
      cookie:response.headers.get('set-cookie')?.split(';')[0], cache:response.headers.get('cache-control')};
  }
  const login = email => request('/api/account/firebase', null, {idToken:email});
  const [admin, staff, pupil] = await Promise.all([login(owner),login(teacher),login(student)]);
  const publicCatalog = (session = admin, query = '') => request('/api/plans'+query,session?.cookie);
  const editor = '/api/account/admin/subscription-catalog';
  const personal = '/api/account/subscription';
  const quote = (session, data) => request(personal+'/quote', session.cookie, {profileId:session.data.profileId,...data});
  const data = await publicCatalog();
  assert.equal(data.status, 200);
  assert.match(data.cache, /private, no-store/);
  assert.deepEqual((await publicCatalog(null)).data.plans,[]);
  assert.deepEqual((await publicCatalog(pupil,'?role=teacher')).data.plans.map(plan=>plan.id),['studentFree','studentPremium']);
  assert.deepEqual((await publicCatalog(staff,'?role=admin')).data.plans.map(plan=>plan.id),['teacherFree','teacherPro']);
  assert.equal(data.data.mode, 'preview');
  assert.equal(data.data.currency, 'KGS');
  assert.equal(data.data.settings, undefined);
  assert.equal(data.data.examPacks, undefined);
  assert.deepEqual(data.data.plans.map(plan=>plan.offers.map(offer=>offer.price)),
    [[], [299,799,1399,2499], [], [599,1599,2999,4999]]);
  assert.equal((await request(personal)).status,401);
  assert.equal((await request(editor, staff.cookie)).status,403);
  assert.equal((await request(editor, pupil.cookie, {confirmation, revision:0})).status,403);
  assert.equal((await quote(staff,{revision:0,offer:'studentPremium-30'})).status,400);
  assert.equal((await quote(pupil,{profileId:staff.data.profileId, revision:0,offer:'studentPremium-30'})).status,409);
  assert.equal((await quote(pupil,{revision:0,offer:'ort-one'})).status,400);
  assert.equal((await quote(pupil,{revision:0,offer:'studentPremium-30',total:1})).data.total,299);
  assert.equal((await request(personal,pupil.cookie)).data.plan,'studentFree');
  const {settings} = (await request(editor,admin.cookie)).data;
  const save = (revision = 0, values = settings) => request(editor, admin.cookie, {confirmation,revision,settings:values});
  assert.equal((await save()).data.revision,0);
  const bad = structuredClone(settings);
  bad.plans.studentFree.features.push('documentImport');
  assert.equal((await save(0,bad)).status,400);
  settings.plans.studentPremium.offers[0].price = 325;
  settings.plans.studentPremium.offers[0].days = 35;
  assert.equal((await save()).data.revision,1);
  assert.equal((await save()).status,409);
  assert.equal((await quote(pupil,{revision:0,offer:'studentPremium-30'})).status,409);
  assert.equal((await quote(pupil,{revision:1,offer:'studentPremium-30',total:1})).data.total,325);
  assert.equal((await request(personal,pupil.cookie)).data.plan,'studentFree');

  const manage = '/api/account/admin/users/'+pupil.data.profileId+'/subscription';
  const grant = {confirmation, revision:0, role:'student',action:'grant',days:30,reason:'Test grant'};
  assert.equal((await request(manage, pupil.cookie, grant)).status,403);
  assert.equal((await request(manage, admin.cookie, {...grant, role:'teacher'})).status,409);
  assert.equal((await request(manage, admin.cookie, {...grant, reason:'  '})).status,400);
  assert.equal((await request(manage, admin.cookie, grant, {Origin:'https://example.invalid'})).status,403);
  const pair = await Promise.all([request(manage, admin.cookie, grant),request(manage, admin.cookie, grant)]);
  assert.deepEqual(pair.map(row=>row.status).sort(),[200,409]);
  const access = (await request(personal,pupil.cookie)).data;
  assert.equal(access.plan,'studentPremium');
  assert.equal(access.revision,1);
  assert(access.features.includes('assignedWork'));
  assert.equal((await request(personal,staff.cookie)).data.plan,'teacherFree');
  const next = await request(manage,admin.cookie,{...grant,revision:1});
  assert.equal(Date.parse(next.data.expiresAt)-Date.parse(access.expiresAt),30*864e5);
  const revoked = await request(manage,admin.cookie,{...grant,revision:2,action:'revoke'});
  assert.equal(revoked.data.plan,'studentFree');
  assert.equal(revoked.data.expiresAt,null);
  const audit = (await request('/api/account/admin/audit',admin.cookie)).data.items;
  assert.equal(audit.filter(row=>row.action==='subscription.grant').length,2);
  assert(audit.some(row=>row.action==='subscription.revoke' && row.subscription.expiresAt===null));
  assert(audit.some(row=>row.action==='subscription.catalog.update' && row.revision===1));
  assert.deepEqual(JSON.parse(await fs.readFile(dataPath,'utf8'))[student].results, results);
});
