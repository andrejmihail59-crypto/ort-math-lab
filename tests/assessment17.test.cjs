'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { availableModes, createAttempt, advance, project, result } = require('../assessment17-model.cjs');

const fixture = require('./fixtures/assessment17.cjs');

test('private examination timing, eligibility, answers and five-section scale', () => {
  const bank = fixture();
  assert.deepEqual(availableModes(bank), { full: true, mathematics: true });
  const expertReview = { ...bank, questions: bank.questions.map(q => ({ ...q, assessment: false })) };
  assert.deepEqual(availableModes(expertReview), { full: false, mathematics: false });
  const tooEasy = { ...bank, questions: bank.questions.map(q => ({ ...q, difficulty: 'easy' })) };
  assert.deepEqual(availableModes(tooEasy), { full: false, mathematics: false });
  const archived = { ...bank, questions: bank.questions.map(q => q.section==='E' ? { ...q, status:'archived' } : q) };
  assert.deepEqual(availableModes(archived), { full:false,mathematics:true });
  const attempt = createAttempt(bank, 'full', 'ru', 0);
  assert.equal(attempt.deadline, 30 * 60000);
  assert.equal(attempt.parts.reduce((sum, part) => sum + part.minutes, 0), 215);
  const visible = project(attempt, 0).questions[0];
  assert(!Object.hasOwn(visible, 'answer') && !Object.hasOwn(visible, 'explanation'));
  assert.equal(project(advance(attempt, 95 * 60000), 95 * 60000).part, 2);
  for (const part of attempt.parts) for (const q of part.questions) attempt.answers[q.key] = q.answer;
  const report = result(advance(attempt, 215 * 60000));
  assert.equal(report.score, 245);
  assert.equal(report.review.length, 150);
  assert.equal(report.review.every(q => q.answer === q.choice), true);
  assert.equal(report.maximum, 245);
  assert.equal(report.elapsed, 215 * 60);
  assert.deepEqual(report.breakdown.map(row=>row.elapsed), [1800,3600,1800,3600,2100]);
});

