'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function setup(stored) {
  const eventLog = [];
  const strings = [
    { dataset:{ ky:'Күндүн тапшырмасы',ru:'Задание дня' }, textContent:'' },
    { textContent:'Күндүн тапшырмасы · user supplied' }
  ];
  const attributes = new Map([['data-aria-label-ky','Жабуу'], ['data-aria-label-ru','Закрыть']]);
  const field = { getAttribute: key=>attributes.get(key), setAttribute:(key,value)=>attributes.set(key,value) };
  const doc = {
    documentElement:{},
    addEventListener() {},
    querySelectorAll(selector) {
      if (selector==='[data-ky][data-ru]') return [strings[0]];
      if (selector==='[data-aria-label-ky][data-aria-label-ru]') return [field];
      return [];
    }
  };
  const storage = new Map();
  if (stored !== undefined) storage.set('agartuu_language_v16',stored);
  const window = { dispatchEvent: event=>eventLog.push(event.detail) };
  class Event { constructor(type, {detail}) { this.type=type; this.detail=detail; } }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../i18n181.js'),'utf8'),{
    document:doc, window, CustomEvent:Event, localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  });
  return { locale:window.AGARTUU_I18N, storage, strings, attributes, doc, eventLog };
}

test('the shared UI locale defaults to ky, renders both languages, localizes errors and leaves user text untouched', () => {
  const {locale,storage,strings,attributes,doc,eventLog} = setup('unsupported');
  assert.equal(doc.documentElement.lang,'ky');
  locale.staticCopy();
  assert.equal(strings[0].textContent,'Күндүн тапшырмасы');
  assert.equal(locale.date('2026-12-11T18:00:00Z',{time:true}),'12-декабрь 2026-жыл, 00:00');
  locale.activate('ru');
  assert.equal(doc.documentElement.lang,'ru');
  assert.equal(storage.get('agartuu_language_v16'),'ru');
  assert.equal(strings[0].textContent,'Задание дня');
  assert.equal(attributes.get('aria-label'),'Закрыть');
  assert.equal(strings[1].textContent,'Күндүн тапшырмасы · user supplied');
  assert.equal(locale.error('Аккаунтка кайра кир.'),'Войдите в аккаунт снова.');
  assert.match(locale.date('2026-12-11T18:00:00Z'),/12 декабря 2026/);
  locale.activate('ru');
  assert.deepEqual(eventLog,['ru']);
  assert.equal(setup(storage.get('agartuu_language_v16')).locale.language,'ru');
});
