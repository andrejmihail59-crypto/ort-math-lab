'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = ['dashboard18.js', 'dashboard14.js'].map(file =>
  fs.readFileSync(require('node:path').join(__dirname, '..', file), 'utf8')).join('\n');

async function render(me, resources = {}, hash = '') {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      innerHTML: '', setAttribute() {},
      querySelector(selector) {
        if (selector !== '.ag-welcome-stats') return null;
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
    location: { hash },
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

test('student dashboard uses server scores and does not repeat teacher navigation', async () => {
  const recent = [180, 200].map((score, i) => ({ score, day: '2026-02-0' + (i + 1) }));
  const me={ email: 'sample@example.invalid', profileId: 'a'.repeat(32), role: 'student', profile: { name: 'Окуучу' } };
  const resources={ dashboard18: { today:'2026-02-02', average:190, best:200, count:2, xp:30, streak:2, activeDays:2, level:1, target:210,
      last:{ score:200, maximum:245 }, recent, sections:[], weekly:[], achievements:[], strengths:[], weaknesses:[], mistakes:[], groups:[] } };
  const compact=await render(me,resources);
  assert.match(compact,/200 \/ 245/);
  assert.match(compact,/Максатка чейин · 10/);
  assert.match(compact,/index\.html#results/);
  assert.doesNotMatch(compact,/data-ag-count/);
  const html=await render(me,resources,'#results');
  assert.match(html, /data-ag-count="190"/);
  assert.match(html, /180\/245/);
  assert.match(html, /200\/245/);
  assert.equal((html.match(/class="ag18-metric"/g) || []).length, 4);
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
