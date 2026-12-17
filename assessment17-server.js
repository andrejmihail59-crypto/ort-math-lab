'use strict';

const { official, openBank, availableModes, createAttempt, advance, project, result } = require('./assessment17-model.cjs');
const tariff = require('./subscription-runtime-server');
const { issue } = require('./achievement21-server');
const { rejectPublic, usesFixture } = require('./assessment-publication-server');
const { canonical } = require('./curriculum193');
const statusRoute = '/api/assessment17/status';
const accountRoute = '/api/account/assessment17';

function install(app, { auth, route, write, bad, archive }) {
  let bank;
  let bankState = process.env.AGARTUU_ASSESSMENT_BANK_FILE ? 'configured' : 'missing';
  try {
    bank = openBank(process.env.AGARTUU_ASSESSMENT_BANK_FILE);
    if (process.env.AGARTUU_ASSESSMENT_BANK_FILE) {
      if ((process.env.RENDER || process.env.DATABASE_URL) && usesFixture(bank))
        throw Error('Test bank is local only');
      rejectPublic({...bank,questions:bank.questions.filter(row=>row.assessment===true)});
    }
  } catch {
    bankState = 'invalid';
    bank = openBank();
    console.error('AGARTUU assessment bank is unavailable.');
  }
  async function currentBank() {
    const publication = await app.locals.ortPublishedAssessment?.();
    const history = await app.locals.ortManagedQuestionHistory?.();
    const archived = history?._archivedTopics || [];
    const source = publication || bank;
    const eligible = archived.length
      ? source.questions.filter(row=>!archived.includes(canonical(row.topic))) : source.questions;
    if (!source.forms) return { ...source, questions: eligible };
    const ids = new Set(eligible.map(row=>row.id));
    const forms = source.forms.filter(form=>form.questionIds.every(id=>ids.has(id)));
    const used = new Set(forms.flatMap(form=>form.questionIds));
    return { ...source, forms, questions:eligible.filter(row=>used.has(row.id)) };
  }
  app.get(statusRoute, route(async (_req, res) => {
    const eligible = await currentBank();
    const modes = availableModes(eligible);
    const configured = eligible.forms ? 'configured' : bankState;
    const readiness = configured === 'configured' ? (modes.full ? 'available' : 'insufficient') : configured;
    res.set('Cache-Control', 'no-store').json({ ...official, ready:configured !== 'invalid', readiness, modes,
      variants: eligible.forms?.length ?? (modes.full ? null : 0) });
  }));
  app.locals.ortAssessmentInProgress = async req => {
    if (!req.get('Cookie')) return false;
    const account = await app.locals.ortGetAccount(req);
    const attempt = account?.user.assessment17?.active;
    return Boolean(attempt && !advance(attempt, Date.now()).completed);
  };

  const state = user => user.assessment17 || {};
  const response = (record, now) => ({
    attempt: record.active ? project(record.active, now) : null,
    last: record.active ? null : record.last || null,
    history: (record.history || []).slice(-20)
  });
  const settled = async (record, next, email, client, user) => {
    if (!next.completed) return { ...record, active: next };
    const last = result(next);
    const certificate = issue(last,user.profile16?.name);
    if (certificate) last.certificate21 = certificate;
    const { review: _review, ...summary } = last;
    summary.questionIds = next.parts.flatMap(part => part.questions.map(row => row.canonicalId).filter(Boolean));
    await archive.save(email, record.last, client);
    await archive.save(email, last, client);
    const reviews = client || !record.last?.review ? record.reviews : { ...record.reviews, [record.last.id]: record.last };
    return { ...record, active: null, last, history: [...(record.history || []), summary], ...(reviews && { reviews }) };
  };
  app.get(accountRoute + '/history', auth, (req, res) => {
    const history = state(req.account.user).history || [];
    const offset = Math.min(history.length, Math.max(0, Number.parseInt(req.query.offset, 10) || 0));
    const rows = history.slice(Math.max(0, history.length - offset - 20), history.length - offset).reverse();
    res.json({ items: rows, total: history.length, offset });
  });
  app.get(accountRoute + '/history/:id', auth, route(async (req, res) => {
    const { email, user } = req.account;
    const record = state(user);
    if (record.active && !advance(record.active, Date.now()).completed) return bad(res, 'Алгач активдүү сынакты аяктаңыз.', 409);
    const summary = (record.history || []).find(row => row.id === req.params.id);
    if (!summary) return bad(res, 'Жыйынтык табылган жок.', 404);
    res.json({ result: await archive.find(email, record, summary.id) || { ...summary, review: null } });
  }));
  app.get(accountRoute, auth, route(async (req, res) => {
    const now = Date.now();
    const previous = state(req.account.user);
    if (!previous.active || now < previous.active.deadline) return res.json(response(previous, now));
    const { email } = req.account;
    await write(res, email, async ({ users, put, client }, reply) => {
      const user = users[email], current = state(user);
      if (!current.active || now < current.active.deadline) return reply.json(response(current, now));
      const next = await settled(current, advance(current.active, now), email, client, user);
      await put(email, { ...user, assessment17: next });
      reply.json(response(next, now));
    });
  }));
  app.post(accountRoute, auth, route(async (req, res) => {
    const { action, mode, language, id, key, choice, flagged, part } = req.body || {};
    if (!['start', 'choose', 'flag', 'advance'].includes(action)) return bad(res, 'Аракет жараксыз.');
    const { email } = req.account;
    const eligible = action==='start' ? await currentBank() : null;
    const config = action==='start' ? await app.locals.ortTariffs?.snapshot() : null;
    await write(res, email, async ({ users, put, client }, reply) => {
      const now = Date.now();
      const user = users[email], current = state(user);
      let active = current.active;
      if (action === 'start') {
        if (active) {
          const updated = advance(active, now);
          if (updated === active) return reply.json(response(current,now));
          const next = await settled(current, updated, email, client, user);
          if (next.active !== active) await put(email, { ...user, assessment17: next });
          return reply.json(response(next, now));
        }
        const past=(current.history || []).flatMap(row=>row.questionIds || []);
        const exposures=new Map(Object.entries(current.exposureCounts || {}));
        if (!current.exposureCounts) for (const key of past) exposures.set(key,(exposures.get(key) || 0)+1);
        active = createAttempt(eligible,mode,language,now,past.slice(-150),Object.fromEntries(exposures));
        if (!active) return bad(reply, 'Текшерилген купуя суроолор банкы жеткиликсиз.', 409);
        const plan=app.locals.ortTariffs?.plan(config,email,user);
        if (mode==='full' && plan?.role==='student' && !plan.features.includes('fullMock')) return tariff.denied(reply,'fullMock');
        for (const row of active.parts.flatMap(part=>part.questions))
          exposures.set(row.canonicalId,(exposures.get(row.canonicalId) || 0)+1);
        await put(email,{...user,assessment17:{...current,active,exposureCounts:Object.fromEntries(exposures)}});
        return reply.json(response({...current,active},now));
      } else {
        if (!active || id !== active.id) {
          if (current.last?.id === id) return reply.json(response(current, now));
          return bad(reply, 'Активдүү тест табылган жок.', 409);
        }
        const caughtUp = advance(active, now);
        if (caughtUp !== active) {
          const next = await settled(current, caughtUp, email, client, user);
          await put(email, { ...user, assessment17: next });
          return reply.json(response(next, now));
        }
        if (part !== active.part) return reply.json(response(current, now));
        if (action === 'advance') active = advance(active, now, true);
        else {
          const question = active.parts[active.part].questions.find(item => item.key === key);
          if (!question) return bad(reply, 'Суроо жараксыз.', 400);
          if (action === 'choose') {
            if (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length))
              return bad(reply, 'Жооп жараксыз.');
            active = { ...active, answers: { ...active.answers, [key]: choice } };
          } else {
            if (typeof flagged !== 'boolean') return bad(reply, 'Белги жараксыз.');
            active = { ...active, flags: { ...active.flags, [key]: flagged } };
          }
        }
      }
      const next = await settled(current, active, email, client, user);
      await put(email, { ...user, assessment17: next });
      reply.json(response(next, now));
    });
  }));
}

module.exports = { install };
