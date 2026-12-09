'use strict';

const crypto = require('node:crypto');
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

function classroomDetails(group, owner, viewer) {
  const assignments = (group.assignments16 || []).map(({ submissions, ...task }) => ({
    ...task,
    submissions: owner ? submissions.map(({ email, ...entry }) => ({
      ...entry, memberId: (group.members || []).find(member => member.email === email)?.alias || 'Мурдагы мүчө'
    })) : undefined,
    mySubmission: owner ? undefined : submissions.find(submission => submission.email === viewer)
  }));
  const attendance = (group.attendance16 || []).map(({ code, marks, ...session }) => ({
    ...session,
    code: owner && session.endsAt > Date.now() ? code : undefined,
    marked: marks.includes(viewer),
    attendees: owner ? marks.map(email => (group.members || []).find(member => member.email === email)?.alias || 'Мурдагы мүчө') : undefined
  }));
  const paperGrades = (group.paperGrades16 || []).filter(record => owner || record.email === viewer)
    .map(({ email, answers, ...record }) => ({ ...record, alias: owner ? group.members?.find(member => member.email === email)?.alias ?? 'Мурдагы мүчө' : undefined }));
  return { assignments, attendance, paperGrades };
}

function createActions({ users, role, groupsOf, put, bad }) {
  async function update(owner, group) {
    const user = users[owner];
    await put(owner, { ...user, groups13: user.groups13.map(row => row.id === group.id ? group : row) });
  }
  const actions = {
    'attendance-open': async ({ email, group, body, res }) => {
      const title = text(body.title, 80);
      if (!title || (group.attendance16 || []).length >= 250) return bad(res, 'Сабактын аталышын жана журналдагы орунду текшер.');
      const session = { id: crypto.randomUUID(), title, code: crypto.randomBytes(6).toString('hex').toUpperCase(), endsAt: Date.now() + 15 * 60000, marks: [] };
      await update(email, { ...group, attendance16: [...(group.attendance16 || []), session] });
      res.json({ ok: true });
    },
    'attendance-mark': async ({ email, owner, group, body, res }) => {
      const code = text(body.code, 20).toUpperCase();
      const session = (group.attendance16 || []).find(row => row.code === code && row.endsAt > Date.now());
      if (!session) return bad(res, 'Катышуу коду жараксыз же убактысы бүттү.');
      if (!session.marks.includes(email)) await update(owner, {
        ...group,
        attendance16: group.attendance16.map(row => row.id === session.id ? { ...row, marks: [...row.marks, email] } : row)
      });
      res.json({ ok: true });
    },
    'assignment-create': async ({ email, group, body, res }) => {
      const title = text(body.title, 100);
      const instructions = text(body.instructions, 2000);
      const due = text(body.due, 10);
      if (!title || !instructions || (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) || (group.assignments16 || []).length >= 250) return bad(res, 'Тапшырманын талааларын жана журналдагы орунду текшер.');
      const task = { id: crypto.randomUUID(), title, instructions, due, submissions: [] };
      await update(email, { ...group, assignments16: [...(group.assignments16 || []), task] });
      res.json({ ok: true });
    },
    'assignment-submit': async ({ email, owner, group, body, res }) => {
      const task = (group.assignments16 || []).find(row => row.id === body.task);
      const answer = text(body.answer, 2000);
      if (!task || !answer) return bad(res, 'Тапшырма табылган жок же жооп бош.');
      const old = task.submissions.find(entry => entry.email === email);
      if (old?.reviewedAt) return bad(res, 'Мугалим текшерген жоопту өзгөртүү мүмкүн эмес.', 409);
      const entry = { id: old?.id || crypto.randomUUID(), email, answer, submittedAt: new Date().toISOString() };
      await update(owner, { ...group, assignments16: group.assignments16.map(row => row.id === task.id
        ? { ...row, submissions: [...row.submissions.filter(entry => entry.email !== email), entry] } : row) });
      res.json({ ok: true });
    },
    'assignment-review': async ({ email, group, body, res }) => {
      const task = (group.assignments16 || []).find(row => row.id === body.task);
      const entry = task?.submissions.find(row => row.id === body.submission);
      const score = body.score;
      if (!entry || !Number.isInteger(score) || score < 0 || score > 100) return bad(res, 'Жоопту жана 0–100 баллды текшер.');
      const reviewed = { ...entry, score, feedback: text(body.feedback, 1000), reviewedAt: new Date().toISOString() };
      await update(email, { ...group, assignments16: group.assignments16.map(row => row.id === task.id
        ? { ...row, submissions: row.submissions.map(submission => submission.id === entry.id ? reviewed : submission) } : row) });
      res.json({ ok: true });
    }
  };
  const studentActions = new Set(['attendance-mark', 'assignment-submit']);
  return async function handle(email, body, res) {
    if (!Object.hasOwn(actions, body.action)) return false;
    const found = groupsOf(email).find(row => row.g.id === body.id);
    const owner = found?.owner;
    if (!owner || !['teacher', 'admin'].includes(role(owner, users[owner]))
      || (studentActions.has(body.action) ? owner === email : owner !== email)) {
      bad(res, 'Бул группага уруксат жок.', 403);
      return true;
    }
    await actions[body.action]({ email, owner, group: found.g, body, res });
    return true;
  };
}

module.exports = { classroomDetails, createActions };
