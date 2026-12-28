'use strict';

const crypto = require('node:crypto');

const aliasPattern = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,29}$/u;
const minute = 60 * 1000;
const statusOf = (cup, now) => now < cup.opensAt ? 'scheduled' : now < cup.closesAt ? 'open' : 'closed';

function score(cup, attempt) {
  const correct = attempt.answers.filter((answer, i) => answer === cup.questions[i].answer).length;
  const answered = attempt.answers.filter(answer => answer !== null).length;
  return { correct, answered, total: cup.questions.length, percent: Math.round(correct * 100 / cup.questions.length) };
}

function metadata(cup, owner, attempt, now) {
  return {
    id: cup.id, name: cup.name, opensAt: cup.opensAt, closesAt: cup.closesAt, duration: cup.duration,
    count: cup.questions.length, status: statusOf(cup, now), listed: cup.listed, owner,
    joined: Boolean(attempt), completed: Boolean(attempt && (attempt.submittedAt || attempt.endsAt <= now))
  };
}

function results(cup, users, visible) {
  const entries = [];
  for (const user of Object.values(users)) {
    const attempt = user.cupAttempts16?.[cup.id];
    if (attempt && visible(attempt)) entries.push({ alias: attempt.alias, ...score(cup, attempt) });
  }
  entries.sort((a, b) => b.correct - a.correct || a.alias.localeCompare(b.alias, 'ky'));
  let rank = 0, previous = -1;
  return entries.map((entry, index) => {
    if (entry.correct !== previous) { rank = index + 1; previous = entry.correct; }
    return { rank, ...entry };
  });
}

