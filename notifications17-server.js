'use strict';
const { createHash } = require('node:crypto');
const {isSandbox} = require('./subscription-runtime-server');

function install(app, { auth, route, write, readAll, groupsOf, role, bad, pendingApplication }) {
  const endpoint = '/api/account/notifications';
  app.get(endpoint, auth, route(async (req, res) => {
    const { email, user } = req.account;
    const admin = role(email, user) === 'admin';
    const users = await readAll();
    const seen = new Set(user.notificationsSeen17 || []);
    const items = [];
    function push(type, key, date, url, title = '') {
      const when = Date.parse(date);
      if (!Number.isFinite(when)) return;
      const stamp = new Date(when).toISOString();
      const id = createHash('sha256').update([type, key, stamp].join(':')).digest('hex').slice(0, 32);
      items.push({ id, type, date: stamp, url, title, read: seen.has(id) });
    }
    const actual = role(email,user);
    const expiresAt = user.welcome22?.[actual]?.expiresAt;
    const reminderAt = Date.parse(expiresAt)-864e5;
    const activeTrial = user.subscriptions22?.grants?.[actual]?.expiresAt===expiresAt;
    if (isSandbox() && activeTrial && reminderAt <= Date.now() && Date.parse(expiresAt)>Date.now())
      push('trialEnding',actual,new Date(reminderAt).toISOString(),'plans.html',actual==='teacher'?'TEACHER PRO':'STUDENT PREMIUM');
    for (const [property, anchor] of [['teacherApplication16', 'teacherApplication'], ['studentApplication17', 'studentApplication17']]) {
      const application = user[property];
      if (!application) continue;
      const type = { approved: 'roleApproved', rejected: 'roleRejected', pending: 'rolePending' }[application.status];
      if (type) push(type, property, application.decidedAt || application.submittedAt, type === 'roleApproved' ? 'index.html' : 'account.html#' + anchor);
    }
    if (admin) {
      for (const [applicant, profile] of Object.entries(users)) {
        const pending = pendingApplication(applicant, profile);
        if (pending) push('newApplication', applicant, pending.submittedAt, 'admin16.html#applications', pending.name);
      }
    }
    for (const { owner, g } of groupsOf(users, email)) {
      if (owner === email) continue;
      const member = g.members?.find(item => item.email === email);
      if (!member) continue;
      push('groupJoined', g.id, member.joinedAt, 'classroom13.html', g.name);
      for (const task of g.assignments16 || []) push('assignment', task.id, task.createdAt, 'classroom13.html', task.title);
    }
    const store = await app.locals.ortCertificateStore();
    for (const award of await store.forWinner(email, 0, 30))
      push('certificate', award.id, award.awarded_at, 'account.html#myCertificates', award.contest);
    items.sort((a, b) => b.date.localeCompare(a.date));
    res.json({ items: items.slice(0, 30) });
  }));
  app.post(endpoint, auth, route(async (req, res) => {
    const { email } = req.account;
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > 30 || ids.some(id => typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)))
      return bad(res, 'Билдирүүлөрдүн тизмеси жараксыз.');
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      const seen = [...new Set([...(user.notificationsSeen17 || []), ...ids])].slice(-180);
      if (seen.some((id, index) => user.notificationsSeen17?.[index] !== id))
        await put(email, { ...user, notificationsSeen17: seen });
      response.json({ ok: true });
    });
  }));
}
module.exports = { install };
