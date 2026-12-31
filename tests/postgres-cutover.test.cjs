'use strict';

const assert = require('node:assert/strict');
const { spawn, execFileSync, execFile } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { promisify } = require('node:util');
const { setTimeout: delay } = require('node:timers/promises');
const { Pool } = require('pg');

const binaries = process.env.AGARTUU_TEST_PG_BIN;
const project = path.resolve(__dirname, '..');
const teacher = 'teacher@example.invalid';
const adminKey = 'synthetic-postgres-admin-0123456789';
const students = ['student-one@example.invalid', 'student-two@example.invalid'];
const score = (id, points) => ({ id, mode: 'exam', day: '2026-01-12', total: 20, correct: 16, score: points });
const initial = score('legacy-score', 180);
const beforeSwitch = score('before-switch', 181);
const cutover = path.join(project, 'tools', 'account-cutover.cjs');
const previousAccountSql = 'UPDATE ort_accounts_v12 SET payload=$2::jsonb WHERE email=$1';

function postgresCommand(binary, args) {
  return execFileSync(path.join(binaries, binary), args, { encoding: 'utf8', timeout: 15000 });
}

async function startApp(children, url, sandbox = false) {
  const script = `
    require('./firebase-server').verify = async email => ({ email, sub: email, exp: Math.floor(Date.now() / 1000) + 3600 });
    const { server } = require('./server');
    server.listen(0, '127.0.0.1', () => process.send(server.address().port));
  `;
  const child = spawn(process.execPath, ['-e', script], {
    cwd: project,
    env: { ...process.env, DATABASE_URL: url, RENDER: 'true', ORT15_ENABLE: '',
      ORT_ADMIN_EMAIL: teacher, ORT_ADMIN_UID: teacher, ORT_ADMIN_SETUP_KEY: adminKey,
      RENDER_EXTERNAL_HOSTNAME:sandbox?'agartuu-staging.onrender.com':'' },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  children.push(child);
  const port = await Promise.race([
    once(child, 'message').then(([port]) => port),
    once(child, 'exit').then(([code]) => { throw Error('Test server exited before startup: ' + code); })
  ]);
  return async (endpoint, cookie, body, raw) => {
    const response = await fetch(`http://127.0.0.1:${port}/api/account/${endpoint}`, {
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), ...raw,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...raw?.headers },
      signal: AbortSignal.timeout(7000)
    });
    return {
      status: response.status,
      cookie: response.headers.get('set-cookie')?.split(';')[0],
      body: await response.json()
    };
  };
}