function install(app, { auth, route, write, readAll, role, bad }) {
  const teacher = (email, user) => ['teacher', 'admin'].includes(role(email, user));
  function find(users, id) {
    for (const [owner, user] of Object.entries(users)) {
      const cup = (user.cups16 || []).find(row => row.id === id);
      if (cup) return { cup, owner };
    }
    return null;
  }

  app.get('/api/account/cup', auth, route(async (req, res) => {
    const { email, user } = req.account;
    const now = Date.now();
    const rows = Object.entries(await readAll()).flatMap(([owner, account]) =>
      (account.cups16 || []).filter(cup => cup.listed || owner === email || user.cupAttempts16?.[cup.id])
        .map(cup => metadata(cup, owner === email, user.cupAttempts16?.[cup.id], now)));
    const owned = rows.filter(cup => cup.owner);
    const available = rows.filter(cup => !cup.owner && cup.status !== 'closed');
    const joined = rows.filter(cup => !cup.owner && cup.joined && cup.status === 'closed');
    available.sort((a, b) => a.opensAt - b.opensAt);
    joined.sort((a, b) => b.closesAt - a.closesAt);
    res.json({ cups: [...owned, ...available.slice(0, 100), ...joined] });
  }));

  app.post('/api/account/cup', auth, route(async (req, res) => {
    if (!(await app.locals.ortSmartFlags()).cup) return bad(res, 'AGARTUU CUP архивде.', 503);
    const { email } = req.account;
    const { testId, opensAt, closesAt, duration, listed } = req.body || {};
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
    const now = Date.now();
    if (!name || !Number.isSafeInteger(opensAt) || !Number.isSafeInteger(closesAt) ||
      !Number.isInteger(duration) || duration < 1 || duration > 120 || opensAt < now - 15 * minute ||
      closesAt <= now || closesAt > now + 90 * 24 * 60 * minute || closesAt - opensAt < duration * minute) {
      return bad(res, 'Аталышты, жарыштын мөөнөтүн жана 1–120 мүнөттүк убакытты текшер.');
    }
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      if (!teacher(email, user)) return bad(res, 'Жарыш түзүүгө мугалим укугу керек.', 403);
      const test = (user.tests16 || []).find(row => row.id === testId);
      if (!test) return bad(res, 'Сакталган тестти танда.', 404);
      if ((user.cups16 || []).length >= 80) return bad(res, 'Жарыштардын саны чегине жетти.', 413);
      const cup = { id: crypto.randomUUID(), name, opensAt, closesAt, duration, listed: listed === true,
        questions: test.questions };
      await put(email, { ...user, cups16: [...(user.cups16 || []), cup] });
      res.json({ cup: metadata(cup, true, null, now) });
    });
  }));

  app.get('/api/account/cup/:id', auth, route(async (req, res) => {
    const users = await readAll();
    const found = find(users, req.params.id);
    if (!found) return bad(res, 'Жарыш табылган жок.', 404);
    const { email, user } = req.account;
    const { cup, owner } = found;
    const now = Date.now();
    const attempt = user.cupAttempts16?.[cup.id];
    const info = metadata(cup, email === owner, attempt, now);
    const response = { cup: info, serverNow: now };
    if (attempt) {
      response.attempt = { endsAt: attempt.endsAt, answered: attempt.answers.filter(answer => answer !== null).length, submitted: info.completed };
      if (!info.completed) {
        response.attempt.answers = attempt.answers;
        response.attempt.questions = cup.questions.map(({ question, options, image }) => ({ question, options, image }));
      }
    }
    if (info.status === 'closed') {
      const canSeeAll = owner === email && teacher(email, user);
      response.leaderboard = results(cup, users, entry => canSeeAll || entry.ranking);
      if (attempt) response.result = {
        ...score(cup, attempt), review: cup.questions.map((row, i) => ({
          question: row.question, options: row.options, selected: attempt.answers[i], correct: row.answer, explanation: row.explanation
        }))
      };
    }
    res.json(response);
  }));

  app.post('/api/account/cup/:id/start', auth, route(async (req, res) => {
    const { email } = req.account;
    await write(res, null, async ({ users, put }, res) => {
      const user = users[email], found = find(users, req.params.id);
      if (!found) return bad(res, 'Жарыш табылган жок.', 404);
      if (found.owner === email) return bad(res, 'Уюштуруучу өз жарышына катыша албайт.', 403);
      const { cup } = found;
      const attempts = user.cupAttempts16 || {};
      if (attempts[cup.id]) return res.json({ ok: true });
      const now = Date.now();
      if (statusOf(cup, now) !== 'open') return bad(res, 'Бул жарыш азыр ачык эмес.', 409);
      const alias = typeof req.body?.alias === 'string' ? req.body.alias.trim().normalize('NFC') : '';
      if (!aliasPattern.test(alias)) return bad(res, '2–30 белгиден турган псевдоним жаз.');
      if (Object.keys(attempts).length >= 300) return bad(res, 'Катышуу тарыхынын чеги толду.', 413);
      const attempt = { alias, ranking: req.body.ranking === true,
        endsAt: Math.min(cup.closesAt, now + cup.duration * minute), answers: cup.questions.map(() => null),
        optionCounts:cup.questions.map(question=>question.options.length) };
      await put(email, { ...user, cupAttempts16: { ...attempts, [cup.id]: attempt } });
      res.json({ ok: true });
    });
  }));

  app.post('/api/account/cup/:id/answer', auth, route(async (req, res) => {
    const { email } = req.account;
    const { index, choice, profileId } = req.body || {};
    if (profileId !== undefined && profileId !== req.account.profileId) return bad(res, 'Аккаунт өзгөргөн.', 409);
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email], id = req.params.id;
      const attempt = user.cupAttempts16?.[id];
      if (!attempt || attempt.submittedAt || Date.now() >= attempt.endsAt) return bad(res, 'Бул аракет аяктады же ачыла элек.', 409);
      if (!Number.isInteger(index) || index < 0 || index >= attempt.answers.length ||
        (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= (attempt.optionCounts?.[index] ?? 4)))) return bad(res, 'Жооп жараксыз.');
      if (attempt.answers[index] !== choice) {
        const answers = attempt.answers.slice();
        answers[index] = choice;
        await put(email, { ...user, cupAttempts16: { ...user.cupAttempts16, [id]: { ...attempt, answers } } });
      }
      res.json({ ok: true });
    });
  }));

  app.post('/api/account/cup/:id/finish', auth, route(async (req, res) => {
    const { email } = req.account;
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email], id = req.params.id;
      const attempt = user.cupAttempts16?.[id];
      if (!attempt) return bad(res, 'Аракет табылган жок.', 404);
      if (!attempt.submittedAt) {
        const submittedAt = Math.min(Date.now(), attempt.endsAt);
        await put(email, { ...user, cupAttempts16: { ...user.cupAttempts16, [id]: { ...attempt, submittedAt } } });
      }
      res.json({ ok: true });
    });
  }));
}

module.exports = { install, score };