test('private assessment uses account locks and never returns its active answers', async t => {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-assessment-'));
  const filename = path.join(data, 'private-fixture.json');
  await fs.writeFile(filename, JSON.stringify(fixture()));
  delete process.env.DATABASE_URL;
  delete process.env.RENDER;
  process.env.AGARTUU_ASSESSMENT_BANK_FILE = filename;
  process.env.ORT_DATA_DIR = data;
  require('../firebase-server').verify = async token => ({ email: token + '@example.invalid', sub: token,
    exp: Math.floor(Date.now() / 1000) + 3600 });
  const { server, io } = require('../server');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => io.close(resolve));
    await fs.rm(data, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (route, cookie, payload) => {
    const res = await fetch(base + route, { headers: { ...(cookie && { Cookie: cookie }),
      ...(payload && { 'Content-Type': 'application/json' }) }, ...(payload && { method: 'POST', body: JSON.stringify(payload) }) });
    return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
  };
  const route = '/api/account/assessment17';
  assert.equal((await request(route)).status, 401);
  const alice = (await request('/api/account/firebase', null, { idToken: 'alice' })).cookie;
  const bob = (await request('/api/account/firebase', null, { idToken: 'bob' })).cookie;
  const started = (await request(route, alice, { action: 'start', mode: 'mathematics', language: 'ky' })).body;
  const { id, part, questions } = started.attempt;
  assert(!JSON.stringify(started).includes('explanation'));
  assert.equal((await request('/api/tutor/explain', alice, { id: 'synthetic' })).status, 403);
  assert.equal((await request(route, bob, { id, part, action: 'advance' })).status, 409);
  const mark = (q, choice, currentPart = part) => request(route, alice, { id, part: currentPart, key: q.key, action: 'choose', choice });
  await Promise.all([mark(questions[0], 0), mark(questions[1], 0)]);
  assert.deepEqual((await request(route, alice)).body.attempt.questions.slice(0, 2).map(q => q.choice), [0, 0]);
  const math = (await request(route, alice, { id, part, action: 'advance' })).body.attempt;
  assert.equal(math.part, 1);
  assert.equal((await mark(questions[1], 1, 1)).status, 400);
  const completed = (await request(route, alice, { id, part: 1, action: 'advance' })).body;
  assert.equal(completed.last.correct, 2);
  assert.equal(completed.last.maximum, 60);
  assert.equal(completed.last.review.length, 60);
  assert(Number.isInteger(completed.last.elapsed));
  assert.deepEqual((await request(route, alice, { id, part: 1, action: 'advance' })).body.last, completed.last);
  assert.equal((await request(route, bob)).body.last, null);
  const history = (await request(route + '/history', alice)).body;
  assert.equal(history.total, 1);
  assert.equal(history.items[0].id, id);
  assert.equal(Object.hasOwn(history.items[0], 'review'), false);
  assert.equal((await request(route + '/history/' + id, bob)).status, 404);
  assert.equal((await request(route + '/history/' + id, alice)).body.result.review.length, 60);
  const later = (await request(route, alice, { action: 'start', mode: 'mathematics', language: 'ky' })).body;
  assert(later.attempt && later.last === null);
  assert.equal((await request(route + '/history/' + id, alice)).status, 409);
  for(const part of [0,1]) await request(route, alice, { id: later.attempt.id, part, action: 'advance' });
  assert.equal((await request(route + '/history', alice)).body.total, 2);
  assert.deepEqual((await request(route + '/history/' + id, alice)).body.result, completed.last);
  const secondDevice = (await request('/api/account/firebase', null, { idToken: 'alice' })).cookie;
  assert.equal((await request(route + '/history/' + id, secondDevice)).body.result.id, id);
  assert.equal((await request('/api/account/achievements21',alice)).body.items.length,0);
  let full = (await request(route,alice,{action:'start',mode:'full',language:'ky'})).body.attempt;
  assert.equal(full.total,150);
  assert.equal(full.answered,0);
  assert.equal(full.deadline-full.serverNow,1800000);
  const fullId=full.id;
  await request(route,alice,{id:fullId,part:0,action:'choose',key:full.questions[0].key,choice:0});
  for (const part of [0,1,2,3]) {
    full=(await request(route,alice,{id:fullId,part,action:'advance'})).body.attempt;
    assert.equal(full.part,part+1);
  }
  const completions=await Promise.all([alice,secondDevice].map(cookie=>request(route,cookie,{id:fullId,part:4,action:'advance'})));
  const issued=completions[0].body.last.certificate21;
  assert.equal(issued.level,'STARTER');
  assert.equal(completions[1].body.last.certificate21.id,issued.id);
  assert.deepEqual((await request('/api/account/achievements21',alice)).body.items,[issued]);
  assert.deepEqual((await request('/api/account/achievements21',bob)).body.items,[]);
  const publicLookup='/api/achievements21/verify?id='+issued.id;
  assert.deepEqual((await request(publicLookup)).body,{valid:true});
  assert.deepEqual((await request(publicLookup.slice(0,-1)+'z')).body,{valid:false});
  const document='/api/account/achievements21/'+issued.id;
  assert.equal((await fetch(base+document,{headers:{Cookie:bob}})).status,404);
  assert.equal((await fetch(base+document)).status,401);
  const signed = await fetch(base+document+'?format=pdf&anonymous=1&score=245',{headers:{Cookie:alice}});
  assert.equal(signed.status,200);
  assert.match(signed.headers.get('content-type'),/application\/pdf/);
  assert.equal(signed.headers.get('cache-control'),'no-store');
  const guide = '/api/account/guide-progress';
  const profileId=(await request('/api/account/me',alice)).body.profileId;
  assert.equal((await request(guide, null)).status,401);
  assert.equal((await request(guide,bob,{action:'position',chapter:'A',profileId})).status,409);
  assert.equal((await request(guide,alice,{action:'position',chapter:'missing',profileId})).status,400);
  await request(guide,alice,{action:'import',position:'A',saved:['C'],profileId});
  await Promise.all([
    request(guide,alice,{action:'position',chapter:'deep-percent',profileId}),
    request(guide,secondDevice,{action:'bookmark',chapter:'B',saved:true,profileId})
  ]);
  await request(guide,secondDevice,{action:'import',position:'A',saved:['D'],profileId});
  assert.deepEqual((await request(guide,secondDevice)).body,{position:'deep-percent',saved:['C','B']});
  await request(guide,alice,{action:'bookmark',chapter:'C',saved:false,profileId});
  assert.deepEqual((await request(guide,secondDevice)).body.saved,['B']);
});
