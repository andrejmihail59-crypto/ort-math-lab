'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../dashboard14.js'), 'utf8');

async function render(me, resources = {}) {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      innerHTML: '', setAttribute() {},
      querySelector() {
        const root = this;
        return { set innerHTML(value) {
          root.innerHTML = root.innerHTML.replace(/(<div class="ag-welcome-stats">).*?(<\/div><\/div>\s*<div class="ag-welcome-visual)/s,
            (_, start, end) => start + value + end);
        } };
      }
    });
    return elements.get(id);
  };
  const context = {
    document: { getElementById: get },
    window: {
      ORT_PROFILE12: { id: me.profileId || '', activate() {}, key: x => x },
      AG_UI: { icon: name => '<svg>' + name + '</svg>' },
      AGARTUU16: { account: Promise.resolve(me), entry: key => ({ title: key, symbol: key, url: key === 'live' ? 'multiplayer.html' : key+'.html' }), t: (ky, ru) => me.profile?.language === 'ru' ? ru : ky }
    },
    localStorage: { getItem() { return null; } },
    fetch: async url => ({ ok: true, json: async () => resources[url.split('/').at(-1)] || {} })
  };
  vm.runInNewContext(source, context);
  await new Promise(resolve => setImmediate(resolve));
  return get('dashboard14').innerHTML;
}

test('guest uses counts from the public catalog and can choose either sign-in flow', async () => {
  const html = await render({}, { catalog: { mainQuestions: 341, mainTopics: 15, subjects: 8, subjectQuestions: 93 } });
  assert.match(html, /Ким катары киресиз\?/);
  assert.match(html, /Билимден башталган <em>келечек/);
  assert.match(html, /Мугалиммин/);
  assert.match(html, /login14.html\?role=teacher/);
  assert.match(html, /href="#practice">Аккаунтсуз машыгуу/);
  assert.match(html, /Окуучумун/);
  assert.match(html, /<strong>341<\/strong>/);
  assert.doesNotMatch(html, /business15.html|multiplayer.html/);
});

test('student dashboard renders six links and one progress panel from saved scores', async () => {
  const rows = [180, 200].map((score, i) => ({ id: String(i), score, maxScore: 245, mode: 'exam', day: String(i) }));
  const html = await render({ email: 'sample@example.invalid', profileId: 'a'.repeat(32), role: 'student', profile: { name: 'Окуучу', target: 210 } },
    { results: { results: rows }, 'subject-results': { results: [] } });
  assert.match(html, /<strong>190<\/strong>/);
  assert.match(html, /180\/245/);
  assert.match(html, /200\/245/);
  assert.equal((html.match(/class="ag-tile"/g) || []).length, 6);
  assert.doesNotMatch(html, /multiplayer.html/);
});

test('teacher dashboard uses saved classroom and live data', async () => {
  for (const role of ['teacher', 'admin']) {
    const html = await render({ email: 'sample@example.invalid', profileId: 'a'.repeat(32), role }, {
      classroom: { groups: [{ owned: true, name: 'Алгебра', members: [{ id: '1', average: 191, progress: [] }] }] },
      'live-history': { games: [] }
    });
    assert.match(html, /multiplayer.html/);
    assert.doesNotMatch(html, /test-builder.html/);
    assert.match(html, /<strong>191<\/strong>/);
    assert.match(html, /Алгебра/);
    assert.doesNotMatch(html, /business15.html/);
  }
});
