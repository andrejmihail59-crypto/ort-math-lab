'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { official, validateBank, availableModes, createAttempt, advance, project, result } = require('../assessment17-model');

function fixture() {
  const questions = Object.keys(official.sections).flatMap(section => Array.from({ length: 30 }, (_, i) => {
    const row = { prompt: section + ' synthetic fixture ' + i, explanation: 'Independent of public question banks',
      ...(section === 'A' ? { columns: ['9', '8'] } : { options: section === 'B' ? ['9', '1', '2', '3', '4'] : ['9', '1', '2', '3'] }) };
    return { id: section + i, section, topic: 'fixture', difficulty: 'medium', assessment: true, answer: 0, languages: { ky: row, ru: row } };
  }));
  return validateBank({ version: 'fixture', questions });
}

test('private examination timing, eligibility, answers and five-section scale', () => {
  const bank = fixture();
  assert.deepEqual(availableModes(bank), { full: true, mathematics: true });
  const expertReview = { ...bank, questions: bank.questions.map(q => ({ ...q, assessment: false })) };
  assert.deepEqual(availableModes(expertReview), { full: false, mathematics: false });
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
  assert.deepEqual((await request(route, alice, { id, part: 1, action: 'advance' })).body.last, completed.last);
  assert.equal((await request(route, bob)).body.last, null);
  const later = (await request(route, alice, { action: 'start', mode: 'mathematics', language: 'ky' })).body;
  assert(later.attempt && later.last === null);
});
