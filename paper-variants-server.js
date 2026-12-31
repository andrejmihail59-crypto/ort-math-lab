'use strict';

const crypto = require('node:crypto');

function shuffle(values) {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function paperVariant(test, code, number) {
  const questions = shuffle(test.questions).map(question => {
    const order = shuffle(question.options.map((_, index) => index));
    return { ...question, options: order.map(index => question.options[index]), answer: order.indexOf(question.answer) };
  });
  return { code, number, title: test.name, questions };
}

function gradePaper(key, answers) {
  if (!Array.isArray(answers) || answers.length !== key.length ||
    answers.some(answer => answer !== null && (!Number.isInteger(answer) || answer < 0 || answer >= 4))) return null;
  const correct = answers.filter((choice, i) => choice === key[i]).length;
  const unanswered = answers.filter(choice => choice === null).length;
  return { correct, unanswered, wrong: key.length - correct - unanswered, total: key.length, percent: Math.round(correct * 100 / key.length) };
}

function install(app, { auth, route, write, role, bad, profileId }) {
  const staff = (email, user) => ['teacher', 'admin'].includes(role(email, user));
  const variantOf = (user, code) => (user.paperVariants16 || []).find(entry => entry.code === code);
  app.post('/api/account/paper-variants', auth, route(async (req, res) => {
    if (!(await app.locals.ortSmartFlags()).paperScan) return bad(res, 'Кагаз Scan архивде.', 503);
    const { email } = req.account;
    const { id, updated, count } = req.body || {};
    if (!Number.isInteger(count) || count < 1 || count > 10) return bad(res, '1–10 вариант танда.');
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      if (!staff(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
      const test = (user.tests16 || []).find(row => row.id === id && row.updated === updated);
      if (!test) return bad(res, 'Сакталган тест өзгөргөн. Кайра ач.', 409);
      if (test.questions.length>30) return bad(res,'Жооп барагы 30 суроого чейин.');
      const existing = user.paperVariants16 || [];
      if (existing.length + count > 2000) return bad(res, 'Кагаз варианттарынын чегине жетти.', 413);
      const used = new Set(existing.map(row => row.code));
      const variants = [];
      for (let i = 1; i <= count; i++) {
        let code;
        do { code = crypto.randomBytes(6).toString('hex').toUpperCase(); } while (used.has(code));
        used.add(code);
        variants.push(paperVariant(test, code, i));
      }
      await put(email, { ...user, paperVariants16: [...existing, ...variants.map(({ code, number, title, questions }) =>
        ({ code, number, title, testId: test.id, date: new Date().toISOString(), key: questions.map(row => row.answer) }))] });
      res.json({ variants });
    });
  }));

  app.get('/api/account/paper-variants/:code', auth, (req, res) => {
    const { email, user } = req.account;
    if (!staff(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
    const variant = variantOf(user, req.params.code.toUpperCase());
    if (!variant) return bad(res, 'Бул жооп барагы ушул аккаунтта табылган жок.', 404);
    res.json({ variant: { ...variant, count: variant.key.length } });
  });

  app.post('/api/account/paper-grades', auth, route(async (req, res) => {
    if (!(await app.locals.ortSmartFlags()).paperScan) return bad(res, 'Кагаз Scan архивде.', 503);
    const { email } = req.account;
    const { code, groupId, memberId, answers } = req.body || {};
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      if (!staff(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
      const group = (user.groups13 || []).find(row => row.id === groupId);
      const member = group?.members.find(row => profileId(row.email) === memberId);
      if (!member) return bad(res, 'Ушул группадагы окуучуну танда.', 404);
      const variant = variantOf(user, code);
      if (!variant) return bad(res, 'Жооп барагы табылган жок.', 404);
      const grade = gradePaper(variant.key, answers);
      if (!grade) return bad(res, 'Жооптордун санын же варианттарын текшер.');
      const records = group.paperGrades16 || [];
      const prior = records.find(row => row.code === code && row.email === member.email);
      if (prior && prior.answers.every((answer, i) => answer === answers[i])) {
        return res.json({ grade, id: prior.id, unchanged: true });
      }
      if (!prior && records.length >= 3000) return bad(res, 'Журналдагы кагаз жыйынтыктарынын чеги толду.', 413);
      const record = { id: prior?.id || crypto.randomUUID(), code, email: member.email, title: variant.title,
        variant: variant.number, date: new Date().toISOString(), answers, ...grade };
      const groups13 = user.groups13.map(row => row.id === group.id ? {
        ...row, paperGrades16: [...records.filter(item => item !== prior), record]
      } : row);
      await put(email, { ...user, groups13 });
      res.json({ grade, id: record.id });
    });
  }));
}

module.exports = { install, gradePaper };
