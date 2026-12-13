'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const register = require('../account-server');
const firebase = require('../firebase-server');

const owner = 'owner@example.invalid';
const staff = 'teacher@example.invalid';
const pupil = 'pupil@example.invalid';
const second = 'second@example.invalid';
const key = 'fixture-key-not-for-deployment-0123456789';
const confirmation = 'ЫРАСТАЙМ';

async function open(root) {
  const app = express();
  register(app, express);
  const server = await new Promise(resolve => { const server = app.listen(0, '127.0.0.1', () => resolve(server)); });
  return {
    close: () => new Promise(resolve => server.close(resolve)),
    async request(route, cookie, data, headers = {}) {
      const response = await fetch('http://127.0.0.1:' + server.address().port + route, {
        method: data ? 'POST' : 'GET',
        headers: { ...(cookie ? { Cookie: cookie } : {}), ...(data ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: Buffer.isBuffer(data) ? data : data ? JSON.stringify(data) : undefined
      });
      return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0], data: await response.json() };
    },
    root
  };
}

test('Beta 5 admin permissions, durable role changes, applications, blocking, reports and content', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-admin-'));
  delete process.env.DATABASE_URL;
  process.env.ORT_DATA_DIR = root;
  process.env.ORT_ADMIN_EMAIL = owner;
  process.env.ORT_ADMIN_UID = 'uid:' + owner;
  process.env.ORT_ADMIN_SETUP_KEY = key;
  process.env.AGARTUU_REVIEW_BANK_FILE = path.join(root, 'review.json');
  t.after(() => { delete process.env.AGARTUU_REVIEW_BANK_FILE; });
  const fields = { topic: 'Алгебра', difficulty: 'easy', answer: 1, languages: {
    ky: { prompt: '3 + 4 канча?', options: ['6', '7', '8', '9', '10'], explanation: 'Үчкө төрттү кош.' },
    ru: { prompt: 'Сколько будет 3 + 4?', options: ['6', '7', '8', '9', '10'], explanation: 'Прибавь четыре к трём.' }
  } };
  await fs.writeFile(process.env.AGARTUU_REVIEW_BANK_FILE, JSON.stringify({ version: 'test-bank', questions: [
    { ...fields, id: 'original-1', section: 'B', assessment: false }
  ] }));
  const original = { firebaseUid: 'uid:' + owner, verified: true, role: 'student',
    profile16: { name: 'Учурдагы аккаунт' },
    assessment17: { history: [{ id: 'assessment-owner', date: new Date().toISOString(), score: 45, maximum: 60 }] },
    results: [{ id: 'owner-result', mode: 'exam', day: '2026-01-01', score: 190, correct: 15, total: 20 }] };
  await fs.writeFile(path.join(root, 'accounts.json'), JSON.stringify({
    [owner]: original,
    [staff]: { firebaseUid: 'uid:' + staff, verified: true, role: 'teacher',
      groups13: [{ id: 'existing-group', code: 'TESTCODE', name: 'Учурдагы группа', members: [{ email: pupil, alias: 'Окуучу' }] }] },
    [pupil]: { firebaseUid: 'uid:' + pupil, verified: true, role: 'student', profile16: { name: 'Айжан' },
      salt: 'private-salt', hash: 'private-hash',
      onlineAttempts16: { old: { result: { percent: 95 }, endsAt: Date.now() } },
      feedback16: [{ id: 'feedback', source: 'Q1', message: 'Текшерүү', date: new Date().toISOString() }] }
  }));
  t.mock.method(firebase, 'verify', async token => ({ email: token, sub: 'uid:' + token, exp: Date.now() / 1000 + 3600 }));
  let app = await open(root);
  t.after(async () => { await app.close(); await fs.rm(root, { recursive: true, force: true }); });
  const account = (route, session, data) => app.request('/api/account/' + route, session?.cookie, data);
  const login = email => account('firebase', null, { idToken: email, requestedRole: 'admin', remember: true });
  const me = await login(owner), teacher = await login(staff), student = await login(pupil), other = await login(second);
  const id = crypto.createHash('sha256').update(pupil).digest('hex').slice(0, 32);
  const otherId = other.data.profileId;
  for (const denied of [teacher, student]) {
    for (const route of ['admin', 'admin/users', 'admin/users/' + id, 'admin/applications', 'admin/audit', 'admin/content', 'admin/feedback', 'admin/question-audit', 'admin/smart-flags', 'admin/question-review', 'admin/question-review/original-1', 'admin/main-questions', 'admin/service-health'])
      assert.equal((await account(route, denied)).status, 403);
    assert.equal((await account('admin/users/' + id, denied, { action: 'grant', confirmation })).status, 403);
    assert.equal((await account('admin/activate', denied, { key })).status, 403);
  }
  assert.equal((await account('admin', null)).status, 401);
  assert.equal((await account('classroom', student, { action: 'set-role', email: pupil, role: 'teacher' })).status, 400);
  assert.equal((await account('admin/activate', me, { key: 'incorrect' })).status, 403);
  assert.equal((await account('admin/activate', me, { key })).status, 200);
  assert.equal((await account('me', me)).data.role, 'admin');
  assert.equal((await account('results', me)).data.results[0].id, 'owner-result');
  const publicFooter = () => app.request('/api/footer-contacts');
  const contactPath = 'admin/footer-contacts';
  assert.deepEqual((await publicFooter()).data,{contacts:{}});
  assert.equal((await account(contactPath, teacher)).status,403);
  assert.equal((await account(contactPath, student,{confirmation,revision:0,contacts:{}})).status,403);
  assert.equal((await account(contactPath, me,{revision:0,contacts:{}})).status,400);
  for (const value of ['javascript:alert(1)','https://instagram.com.example.invalid/agartuu','https://instagram.com/p/abc']) {
    const badContact = await account(contactPath, me,{confirmation,revision:0,contacts:{instagram:value}});
    assert.equal(badContact.status,400);
    assert.equal(badContact.data.channel,'instagram');
  }
  const savedContacts = await account(contactPath, me,{
    confirmation, revision:0, contacts:{
      instagram:'https://instagram.com/agartuu/', whatsapp:'+996 (555) 000-000', telegram:'', email:'help@example.invalid'
    }
  });
  assert.deepEqual(savedContacts.data,{revision:1,contacts:{instagram:'agartuu',whatsapp:'996555000000',email:'help@example.invalid'}});
  assert.equal((await account(contactPath, me,{confirmation,revision:0,contacts:{}})).status,409);
  assert.deepEqual((await publicFooter()).data,{contacts:savedContacts.data.contacts});
  assert.deepEqual((await account(contactPath, me,{confirmation,revision:1,contacts:{}})).data,{contacts:{},revision:2});
  assert.deepEqual((await publicFooter()).data,{contacts:{}});
  assert.equal((await account('results', me)).data.results[0].id,'owner-result');

  const signature = { action: 'save', name: 'Директор Өмүр', title: '', authorized: true, strokes: [[[25, 10], [55, 85], [300, 145]]] };
  assert.equal((await account('certificate-signature', student, signature)).status, 403);
  assert.equal((await account('certificate-signature', student)).status, 403);
  const director = (await account('certificate-signature', me, signature)).data.signature;
  assert.equal(director.title, 'Платформанын директору');
  assert.equal((await account('certificate-signature', me, signature)).status, 409);
  const teacherSignature = (await account('certificate-signature', teacher, { ...signature, name: 'Мугалим', email: owner })).data.signature;
  assert.equal(teacherSignature.name, 'Мугалим');
  assert.equal((await account('certificate-signature', me)).data.signature.name, 'Директор Өмүр');
  assert.equal((await account('certificate-signature', teacher, { action: 'revoke', revision: teacherSignature.revision })).data.signature.authorized, false);
  const history = (await account('admin/audit', me)).data.items;
  assert(history.some(row => row.action === 'certificate.signature.revoke'));
  assert(history.every(row => !Object.hasOwn(row, 'strokes')));
  assert.equal((await account('admin/smart-flags', me)).data.flags.diagnostic, false);
  assert.equal((await account('admin/smart-flags', me, { key: 'diagnostic', enabled: false, confirmation })).status, 200);
  assert.equal((await account('diagnostic', student, { action: 'start', total: 15, language: 'ky' })).status, 503);
  assert.equal((await account('admin/smart-flags', me, { key: 'diagnostic', enabled: true, confirmation })).status, 200);
  assert.equal((await account('admin/question-audit?source=ky', me)).data.sources[0].source, 'ky');
  const adminOverview = (await account('admin', me)).data;
  assert.equal(adminOverview.series.length, 30);
  assert.equal(adminOverview.stats.superAdmins, 1);
  assert.equal(adminOverview.stats.tests, 3);
  assert.ok(adminOverview.series.some(row => row.tests === 2));
  assert.ok(adminOverview.health.lastFirebaseVerification);
  const review = 'admin/question-review/original-1';
  const pendingReview = (await account('admin/question-review?section=B&difficulty=easy&language=ru', me)).data;
  assert.equal(pendingReview.counts.pending, 1);
  assert.equal(pendingReview.items[0].prompt, fields.languages.ru.prompt);
  assert.equal(Object.hasOwn(pendingReview.items[0], 'answer'), false);
  const updateReview = { status: 'pending', version: 'test-bank', revision: 0, fields: { ...fields, topic: 'Сандар' }, confirmation };
  assert.equal((await account(review, teacher, updateReview)).status, 403);
  assert.equal((await account(review, me, updateReview)).status, 200);
  assert.equal((await account(review, me, updateReview)).status, 409);
  const transition = (status, revision) => account(review, me, { status, revision, version: 'test-bank', confirmation });
  assert.equal((await transition('approved', 1)).status, 200);
  assert.equal((await transition('archived', 2)).status, 200);
  assert.equal((await transition('pending', 3)).status, 200);
  const retained = (await account(review, me)).data;
  assert.equal(retained.source.topic, fields.topic);
  assert.equal(retained.question.topic, 'Сандар');
  assert.equal(retained.question.assessment, false);
  assert.equal(retained.revision, 4);
  assert.ok((await account('admin/audit', me)).data.items.some(row => row.action === 'question.approved'));
  const draft = { sec:'B', topicId:'percent', difficulty:'hard', question:'Сынамык жаңы тапшырма. 80 санынын 25 пайызы?',
    explanation:'80 × 0,25 = 20.', options:['12','20','24','40','60'], answer:1 };
  const pilotRoute = 'admin/main-questions/ky/ort19-ky-joined-ribbons';
  assert.equal((await account(pilotRoute, student)).status, 403);
  assert.equal((await account(pilotRoute, me)).data.status, 'draft');
  assert.equal((await account(pilotRoute, me, {action:'publish',revision:0,confirmation})).status, 400);
  assert.equal((await account('admin/question-topic-coverage',student)).status,403);
  const coverage = await account('admin/question-topic-coverage?language=ru',me);
  assert.equal(coverage.status,200);
  assert.equal(coverage.data.language,'ru');
  assert(coverage.data.topics.some(row=>row.unique===0));
  assert.equal(Object.values(coverage.data.evidence.A).reduce((a,b)=>a+b,0),60);
  const pdf = require('./fixtures/pdf194.cjs')();
  const sourceMetadata = {title:'Independent classroom handout',filename:'sample.pdf',author:'Fixture Author',
    license:'CC-BY-4.0',rightsUrl:'https://example.invalid/open-material',attested:true};
  const upload = (session, metadata=sourceMetadata, bytes=pdf, headers={})=>app.request('/api/account/admin/pdf-source',session?.cookie,bytes,{
    'Content-Type':'application/pdf','X-AGARTUU-Import-Confirm':'yes',
    'X-AGARTUU-PDF-Source':Buffer.from(JSON.stringify(metadata)).toString('base64url'),...headers
  });
  assert.equal((await upload(null)).status,401);
  assert.equal((await upload(student)).status,403);
  assert.equal((await upload(me,sourceMetadata,pdf,{'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await upload(me,{...sourceMetadata,rightsUrl:''})).status,400);
  assert.equal((await upload(me,{...sourceMetadata,license:'all-rights-reserved'})).status,400);
  assert.equal((await upload(me,sourceMetadata,Buffer.from('plain text'))).status,400);
  const registered=await upload(me);
  assert.equal(registered.status,201);
  const sourceId=registered.data.source.sha256;
  assert.equal(sourceId,crypto.createHash('sha256').update(pdf).digest('hex'));
  assert.equal((await upload(me)).data.duplicate,true);
  const importedDraft={language:'ky',page:1,sec:'B',topicId:'cubearea14',difficulty:'hard',
    question:'Сыноо барагы. Кубдун каптал беттери кандай плакаттардан жасалса болот?',
    options:['үч бурчтуктар','квадраттар','тегеректер','ромб эмес төрт бурчтуктар','трапециялар'],answer:1,
    explanation:'Кубдун алты бети тең квадрат. Бирдей алты квадрат жарайт.',
    solution:{given:'Кубдун формасындагы беттер суралат.',rule:'Кубдун ар бир бети квадрат.',reason:'Тең кырлар жана тик бурчтар квадратты түзөт.',steps:['Кубдун бир бетин карайбыз.','Беттердин баары бирдей болгондуктан квадраттарды тандайбыз.'],pitfall:'Беттерди каптал кырлары менен чаташтырууга болот.'},
    png:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2FAAAAAASUVORK5CYII='};
  const stagePdf = (session, rows)=>account('admin/pdf-imports',session,{sourceId,rows,confirmation});
  assert.equal((await stagePdf(teacher,[importedDraft])).status,403);
  const rejectedPdf=await stagePdf(me,[importedDraft,{...importedDraft,png:'data:image/svg+xml;base64,YQ=='}]);
  assert.equal(rejectedPdf.status,400);
  assert.equal(rejectedPdf.data.index,2);
  const savedPdf=await stagePdf(me,[importedDraft]);
  assert.equal(savedPdf.status,201);
  const importedId=savedPdf.data.items[0].id;
  const pdfQuestion='admin/main-questions/ky/'+importedId;
  const approvedBank=()=>app.request('/api/question-bank17/practice?language=ky');
  assert.equal((await approvedBank()).data.published.some(row=>row.id===importedId),false);
  assert.equal((await stagePdf(me,[importedDraft])).status,409);
  assert.equal((await account(pdfQuestion,me,{action:'approve',revision:1,confirmation})).status,200);
  assert.equal((await account(pdfQuestion,me,{action:'publish',revision:2,confirmation})).status,200);
  const publicQuestion=(await approvedBank()).data.published.find(row=>row.id===importedId);
  assert.equal(publicQuestion.provenance194.sha256,sourceId);
  assert.match(publicQuestion.figure,/^<img class="ag194-raster" src="data:image\/png;base64,/);
  assert.match(publicQuestion.explanation,/Fixture Author · CC-BY-4\.0/);
  assert.equal((await account(pdfQuestion,me,{action:'archive',revision:3,confirmation})).status,200);
  assert((await approvedBank()).data.removed.includes(importedId));
  const lessonLocale = title => ({title, objective:'Learning objective', theory:['Theory'], rules:['Rule'], formulas:['S=pr'],
    mistakes:['Typical error'], shortcut:'Short method', example:{q:'Question',steps:['First','Second'],a:'Answer'}});
  const lesson = {id:'lesson-fixture',section:'B',widget:'line',ky:lessonLocale('Контент'),ru:lessonLocale('Теория')};
  const editLesson = {action:'edit',id:lesson.id,revision:0,lesson,confirmation};
  const publicLessons = () => app.request('/api/topic-lessons');
  assert.equal((await account('admin/topic-lessons',student,editLesson)).status,403);
  assert.equal((await account('admin/topic-lessons',teacher)).status,403);
  assert.equal((await account('admin/topic-lessons',me,{...editLesson,lesson:{...lesson,widget:'<svg>'}})).status,400);
  assert.equal((await account('admin/topic-lessons',me,editLesson)).status,200);
  assert.equal((await publicLessons()).data.lessons.length,0);
  assert.equal((await account('admin/topic-lessons',me,{...editLesson,action:'publish',revision:1})).status,400);
  assert.equal((await account('admin/topic-lessons',me,{...editLesson,action:'approve',revision:1})).status,200);
  assert.equal((await account('admin/topic-lessons',me,{...editLesson,action:'publish',revision:2})).status,200);
  assert.deepEqual((await publicLessons()).data.lessons,[lesson]);
  assert.equal((await account('admin/topic-lessons',me,{...editLesson,revision:3})).status,200);
  assert.deepEqual((await publicLessons()).data.lessons,[lesson]);
  const attempt = {id:crypto.randomUUID(),profileId:student.data.profileId,language:'ky',topic:'percent',mode:'test',
    answers:[['ort192-percentage-groups-ky',2]]};
  const saveProgress = data=>account('topic-learning',student,data);
  assert.equal((await saveProgress({...attempt,profileId:me.data.profileId})).status,409);
  assert.equal((await saveProgress({...attempt,answers:[['ort192-percentage-groups-ky',2],['ort192-percentage-groups-ky',2]]})).status,409);
  assert.equal((await saveProgress(attempt)).data.topics.percent.correct,1);
  assert.equal((await saveProgress(attempt)).data.topics.percent.total,1);
  assert.equal((await saveProgress({...attempt,id:crypto.randomUUID(),answers:[['ort192-percentage-groups-ky',0]]})).data.topics.percent.status,'learning');
  const reader = await login(pupil);
  assert.equal((await account('topic-learning',reader)).data.topics.percent.mistakes.ky[0],'ort192-percentage-groups-ky');
  const archiveTopic = archived=>account('admin/topic-archive',me,{id:'percent',archived,confirmation});
  assert.equal((await archiveTopic(true)).status,200);
  assert.deepEqual((await publicLessons()).data.archived,['percent']);
  assert((await app.request('/api/question-bank17/practice?language=ky')).data.removed.includes('ort192-percentage-groups-ky'));
  assert.equal((await saveProgress({...attempt,id:crypto.randomUUID()})).status,409);
  assert.equal((await account('topic-learning',reader)).data.topics.percent.total,2);
  assert.equal((await archiveTopic(false)).status,200);
  assert(!(await app.request('/api/question-bank17/practice?language=ky')).data.removed.includes('ort192-percentage-groups-ky'));
  const newRoute = 'admin/main-questions/ky/new';
  assert.equal((await account(newRoute, student, {action:'edit',draft,revision:0,confirmation})).status,403);
  const added = await account(newRoute, me, {action:'edit',draft,revision:0,confirmation});
  assert.equal(added.status,200);
  const mainRoute = 'admin/main-questions/ky/'+added.data.id;
  const changes = () => app.request('/api/question-bank17/practice?language=ky');
  assert.equal((await changes()).data.published.filter(row=>row.id===added.data.id).length,0);
  assert.equal((await account(mainRoute, me, {action:'approve',revision:0,confirmation})).status,409);
  assert.equal((await account(mainRoute, me, {action:'approve',revision:1,confirmation})).status,400);
  const solution={given:'80 санынын 25 пайызы.',rule:'25% = 25/100 = 1/4.',reason:'Процент санынын жүздөн бир бөлүктөрүн билдирет.',
    steps:['25ти 100гө бөлүп үлүштү табабыз.','80ди 1/4кө көбөйтөбүз жана 20 алабыз.'],pitfall:'25ти 80ге бөлүп алуу мүмкүн.'};
  assert.equal((await account(mainRoute, me, {action:'edit',draft:{...draft,solution},revision:1,confirmation})).status,200);
  assert.equal((await account(mainRoute, me, {action:'approve',revision:2,confirmation})).status,200);
  assert.equal((await changes()).data.published.filter(row=>row.id===added.data.id).length,0);
  assert.equal((await account(mainRoute, me, {action:'publish',revision:3,confirmation})).status,200);
  assert.equal((await changes()).data.published.find(row=>row.id===added.data.id).question,draft.question);
  assert.equal((await account(mainRoute, me, {action:'archive',revision:4,confirmation})).status,200);
  assert.ok((await changes()).data.removed.includes(added.data.id));
  assert.equal((await account(mainRoute, me, {action:'restore',revision:5,confirmation})).status,200);
  assert.equal((await changes()).data.published.filter(row=>row.id===added.data.id).length,0);
  assert.equal((await account(mainRoute, me)).data.history.length,6);
  assert.ok((await account('admin/audit', me)).data.items.some(row=>row.action==='main-question.archive'));
  t.mock.method(firebase,'checkSigningKeys',async()=>true);
  assert.equal((await account('admin/service-health',me)).data.firebaseSigningKeys,true);
  assert.equal((await account('admin/users?role=teacher&state=enabled', me)).data.items.length, 1);

  assert.equal((await account('admin/users/' + me.data.profileId, me, { action: 'block', hours: 5, confirmation })).status, 403);
  assert.equal((await account('admin/users/' + id, me, { action: 'grant' })).status, 400);

  const apply = { name: 'Айжан Сынак', subject: 'Математика', institution: 'Сыноо мектеби', note: 'Окуу планы' };
  assert.equal((await account('teacher-application', student, apply)).data.application.status, 'pending');
  assert.equal((await account('teacher-application', student, apply)).status, 409);
  assert.equal((await account('teacher-application', teacher, apply)).status, 403);
  await account('teacher-application', other, apply);
  assert.equal((await account('admin/notifications', me)).data.count, 2);
  assert.equal((await account('admin/users/' + id, me, { action: 'approve', confirmation })).status, 200);
  assert.equal((await account('admin/users/' + otherId, me, { action: 'reject', confirmation })).status, 200);
  assert.equal((await account('teacher-application', other)).data.application.status, 'rejected');
  assert.equal((await account('me', student)).data.role, 'teacher');
  assert.equal((await login(pupil)).data.role, 'teacher');
  assert.equal((await account('classroom', student)).data.groups[0].members, undefined);
  const report = await account('admin/users/' + id, me);
  assert.equal(report.data.scores.items[0].score, 95);
  assert.equal(report.data.groups[0].id, 'existing-group');
  assert.doesNotMatch(JSON.stringify(report.data), /private-salt|private-hash|firebaseUid|TESTCODE/);
  assert.equal((await account('admin/users?q=Айжан', me)).data.items.length, 1);
  assert.equal((await account('admin/users?q=teacher%40example.invalid', me)).data.items.length, 1);

  const group = report.data.groups[0];
  assert.equal((await account('admin/groups', me, { action: 'rename', owner: group.owner, group: group.id, name: 'Жаңы ат', confirmation })).status, 200);
  assert.equal((await account('classroom', teacher)).data.groups[0].name, 'Жаңы ат');
  assert.equal((await account('admin/feedback/feedback', me, { confirmation })).status, 200);
  assert.equal((await account('admin/feedback', me)).data.items[0].reviewed, true);
  const mine = await account('feedback/mine', student);
  assert.equal(mine.status, 200);
  assert.equal(mine.data.items.some(item => item.id === 'feedback' && item.reviewed), true);
  assert.deepEqual((await account('feedback/mine', other)).data.items, []);
  assert.equal((await account('feedback/mine', null)).status, 401);
  const { profileId: reporterId } = (await account('me', student)).data;
  assert.equal((await account('feedback', other, { profileId: reporterId, kind:'issue', message:'other account' })).status,409);
  assert.equal((await account('language', other, { profileId: reporterId, language:'ru' })).status,409);
  assert.equal((await account('language', student, { profileId: reporterId, language:'ru' })).status,200);
  assert.equal((await account('me', student)).data.profile.language,'ru');

  const demotion = { note: 'Сыноо: окуучу кабинети керек.' };
  assert.equal((await account('student-application', other, demotion)).status, 403);
  assert.equal((await account('student-application', student, demotion)).status, 200);
  assert.equal((await account('student-application', student, demotion)).status, 409);
  assert.equal((await account('me', student)).data.role, 'teacher');
  assert.equal((await account('admin/applications', me)).data.items[0].application.requestedRole, 'student');
  assert.equal((await account('admin/users/' + id, student, { action: 'approve-student', confirmation })).status, 403);
  assert.equal((await account('admin/users/' + id, me, { action: 'reject-student', confirmation })).status, 200);
  assert.equal((await account('me', student)).data.role, 'teacher');
  assert.equal((await account('student-application', student)).data.application.status, 'rejected');
  assert.equal((await account('student-application', student, demotion)).status, 200);
  assert.equal((await account('admin/users/' + id, me, { action: 'approve-student', confirmation })).status, 200);
  assert.equal((await account('student-application', student)).data.application.status, 'approved');
  assert.equal((await account('admin/users/' + id, me)).data.scores.items[0].score, 95);
  assert.equal((await account('admin/users/' + id, me)).data.groups[0].id, 'existing-group');
  assert.equal((await account('admin/users/' + id, me, { action: 'grant', confirmation })).status, 200);
  assert.equal((await account('admin/users/' + id, me, { action: 'revoke', confirmation })).status, 200);
  assert.equal((await account('me', student)).data.role, 'student');
  assert.equal((await account('admin/users/' + otherId, me, { action: 'grant', confirmation })).status, 200);
  assert.equal((await account('admin/users/' + id, me, { action: 'block', hours: 24, confirmation })).status, 200);
  assert.equal((await account('classroom', student)).status, 401);
  assert.equal((await login(pupil)).status, 403);
  assert.equal((await account('admin/users/' + id, me, { action: 'unblock', confirmation })).status, 200);
  assert.equal((await account('classroom', student)).status, 401);
  assert.equal((await login(pupil)).data.role, 'student');

  const publish = async (kind, values) => (await account('admin/content', me, {
    kind, title: kind, description: 'Окутуу материалы', published: true, confirmation, ...values
  })).data.item;
  const subject = await publish('subject');
  const topic = await publish('topic', { parent: subject.id });
  const question = await publish('question', { parent: topic.id, options: ['a', 'b', 'c', 'd'], answer: 1 });
  const hidden = await publish('announcement', { published: false });
  const announcement = await publish('announcement');
  const video = await publish('video', { url: 'https://youtu.be/ABCDEFGHIJK?t=30' });
  assert.equal(video.url, 'https://www.youtube.com/watch?v=ABCDEFGHIJK');
  assert.equal((await app.request('/api/content16')).data.items.find(x => x.id === video.id).url, video.url);
  assert.equal((await account('admin/content', me, {
    kind: 'video', url: 'https://www.youtube.com.example.invalid/watch?v=ABCDEFGHIJK',
    title: 'Видео', description: 'Материал', published: true, confirmation
  })).status, 400);

  assert.equal((await app.request('/api/content16')).data.items.some(x => x.id === hidden.id), false);
  assert.equal((await app.request('/api/content16')).data.items.some(x => x.id === announcement.id), false);
  assert.equal((await account('admin/content', me)).data.items.find(x => x.id === announcement.id).published, true);
  assert.equal((await app.request('/api/content16')).data.items.some(x => x.id === question.id), false);
  assert.equal((await account('admin/content', me)).data.items.find(x => x.id === question.id).answer, 1);
  assert.equal((await account('admin/content', me, { ...topic, confirmation, published: false })).status, 200);
  assert.equal((await account('admin/content', me, { ...topic, confirmation })).status, 409);
  assert.equal((await app.request('/api/content16')).data.items.some(x => x.id === question.id), false);
  assert.equal((await account('admin', me)).data.stats.accounts, 4);

  await app.close();
  app = await open(root);
  assert.equal((await account('me', me)).data.role, 'admin');
  assert.equal((await account('me', other)).data.role, 'teacher');
  assert.equal((await login(pupil)).data.role, 'student');
  assert.equal((await account('admin/users/' + id, me)).data.scores.items[0].score, 95);
  const auditPages = await Promise.all(['admin/audit', 'admin/audit?offset=25'].map(route => account(route, me)));
  assert(auditPages.some(page => page.data.items.some(x => x.action === 'account.approve')));
  assert(auditPages.some(page => page.data.items.some(x => x.action === 'account.revoke')));
});
