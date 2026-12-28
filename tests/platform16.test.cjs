'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const test = require('node:test');
const express = require('express');

const staffEmail = 'teacher@example.invalid';
const studentEmail = 'student@example.invalid';
const unusedEmail = 'other@example.invalid';

async function open() {
  const app = express();
  require('../account-server')(app, express);
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  return {
    close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())),
    async request(route, { cookie, body, origin } = {}) {
      const headers = cookie ? { Cookie: cookie } : {};
      if (origin) headers.Origin = origin;
      if (body) headers['Content-Type'] = 'application/json';
      const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/account/' + route, {
        method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body)
      });
      const setCookie = response.headers.get('set-cookie');
      return { status: response.status, setCookie, cookie: setCookie?.split(';')[0], data: await response.json() };
    }
  };
}

test('legacy migration, durable cookies, role validation, Classroom, subject history and online tests', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu16-test-'));
  delete process.env.DATABASE_URL;
  delete process.env.RENDER;
  delete process.env.ORT_HTTPS;
  process.env.ORT_DATA_DIR = directory;
  const salt = 'test-salt';
  const password = 'fixture-password';
  const teacher = { role: 'teacher', salt, hash: crypto.scryptSync(password, salt, 64).toString('hex'),
    results: [{ id: 'old-score', day: '2026-01-02', correct: 18, total: 20, score: 215, maxScore: 245, mode: 'exam' }],
    groups13: [{ id: 'legacy-group', code: 'KEEPOLD', name: 'Мурунку группа', members: [] }] };
  await fs.writeFile(path.join(directory, 'accounts.json'), JSON.stringify({ [staffEmail]: teacher }));
  const firebase = require('../firebase-server');
  t.mock.method(firebase, 'verify', async token => {
    if (!['staff', 'student', 'other'].includes(token)) throw Error('test token');
    return { email: ({ staff: staffEmail, student: studentEmail, other: unusedEmail })[token],
      sub: token, exp: Math.floor(Date.now() / 1000) + 3600 };
  });
  let app = await open();
  t.after(async () => { await app.close(); await fs.rm(directory, { recursive: true, force: true }); });
  const req = (route, cookie, body) => app.request(route, { cookie, body });
  const signIn = (token, data = {}) => req('firebase', null, { idToken: token, ...data });

  assert.equal((await signIn('unknown')).status, 401);
  assert.equal((await signIn('staff')).data.code, 'LEGACY');
  const login = await signIn('staff', { legacyPassword: password, remember: true });
  assert.equal(login.status, 200);
  assert.match(login.setCookie, /HttpOnly/i);
  assert.match(login.setCookie, /SameSite=Strict/i);
  assert.match(login.setCookie, /Max-Age=604800/i);
  const staff = login.cookie;
  assert.equal((await req('results', staff)).data.results[0].id, 'old-score');
  assert.equal((await req('classroom', staff)).data.groups[0].id, 'legacy-group');

  const newStudent = await signIn('student', { requestedRole: 'teacher', remember: false });
  assert.equal(newStudent.status, 200);
  assert.doesNotMatch(newStudent.setCookie, /Max-Age/i);
  const student = newStudent.cookie;
  const other = (await signIn('other')).cookie;

  await app.close();
  app = await open();
  assert.equal((await req('me', staff)).data.role, 'teacher');
  assert.equal((await req('me', student)).data.role, 'student');
  const [{ id: questionId }] = require('../bank-server').all;
  const wrong = { id: String(questionId), status: 'review', chosen: 0, at: Date.now() - 250 };
  const mistakeBatch = { profileId: newStudent.data.profileId, items: [wrong] };
  assert.equal((await req('mistakes', staff, mistakeBatch)).status, 409);
  assert.equal((await req('mistakes', student, mistakeBatch)).status, 200);
  assert.deepEqual((await req('mistakes', other)).data.items, {});
  const mastered = { ...wrong, status: 'mastered', at: wrong.at + 100 };
  assert.equal((await req('mistakes', student, { ...mistakeBatch, items: [mastered] })).status, 200);
  assert.equal((await req('mistakes', student, mistakeBatch)).data.items[wrong.id].status, 'mastered');
  assert.equal((await req('mistakes', student, { ...mistakeBatch, items: [{ ...wrong, id: '__proto__' }] })).status, 400);
  assert.equal((await req('classroom', student, { action: 'create', name: 'Группа' })).status, 403);
  assert.equal((await req('tests', student)).status, 403);
  assert.equal((await req('test-pool', student)).status, 403);
  const bankSelection = { name: 'Банктан', subject: 'main', level: 'all', count: 3, topics: [], seconds: 20 };
  assert.equal((await req('test-pool/save', student, bankSelection)).status, 403);
  assert.equal((await req('test-pool/save', staff, bankSelection)).data.test.questions.length, 3);
  assert.equal((await req('cup', staff, {})).status, 503);
  assert.equal((await req('paper-variants', staff, {})).status, 503);
  assert.equal((await req('paper-grades', staff, {})).status, 503);
  assert.equal((await req('diagnostic', student, {})).status, 400);
  process.env.ORT_FEATURE_CUP = 'on';
  process.env.ORT_FEATURE_PAPER_SCAN = 'on';
  t.after(() => { delete process.env.ORT_FEATURE_CUP; delete process.env.ORT_FEATURE_PAPER_SCAN; });
  assert.equal((await req('profile', student, { name: 'Айжан', target: 220 })).status, 200);
  assert.equal((await req('me', student)).data.profile.target, 220);
  assert.equal((await req('saved-topics', student, { id: 'abs14', saved: true })).status, 200);
  assert.equal((await req('saved-topics', student)).data.topics[0].id, 'abs14');
  assert.equal((await req('feedback', student, { source: '8160001', message: 'Сыноо кайрылуусу' })).status, 200);
  assert.equal((await req('feedback', staff)).status, 403);

  assert.equal((await req('classroom', staff, { action: 'rename', id: 'legacy-group', name: 'Алгебра' })).status, 200);
  assert.equal((await req('classroom', student, { action: 'join', code: 'KEEPOLD', alias: 'Ай', consent: true })).status, 200);
  const { items: notices } = (await req('notifications', student)).data;
  const joined = notices.find(row => row.type === 'groupJoined');
  assert.equal(joined?.read, false);
  assert.equal((await req('notifications', student, { ids: [joined.id] })).status, 200);
  assert.equal((await req('notifications', student)).data.items.find(row => row.id === joined.id).read, true);
  assert.equal((await req('notifications', other)).data.items.some(row => row.type === 'groupJoined'), false);
  assert.equal((await req('classroom', staff, { action: 'attendance-open', id: 'legacy-group', title: 'Дүйшөмбү' })).status, 200);
  const attendance = (await req('classroom', staff)).data.groups[0].attendance[0];
  const mark = { action: 'attendance-mark', id: 'legacy-group', code: attendance.code };
  assert.equal((await req('classroom', other, mark)).status, 403);
  assert.equal((await req('classroom', student, mark)).status, 200);
  assert.equal((await req('classroom', student, mark)).status, 200);
  assert.deepEqual((await req('classroom', staff)).data.groups[0].attendance[0].attendees, ['Ай']);
  const studentGroup = (await req('classroom', student)).data.groups[0];
  assert.equal(studentGroup.attendance[0].marked, true);
  assert.equal(studentGroup.attendance[0].code, undefined);
  assert.equal(studentGroup.members, undefined);

  assert.equal((await req('classroom', staff, { action: 'assignment-create', id: 'legacy-group', title: 'Модуль', instructions: '|−5|' })).status, 200);
  const task = (await req('classroom', student)).data.groups[0].assignments[0];
  assert.equal((await req('classroom', student, { action: 'assignment-submit', id: 'legacy-group', task: task.id, answer: '5' })).status, 200);
  const submission = (await req('classroom', staff)).data.groups[0].assignments[0].submissions[0];
  const review = { action: 'assignment-review', id: 'legacy-group', task: task.id, submission: submission.id, score: 97 };
  assert.equal((await req('classroom', student, review)).status, 403);
  assert.equal((await req('classroom', staff, review)).status, 200);
  assert.equal((await req('classroom', student)).data.groups[0].assignments[0].mySubmission.score, 97);
  const archive = { action: 'archive-group', id: 'legacy-group', archived: true };
  assert.equal((await req('classroom', student, archive)).status, 403);
  assert.equal((await req('classroom', staff, { action: 'assignment-create', id: 'legacy-group', title: 'Тест', instructions: 'Шарт', shareId: 'not-owned' })).status, 403);
  assert.equal((await req('classroom', staff, archive)).status, 200);
  const archived = (await req('classroom', student)).data.groups[0];
  assert.ok(archived.archivedAt);
  assert.equal(archived.assignments[0].mySubmission.score, 97);
  assert.equal(archived.assignments[0].mySubmission.email, undefined);
  assert.equal((await req('classroom', student, mark)).status, 409);
  assert.equal((await req('classroom', staff, { ...archive, archived: false })).status, 200);
  assert.equal((await req('classroom', student)).data.groups[0].archivedAt, null);

  const bank = require('../subjects-server');
  const answers = [bank.math.rows[0][3], null];
  const attempt = { id: crypto.randomUUID(), subject: 'math', elapsed: 10, responses: answers.map((answer, i) => [i, answer]), profileId: newStudent.data.profileId };
  const grade = await req('subject-results', student, attempt);
  assert.equal(grade.data.result.score, 75);
  assert.equal(grade.data.result.unanswered, 1);
  assert.equal((await req('subject-results', student, attempt)).status, 200);
  assert.equal((await req('subject-results', student)).data.results.length, 1);
  assert.equal(grade.data.result.mode, 'practice');
  const mock = await req('subject-results', student, { ...attempt, id: crypto.randomUUID(), mode: 'mock' });
  assert.equal(mock.status, 200);
  assert.equal(mock.data.result.mode, 'mock');
  assert.equal((await req('subject-results', student, { ...attempt, id: crypto.randomUUID(), mode: 'other' })).status, 400);

  const pool = await req('test-pool', staff, { subject: 'main', topics: ['abs14', 'linineq14'], level: 'all', count: 5 });
  assert.equal(pool.status, 200);
  assert.equal(pool.data.questions.length, 5);
  const draft = { name: 'Бөлүм', seconds: 30, questions: [{ question: '2 + 2?', options: ['2', '3', '4', '5'], answer: 2, explanation: '2 + 2 = 4.' }] };
  const saved = (await req('tests', staff, draft)).data.test;
  const { shareId } = (await req('tests/publish', staff, { id: saved.id })).data;
  const started = await req('online-test/start', student, { shareId });
  assert.equal(started.data.questions[0].answer, undefined);
  assert.equal((await req('online-test/submit', student, { shareId, answers: [2] })).data.result.percent, 100);
  assert.equal((await req('online-test/submit', student, { shareId, answers: [0] })).data.result.percent, 100);

  const papers = await req('paper-variants', staff, { id: saved.id, updated: saved.updated, count: 2 });
  assert.equal(papers.status, 200);
  assert.equal(new Set(papers.data.variants.map(row => row.code)).size, 2);
  const paper = papers.data.variants[0];
  const answersForPaper = paper.questions.map(row => row.answer);
  assert.equal(paper.questions[0].options[answersForPaper[0]], '4');
  assert.equal((await req('paper-variants/' + paper.code, student)).status, 403);
  const member = (await req('classroom', staff)).data.groups[0].members[0];
  const paperGrade = { code: paper.code, groupId: 'legacy-group', memberId: member.id, answers: answersForPaper };
  const graded = await req('paper-grades', staff, paperGrade);
  assert.equal(graded.data.grade.percent, 100);
  const repeated = await req('paper-grades', staff, paperGrade);
  assert(repeated.data.unchanged);
  assert.equal(repeated.data.id, graded.data.id);
  assert.equal((await req('classroom', student)).data.groups[0].paperGrades[0].correct, 1);
  assert.equal((await req('classroom', student)).data.groups[0].paperGrades[0].answers, undefined);

  const now = Date.now();
  const event = { name: 'Алгебра CUP', testId: saved.id, opensAt: now - 1_000, closesAt: now + 120_000, duration: 1, listed: false };
  assert.equal((await req('cup', student, event)).status, 403);
  const newCup = await req('cup', staff, event);
  assert.equal(newCup.status, 200);
  const address = 'cup/' + newCup.data.cup.id;
  assert.equal((await req('cup', student)).data.cups.length, 0);
  assert.equal((await req(address + '/start', staff, { alias: 'Teacher' })).status, 403);
  assert.equal((await req(address + '/start', student, { alias: 'Окуучу', ranking: true })).status, 200);
  assert.equal((await req(address + '/start', other, { alias: 'Жашыруун', ranking: false })).status, 200);
  const liveCup = (await req(address, student)).data;
  assert.equal(liveCup.attempt.questions[0].answer, undefined);
  assert.equal(liveCup.leaderboard, undefined);
  assert.equal((await req(address + "/answer", student, { index: 0, choice: 1, profileId: "different-account" })).status, 409);
  assert.equal((await req(address, student)).data.attempt.answers[0], null);
  assert.equal((await req(address + '/answer', student, { index: 0, choice: 2 })).status, 200);
  assert.equal((await req(address, student)).data.attempt.answers[0], 2);
  assert.equal((await req(address + '/finish', student, {})).status, 200);
  assert.equal((await req(address + '/answer', student, { index: 0, choice: 1 })).status, 409);
  assert.equal((await req(address, student)).data.result, undefined);
  assert.equal((await req(address + '/start', student, { alias: 'Changes', ranking: false })).status, 200);

  const advance = t.mock.method(Date, 'now', () => now + 125_000);
  assert.equal((await req(address + '/answer', other, { index: 0, choice: 2 })).status, 409);
  const ended = (await req(address, student)).data;
  assert.equal(ended.result.review[0].correct, 2);
  assert.equal(ended.result.percent, 100);
  assert.deepEqual(ended.leaderboard.map(row => row.alias), ['Окуучу']);
  assert.deepEqual((await req(address, staff)).data.leaderboard.map(row => row.alias), ['Окуучу', 'Жашыруун']);
  advance.mock.restore();

  assert.equal((await app.request('logout', { cookie: staff, body: {}, origin: 'https://outside.example' })).status, 403);
  assert.equal((await req('logout', staff, {})).status, 200);
  assert.equal((await req('me', staff)).data.email, null);
  assert.equal((await req('me', student)).data.email, studentEmail);
});
