'use strict';

let bankIds;
function catalogue() {
  if (!bankIds) {
    const bank = require('./bank-server');
    bankIds = new Map([...bank.all, ...bank.russian].map(row => [String(row.id), row.options.length]));
  }
  return bankIds;
}

function install(app, { auth, route, write, bad }) {
  const endpoint = '/api/account/mistakes';
  app.get(endpoint, auth, (req, res) => res.json({ items: req.account.user.mistakes17 || {} }));
  app.post(endpoint, auth, route(async (req, res) => {
    const { email, profileId } = req.account;
    const items = req.body?.items;
    if (req.body?.profileId !== profileId) return bad(res, 'Аккаунт өзгөргөн.', 409);
    if (!Array.isArray(items) || !items.length || items.length > 100) return bad(res, 'Каталардын тизмеси жараксыз.');
    const ids = catalogue();
    const now = Date.now();
    const changes = items.map(item => {
      const id = typeof item?.id === 'string' ? item.id : '';
      if (!ids.has(id) || !['review', 'mastered'].includes(item.status) || !Number.isSafeInteger(item.at) || item.at < 0 || item.at > now + 300_000 ||
          (item.chosen !== null && (!Number.isInteger(item.chosen) || item.chosen < 0 || item.chosen >= ids.get(id)))) return null;
      return { id, status: item.status, chosen: item.chosen, at: Math.min(item.at, now) };
    });
    if (changes.some(item => !item)) return bad(res, 'Тизмеде белгисиз суроо же жараксыз жооп бар.');
    await write(res, email, async ({ users, put }, response) => {
      const account = users[email];
      const items = { ...account.mistakes17 };
      let changed = false;
      for (const { id, ...item } of changes) {
        const prior = items[id];
        if (prior && prior.at >= item.at) continue;
        items[id] = item;
        changed = true;
      }
      if (changed) await put(email, { ...account, mistakes17: items });
      response.json({ items });
    });
  }));
}

module.exports = { install };
