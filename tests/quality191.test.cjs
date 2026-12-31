'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const quality = require('../question-selection19');
const managed = require('../managed-question-bank17-server');
const archive = require('../legacy-archive17');
const originals = require('../ort191-math');

test('bilingual math shares seven canonical IDs and all keys can be derived independently', () => {
  const compare = (a,b) => a > b ? 0 : a < b ? 1 : 2;
  const permutations = elements => !elements.length ? [[]] :
    elements.flatMap(element => permutations(elements.filter(x => x !== element)).map(order => [element,...order]));
  const allowed = permutations(['A','B','V','G']).filter(p => p.indexOf('A') < p.indexOf('V') &&
    p.indexOf('G') < p.indexOf('B') && [1,2].includes(p.indexOf('V')));
  const keys = [
    compare((2+1)*(2+1), [...Array(48)].map((_,i)=>i+1).filter(i=>i%2 && 48%i===0).length),
    compare(11*9,100), compare(2*4**2,2*1**2+30),
    new Set([compare(12,14),compare(16,14)]).size===2 ? 3 : -1,
    compare(7*11,5*15), 13-(18-13+1), allowed.every(order=>order.at(-1)==='B') ? 3 : -1
  ];
  const divisors = [...Array(36)].map((_,i)=>i+1).filter(i=>36%i===0);
  assert.equal(divisors.length,9);
  assert(allowed.length > 1);
  for (const rows of Object.values(originals)) {
    const actual = rows.map((row,i)=> i===5 ? Number(row.options[row.answer]) : row.answer);
    assert.deepEqual(actual,keys);
    assert(rows.every(row=>row.seconds && row.templateFamilyId && row.solutionPatternId && row.reviewStatus==='published'));
  }
  assert.deepEqual(originals.ky.map(quality.canonical), originals.ru.map(quality.canonical));
  assert.equal(new Set([...originals.ky,...originals.ru].map(quality.canonical)).size,7);
});

test('repeated complete runtime pools never select archived rows or duplicate solution families', () => {
  const rows = managed.teacherRows(null,'ky');
  const bank = require('../bank_core')({ ORT_BANK_V7:rows, ORT_TOPICS:require('../bank-server').topics });
  const excluded = new Set(archive.ky);
  const seen = [];
  for (let i=0; i<10; i++) {
    const sample = bank.pick({variant:'ort',count:5,seen:seen.flat()});
    assert.equal(sample.length,25);
    assert(sample.every((row,j)=>!excluded.has(String(row.id)) && !quality.conflicts(row,sample.slice(0,j))));
    const math = sample.filter(row=>['A','B'].includes(row.sec));
    assert(math.filter(quality.isGeometry).length <= 3);
    assert(new Set(math.map(row=>row.topicId)).size >= 5);
    seen.push(sample.map(quality.canonical));
  }
  const ample = rows.filter(row=>row.sec==='E');
  const sample = quality.select(ample,5,{seen:ample.slice(0,10).map(quality.canonical)});
  assert(sample.every(row=>!ample.slice(0,10).includes(row)));
  assert(archive.ky.includes('710280') && archive.ky.includes('14900001'));
  assert(managed.isArchivedPrompt('«Асан бүгүн мектепке барды». Ээни тап.'));
});

test('reading passages stay grouped and full practice requires complete ten-item sets', () => {
  const rows = managed.teacherRows(null,'ky').filter(row=>row.sec==='D' && !/^ort(?:19(?:3|4(?:r|2)?)|214|25|26)-/.test(String(row.id)));
  const short = quality.reading(rows,10);
  const passages = short.map(row=>row.passageId);
  assert.equal(passages.length,10);
  assert.equal(passages[0],passages[5]);
  assert.notEqual(passages[0],passages[6]);
  assert.equal(quality.reading(rows,30,{full:true}).length,0);
});

test('offline upgrade ignores stale approved rows while retaining prior removal IDs', async () => {
  const previous = JSON.stringify({ removed:['gone'], published:[{id:'old-approved'}] });
  const bank = { all:[{id:'good'},{id:'removed191'},{id:'gone'}] };
  const window = {
    AGARTUU_QUESTION_SELECTION:quality,
    AGARTUU_LEGACY_ARCHIVE:(_language,id)=>id==='removed191',
    ORT_buildBank:({ORT_BANK_V7})=>({all:ORT_BANK_V7})
  };
  const stored = new Map([['agartuu19_published_practice_ky', previous]]);
  vm.runInNewContext(fs.readFileSync(require.resolve('../managed-practice17'),'utf8'),{
    window, AbortSignal, localStorage:{getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)},
    fetch:async()=>({ok:true,json:async()=>({revision:'19.0',removed:[],published:[{id:'removed191'}]})})
  });
  await window.AGARTUU_PRACTICE.ready('ky');
  assert.equal(window.AGARTUU_PRACTICE.apply(bank.all,'ky').map(row=>row.id).join(), 'good');
});

test('new verbal drafts use one complete reading passage per language and a separate grammar bank', () => {
  const verbal = require('../ort191-verbal-server').lanes;
  const { inspect } = require('../question-audit-server');
  const canonical = new Set(Object.values(verbal).flat().map(quality.canonical));
  assert.equal(canonical.size,16);
  for (const [language,rows] of Object.entries(verbal)) {
    assert.deepEqual(inspect(rows,language).findings,[]);
    assert(rows.every(row=>row.license==='AGARTUU original' && row.reviewStatus==='draft'));
    const reading = rows.filter(row=>row.sec==='D');
    assert.equal(new Set(reading.map(row=>row.passage)).size,1);
    assert.deepEqual(reading.map(row=>row.answer),[2,1,3,0,2,1,3,0,2,1]);
    assert.deepEqual(rows.filter(row=>row.sec==='E').map(row=>row.answer),language==='ky'?[2,1]:[3,0]);
    assert.equal(managed.filtered(null,{language,status:'draft',section:'D'}).filter(row=>row.id.startsWith('ort191-')).length,10);
    const revision = question => [{ workflow:'19.1', status:'published', question }];
    const entries = Object.fromEntries(reading.map(row=>[managed.key(language,row.id), revision(row)]));
    const first = managed.key(language,reading[0].id);
    assert.equal(managed.changes(entries,language).published.filter(row=>row.sec==='D').length,10);
    delete entries[first];
    assert.deepEqual(managed.changes(entries,language).published.filter(row=>row.sec==='D'),[]);
  }
});