test('PostgreSQL regression: cutover fences stale writers and concurrent saves, backup, and rollback preserve account data', {
  skip: binaries ? false : 'Set AGARTUU_TEST_PG_BIN to the PostgreSQL bin directory',
  timeout: 60000
}, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-pg-'));
  const data = path.join(root, 'cluster');
  await fs.mkdir(path.join(root, 'socket'), { mode: 0o700 });
  const socket = path.join(root, 'socket');
  const user = os.userInfo().username;
  const args = ['-h', socket, '-U', user, '--no-password'];
  const dbUrl = name => `postgresql://${encodeURIComponent(user)}@localhost/${name}?host=${encodeURIComponent(socket)}`;
  const pool = new Pool({ connectionString: dbUrl('postgres') });
  const children = [];
  let postgresStarted = false;
  t.after(async () => {
    await Promise.all(children.map(async child => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }));
    await pool.end();
    // pg-pool can resolve end() before the last socket has closed. Allow the
    // fixture backends to drain instead of forcing a disconnect during teardown.
    if (postgresStarted) postgresCommand('pg_ctl', ['-D', data, '-m', 'smart', '-w', 'stop']);
    await fs.rm(root, { recursive: true, force: true });
  });
  postgresCommand('initdb', ['-D', data, '-A', 'trust', '--no-locale', '--encoding=UTF8', '-U', user]);
  postgresCommand('pg_ctl', ['-D', data, '-l', path.join(root, 'postgres.log'), '-o', `-k ${socket} -c listen_addresses=''`, '-w', 'start']);
  postgresStarted = true;
  const [first, next] = await Promise.all([startApp(children, dbUrl('postgres')), startApp(children, dbUrl('postgres'))]);
  assert.equal((await first('status')).body.writeReady, false);
  assert.equal((await next('firebase', null, { idToken: teacher })).status, 503);

  const group = { id: 'old-group', name: 'Old group', code: 'JOINME', members: [] };
  const baseline = { role: 'teacher', firebaseUid: teacher, verified: true, groups13: [group], results: [initial],
    tests16: [{ id: 'existing-test' }], onlineAttempts16: { existing: { result: { percent: 80 } } } };
  await pool.query('INSERT INTO ort_accounts_v12 VALUES ($1, $2::jsonb)', [teacher, JSON.stringify(baseline)]);
  const legacy = await pool.connect();
  const account = async (email = teacher) => (await pool.query('SELECT payload FROM ort_accounts_v12 WHERE email=$1', [email])).rows[0]?.payload;
  const applyFence = async action => {
    const { stdout } = await promisify(execFile)(process.execPath, [cutover, action], {
      env: { ...process.env, DATABASE_URL: dbUrl('postgres') }, encoding: 'utf8', timeout: 12000
    });
    return JSON.parse(stdout).accountWriteFence;
  };
  async function waitForLock(fragment) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const { rows } = await pool.query(
        "SELECT 1 FROM pg_stat_activity WHERE wait_event_type='Lock' AND strpos(query, $1) > 0", [fragment]
      );
      if (rows.length) return;
      await delay(25);
    }
    assert.fail('Database operation never waited for its lock');
  }
  try {
    // A legacy request which began before the switch may commit before the fence.
    await legacy.query('BEGIN');
    await legacy.query(previousAccountSql, [teacher, JSON.stringify({ ...baseline, results: [initial, beforeSwitch] })]);
    const enable = applyFence('enable');
    try { await waitForLock('LOCK TABLE public.ort_accounts_v12,'); }
    finally { await legacy.query('COMMIT'); }
    assert.equal(await enable, 'enabled');
    assert.equal(await applyFence('status'), 'enabled');
    const staleWrite = () => legacy.query(previousAccountSql, [teacher, JSON.stringify(baseline)]);
    await assert.rejects(staleWrite(), { code: '55000' });
    await assert.rejects(legacy.query('DELETE FROM ort_backups_v13 WHERE email = $1', [teacher]), { code: '55000' });

    const login = async (app, email) => {
      const result = await app('firebase', null, { idToken: email, remember: true });
      assert.equal(result.status, 200);
      return { cookie: result.cookie, profileId: result.body.profileId };
    };
    const teacherSession = await login(first, teacher);
    const members = await Promise.all(students.map(email => login(next, email)));
    // A private invitation can be resolved by another process without exposing the sender.
    const challenge = (app,session,body) => app('challenge23',session.cookie,{profileId:session.profileId,...body});
    assert.equal((await challenge(first,teacherSession,{action:'start',kind:'logic'})).status,403);
    const game = await challenge(first,members[0],{action:'start',kind:'logic'});
    assert.equal(game.status,200);
    assert.equal(game.body.questions.length,3);
    const gameId = game.body.id;
    const submit = {action:'finish',id:gameId,answers:[0,1,2]};
    assert.equal((await challenge(next,members[1],submit)).status,409);
    const finishedGame = await challenge(first,members[0],submit);
    assert.equal(finishedGame.status,200);
    const link = await challenge(first,members[0],{action:'share',id:gameId});
    assert.equal(link.status,200);
    const peerGame = await challenge(next,members[1],{action:'start',invite:link.body.token});
    assert.equal(peerGame.status,200);
    assert.deepEqual(peerGame.body.questions,game.body.questions);
    assert.equal(peerGame.body.opponent,finishedGame.body.correct);
    assert.doesNotMatch(JSON.stringify(peerGame.body),/answer|explanation|profileId|@/);
    const save = (app, session, row) => app('results', session.cookie, { profileId: session.profileId, results: [row] });
    const createTest = { name: 'Concurrent test', seconds: 15,
      questions: [{ question: '2+2?', options: ['1', '2', '3', '4'], answer: 3 }] };
    const newScores = [score('concurrent-a', 191), score('concurrent-b', 192)];
    await legacy.query('BEGIN');
    await legacy.query('SELECT email FROM ort_accounts_v12 WHERE email=$1 FOR UPDATE', [teacher]);
    const waitingWrite = save(first, teacherSession, newScores[0]);
    try {
      await waitForLock('SELECT email, payload FROM public.ort_accounts_v12 WHERE email = $1');
      const independent = await next('profile', members[0].cookie, { name: 'Independent student', target: 200 });
      assert.equal(independent.status, 200);
    } finally { await legacy.query('ROLLBACK'); }
    assert.equal((await waitingWrite).status, 200);
    const responses = await Promise.all([
      ...newScores.map((row, i) => save(i ? next : first, teacherSession, row)),
      next('profile', teacherSession.cookie, { name: 'New profile', target: 210 }),
      first('tests', teacherSession.cookie, createTest),
      ...members.map((session, i) => (i ? next : first)('classroom', session.cookie, {
        action: 'join', code: group.code, alias: 'Student ' + i, consent: true
      })),
      ...members.map((session, i) => save(next, session, score('member-' + i, 170 + i)))
    ]);
    assert(responses.every(response => response.status === 200), JSON.stringify(responses.map(x => x.status)));
    await assert.rejects(staleWrite(), { code: '55000' });
    const updated = await account();
    assert.deepEqual(updated.results.map(x => x.id).sort(), [initial, beforeSwitch, ...newScores].map(x => x.id).sort());
    assert.equal(updated.profile16.name, 'New profile');
    assert.equal(updated.groups13[0].id, group.id);
    assert.deepEqual(updated.groups13[0].members.map(x => x.email).sort(), students);
    assert.deepEqual(updated.tests16.map(x => x.id), ['existing-test', responses[3].body.test.id]);
    assert.equal(updated.onlineAttempts16.existing.result.percent, 80);
    for (const [i, email] of students.entries()) assert.equal((await account(email)).results[0].id, 'member-' + i);
    assert.deepEqual((await next('auto-backup', teacherSession.cookie)).body.payload.results, updated.results);

    // Beta 18 dashboard and daily challenge use the same fenced transaction path as legacy saves.
    assert.equal((await next('dashboard18')).status, 401);
    const dashboard = await next('dashboard18', members[0].cookie);
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.body.best, 170);
    assert.equal(dashboard.body.average, 170);
    assert.equal(dashboard.body.count, 1);
    assert.equal(dashboard.body.target, 200);
    assert.equal(dashboard.body.xp, 0);
    assert.deepEqual(dashboard.body.groups, []);
    const payload = { day:dashboard.body.today, profileId:members[0].profileId, language:'ru' };
    assert.equal((await next('daily18', members[1].cookie, { ...payload, action:'start' })).status, 409);
    assert.equal((await next('daily18', members[0].cookie, { ...payload, day:'2000-01-01', action:'start' })).status, 409);
    const burst = await Promise.all(Array.from({length:20}, () => next('daily18', members[1].cookie,
      { ...payload, profileId:members[1].profileId, action:'invalid' })));
    assert(burst.some(reply => reply.status === 429));
    const [opened, openedAgain] = await Promise.all([
      first('daily18', members[0].cookie, { ...payload, action:'start' }),
      next('daily18', members[0].cookie, { ...payload, language:'ky', action:'start' })
    ]);
    assert.equal(opened.status, 200);
    assert.deepEqual(opened.body, openedAgain.body);
    assert.deepEqual(opened.body.questions.map(row => row.sec), ['A','B','C','D','E']);
    assert(opened.body.questions.every(row => !('answer' in row) && !('explanation' in row)));
    const invalid = await first('daily18', members[0].cookie, { ...payload, action:'complete', choices:[0,0,0,0,999] });
    assert.equal(invalid.status, 400);
    const complete = choices => ({ ...payload, action:'complete', choices });
    const [answer, retry] = await Promise.all([
      first('daily18', members[0].cookie, complete([0,0,0,0,0])),
      next('daily18', members[0].cookie, complete([1,1,1,1,1]))
    ]);
    assert.equal(answer.status, 200);
    assert.deepEqual(answer.body.result, retry.body.result);
    assert(answer.body.questions.every(row => Number.isInteger(row.answer)));
    assert.equal((await next('dashboard18', members[0].cookie)).body.xp, answer.body.result.xp);
    const ranking = (i, enabled, alias) => next('dashboard18/ranking', members[i].cookie, { profileId:members[i].profileId, enabled, alias });
    assert.equal((await ranking(0,true,students[0])).status, 400);
    assert.equal((await ranking(0,true,'North star')).status, 200);
    const ranked = (await first('dashboard18', members[0].cookie)).body;
    assert.deepEqual(ranked.groups[0].leaders, [{ place:1, alias:'North star', mine:true, xp:answer.body.result.xp }]);
    assert(!JSON.stringify(ranked.groups).includes(students[1]));
    assert.deepEqual((await next('dashboard18', members[1].cookie)).body.groups, []);
    assert.equal((await ranking(0,false)).status, 200);
    assert.deepEqual((await first('dashboard18', members[0].cookie)).body.groups, []);
    const student = await account(students[0]);
    assert.equal(student.role, 'student');
    assert.equal(student.profile16.target, 200);
    assert.equal(student.results[0].id, 'member-0');
    assert.deepEqual((await account()).groups13, updated.groups13);

    // A failure at COMMIT must not acknowledge the profile update.
    await pool.query(`
      CREATE FUNCTION refuse_fixture_profile() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.payload->'profile16'->>'name' = 'Revert at commit' THEN
          RAISE EXCEPTION 'fixture failure';
        END IF;
        RETURN NEW;
      END $$;
      CREATE CONSTRAINT TRIGGER refuse_fixture_profile AFTER UPDATE ON ort_accounts_v12
      DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION refuse_fixture_profile();
    `);
    const failed = await first('profile', teacherSession.cookie, { name: 'Revert at commit', target: 210 });
    assert.equal(failed.status, 503);
    assert.deepEqual(await account(), updated);
    await pool.query('DROP TRIGGER refuse_fixture_profile ON ort_accounts_v12; DROP FUNCTION refuse_fixture_profile()');

    const { openCertificates, awardsFor } = require('../certificates-server');
    const { randomUUID, randomBytes } = require('node:crypto');
    const participants = [students[0], students[1], null, null];
    const board = participants.map((_email, index) => ({
      id: randomBytes(24).toString('hex'), name: 'Player ' + (index + 1), rank: index + 1, score: 1000 - index
    }));
    const certificateRoom = {
      gameId: randomUUID(), current: 3, finishedAt: Date.now(), owner: teacher,
      meta: { contest: 'PostgreSQL fixture', organizer: 'Fixture Teacher' },
      players: new Map(board.map((player, index) => [player.id, { email: participants[index], certificateName: index === 0 ? 'Өмүр Үсөн уулу' : player.name }]))
    };
    const certificateStore = await openCertificates(root, pool);
    const signature = { name: 'Fixture Teacher', strokes: [[[50, 80], [100, 130], [170, 50]]], authorized: true };
    const snapshot = { version: 17, organizer: signature };
    const concurrent = await Promise.all([
      certificateStore.issue(awardsFor(certificateRoom, board, snapshot)),
      certificateStore.issue(awardsFor(certificateRoom, board, snapshot))
    ]);
    await certificateStore.issue(awardsFor(certificateRoom, board, { version: 17 }));
    const savedCertificate = await certificateStore.find(concurrent[0][0].id);
    assert.deepEqual(savedCertificate.signature_snapshot, snapshot);
    const original = await pool.query('SELECT count(*)::int AS total FROM ort_live_certificates_v16 WHERE game_id=$1', [certificateRoom.gameId]);
    assert.equal(original.rows[0].total, 3);
    assert.deepEqual(concurrent[0].map(row => row.id), concurrent[1].map(row => row.id));
    assert.deepEqual(concurrent[0].map(row => row.place), [1, 2, 3]);
    const listed = await next('certificates', members[0].cookie);
    assert.equal(listed.body.certificates[0].recipient, 'Өмүр Үсөн уулу');
    assert.equal(Object.hasOwn(listed.body.certificates[0], 'winner_email'), false);
    assert.equal((await next('certificates/organized', teacherSession.cookie)).body.certificates.length, 3);
    assert.equal((await next('certificates/organized', members[0].cookie)).status, 403);

    const image = await require('sharp')({create:{width:40,height:32,channels:3,background:'#4666aa'}}).png().toBuffer();
    const photo = await first('profile-photo', members[0].cookie, null, {
      method:'POST', body:image, headers:{'Content-Type':'image/png','X-AGARTUU-Profile':members[0].profileId}
    });
    assert.equal(photo.status,200);
    assert.match(photo.body.profile.photo,/^data:image\/webp;base64,/);
    assert.equal((await next('me', members[0].cookie)).body.profile.photo,photo.body.profile.photo);

    const backup = path.join(root, 'backup.dump');
    postgresCommand('pg_dump', [...args, '-Fc', '-f', backup, 'postgres']);
    postgresCommand('createdb', [...args, 'restored']);
    postgresCommand('pg_restore', [...args, '--exit-on-error', '-d', 'restored', backup]);
    const restored = new Pool({ connectionString: dbUrl('restored') });
    try {
      for (const table of ['ort_accounts_v12', 'ort_backups_v13', 'ort_sessions_v16', 'ort_live_certificates_v16']) {
        const sql = `SELECT to_jsonb(row) AS record FROM ${table} AS row ORDER BY to_jsonb(row)::text`;
        assert.deepEqual((await restored.query(sql)).rows, (await pool.query(sql)).rows);
      }
      await assert.rejects(restored.query(previousAccountSql, [teacher, JSON.stringify(baseline)]), { code: '55000' });
    } finally { await restored.end(); }

    assert.equal(await applyFence('disable'), 'disabled');
    assert.equal((await next('profile', teacherSession.cookie, { name: 'Obsolete Beta 4 request', target: 220 })).status, 503);
    // A restarted legacy server reloads the live row before writing on rollback.
    const freshLegacyPayload = await account();
    const rollbackScore = score('after-rollback', 205);
    await legacy.query(previousAccountSql, [teacher, JSON.stringify({
      ...freshLegacyPayload, results: [...freshLegacyPayload.results, rollbackScore]
    })]);
    const rolledBack = await account();
    assert.deepEqual(rolledBack, { ...updated, results: [...updated.results, rollbackScore] });

    assert.equal(await applyFence('enable'), 'enabled');
    const activate = await first('admin/activate', teacherSession.cookie, { key: adminKey });
    assert.equal(activate.status, 200);
    const directory = (await first('admin/users?role=admin&state=enabled', teacherSession.cookie)).body;
    assert.equal(directory.total, 1);
    assert.equal(directory.items[0].id, teacherSession.profileId);
    assert.equal(directory.items[0].name, 'New profile');
    assert.equal(directory.items[0].firebaseUid, undefined);
    const studentBefore = await account(students[0]);
    const action = async action => first('admin/users/' + members[0].profileId, teacherSession.cookie, {
      action, confirmation: 'ЫРАСТАЙМ'
    });
    assert.equal((await action('grant')).status, 200);
    const restarted = await startApp(children, dbUrl('postgres'));
    assert.equal((await restarted('me', members[0].cookie)).body.role, 'teacher');
    const freshSession = await login(restarted, students[0]);
    assert.equal((await restarted('me', freshSession.cookie)).body.role, 'teacher');
    assert.equal((await restarted('me', freshSession.cookie)).body.profile.photo,photo.body.profile.photo);
    assert.equal((await action('revoke')).status, 200);
    assert.equal((await restarted('me', freshSession.cookie)).body.role, 'student');
    const studentAfter = await account(students[0]);
    assert.deepEqual(studentAfter.results, studentBefore.results);
    assert.deepEqual(studentAfter.profile16, studentBefore.profile16);
    const ownerAfter = await account();
    assert.deepEqual(ownerAfter.groups13, rolledBack.groups13);
    assert.deepEqual(ownerAfter.results, rolledBack.results);
    assert.deepEqual(ownerAfter.tests16, rolledBack.tests16);
    assert.deepEqual(ownerAfter.onlineAttempts16, rolledBack.onlineAttempts16);
    assert.equal((await restarted('admin/audit', teacherSession.cookie)).body.items[0].action, 'account.revoke');
    const grantPath = 'admin/users/' + members[0].profileId + '/subscription';
    const grant = {confirmation:'ЫРАСТАЙМ', role:'student', revision:0, action:'grant', days:30, reason:'Fixture access'};
    const grants = await Promise.all([first, restarted].map(app=>app(grantPath,teacherSession.cookie,grant)));
    assert.deepEqual(grants.map(reply=>reply.status).sort(),[200,409]);
    const afterGrant = await account(students[0]);
    assert.deepEqual(afterGrant.results, studentAfter.results);
    assert.deepEqual(afterGrant.profile16, studentAfter.profile16);
    const durable = await next('subscription',freshSession.cookie);
    assert.equal(durable.body.plan,'studentPremium');
    assert.equal(durable.body.history.length,1);
    assert.equal((await next('admin/audit',teacherSession.cookie)).body.items[0].action,'subscription.grant');
    assert.equal((await restarted(grantPath,teacherSession.cookie,{...grant, revision:1, action:'revoke'})).status,200);
    assert.equal((await first('subscription',freshSession.cookie)).body.plan,'studentFree');
    const billing = await startApp(children,dbUrl('postgres'),true);
    const parallel = await startApp(children,dbUrl('postgres'),true);
    const offers = await billing('admin/subscription-promotions',teacherSession.cookie,{
      confirmation:'ЫРАСТАЙМ',revision:0,promotion:{code:'PGFIXTURE',kind:'fixed',value:49,role:'student',maxUses:1,active:true}
    });
    assert.equal(offers.status,200);
    const quoteBody = {profileId:freshSession.profileId,revision:0,offer:'studentPremium-30',promo:'PGFIXTURE'};
    const quote = (await billing('subscription/quote',freshSession.cookie,quoteBody)).body;
    assert.equal(quote.total,250);
    const order = (await billing('subscription/orders',freshSession.cookie,{
      ...quoteBody,requestId:randomUUID(),provider:'freedomPay',total:quote.total,promotionRevision:quote.promotionRevision
    })).body;
    const event = {profileId:freshSession.profileId,outcome:'paid'};
    const replies = await Promise.all([billing,parallel].map(app=>
      app('subscription/orders/'+order.id+'/simulate',freshSession.cookie,event)));
    assert(replies.every(reply=>reply.status===200 && reply.body.state==='paid'));
    const persisted = await account(students[0]);
    assert.equal(persisted.testOrders22.length,1);
    assert.deepEqual(persisted.results,studentBefore.results);
    assert.equal((await account()).subscriptionPromotions22.items[0].used,1);
    assert.equal((await parallel('subscription',freshSession.cookie)).body.plan,'studentPremium');
    assert.equal((await next('subscription',freshSession.cookie)).body.plan,'studentFree');

  } finally { legacy.release(); }
});
