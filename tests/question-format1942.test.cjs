'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const format = require('../question-format1942');
const quality = require('../question-selection19');
const managed = require('../managed-question-bank17-server');
const {project, result} = require('../assessment17-model.cjs');
const {inspect} = require('../question-audit-server');
const KaTeX = require('katex');

const find = (id, language='ky') => managed.view(null,language,id).question;
const words = text => text.split(/\s+/u).filter(token=>/\p{L}/u.test(token)).length;

test('comparison display keeps conditions and the insufficient-data answer', () => {
  for (const language of ['ky','ru']) {
    const row = find('ort192-inequality-reversal-'+language,language);
    assert.equal(format.prompt(row,language),'x < −2.');
    assert.deepEqual([...row.columns],['1/x','−1/2']);
    const unknown = find('ort191-unknown-weights-'+language,language);
    assert.equal(unknown.answer,3);
    assert(!format.prompt(unknown,language).includes('(Б)'));
    const parity = find('ort192-parity-cancellation-'+language,language);
    assert.match(format.prompt(parity,language),/2/);
    assert.equal(format.prompt(find('ort192-root-versus-step-'+language,language),language),'');
    assert.equal(format.prompt(find('ort191-decimal-order-'+language,language),language),'');
  }
  const geometry = find('700006');
  assert.match(format.prompt(geometry),/масштабсыз/);
  assert.match(geometry.figure,/<svg/);
});

test('clean equations preserve what is asked and render without KaTeX errors', () => {
  const values = {
    'ort193-cancel-with-domain-ky':'3', 'ort194-opposite-signs-root-ky':'−6', 'ort194-radical-offshoot-ru':'4',
    8160001:'45', 8160003:'−2x', 8160004:'−2', 8160005:'10'
  };
  for (const [id,answer] of Object.entries(values)) {
    const language = id.endsWith('-ru')?'ru':'ky';
    const original = find(id,language);
    assert.equal(original.options[original.answer],answer,id);
    const display = format.prompt(original,language);
    assert.notEqual(display,original.question);
    assert(display.includes('\n'));
    for (const match of display.matchAll(/\\\((.*?)\\\)/gu)) {
      assert.match(KaTeX.renderToString(match[1],{throwOnError:true,output:'mathml'}),/<math/);
    }
  }
  assert.match(format.prompt(find('ort194-opposite-signs-root-ky')),/көбөйтүндүсү/);
  assert.match(format.prompt(find('ort193-cancel-with-domain-ky')),/frac/);
  for (const source of ['7/15', '5/11', '−2 < x < 4', '|2x−1|=5', '2³⁰']) {
    assert.match(KaTeX.renderToString(format.notation(source).slice(2,-2),{throwOnError:true}),/katex/);
  }
});

test('analogy removes answer cues and keeps the assessed relation in completed review', () => {
  const question = {key:'item',canonicalId:'example', kind:'analogy', topic:'analogy_tool',
    prompt:'Уста : балка. Курал жана функция байланышын танда.',options:['бир','эки','үч','төрт'],answer:1,explanation:'Кесип жана курал.'};
  const attempt = {id:'attempt',part:0,mode:'mathematics',language:'ky',started:0,completed:100,
    deadline:100,parts:[{section:'C',questions:[question]}],answers:{item:1},flags:{}};
  const visible = project({...attempt,completed:undefined},0).questions[0];
  assert.equal(visible.prompt,'Уста : балка');
  for(const key of ['answer','explanation','topic','kind','canonicalId']) assert(!Object.hasOwn(visible,key));
  assert.equal(result(attempt).review[0].explanation,question.explanation);
  assert.equal(format.prompt(find('1211234')),'Кубаныч : сүйүнүч');
  assert.equal(format.prompt({sec:'C',kind:'completion',question:'Дополните предложение. Если ____, то ____.'},'ru'),'Если ____, то ____.');
  assert.match(format.prompt(find('ort194-manner-where-adverb-ru','ru'),'ru'),/«осторожно»/);
  const grammar = 'Выберите предложение со словом «_берёза_»: «Сосна», «ель».';
  assert.equal(format.prompt({sec:'E',question:grammar},'ru'),grammar);
});

test('full Kyrgyz exams use two standalone passages and one linked pair, with exposure-aware rotation', () => {
  const rows = managed.teacherRows(null,'ky');
  const newRows = rows.filter(row=>String(row.id).startsWith('ort1942-'));
  assert.equal(newRows.length,70);
  assert.deepEqual(inspect(newRows,'ky').findings,[]);
  const counts = Object.create(null);
  const groups = new Map();
  for (const row of newRows.filter(row=>row.sec==='D')) {
    groups.set(row.passageId,row);
    assert.equal(row.options.length,4);
    assert.ok(row.explanation);
  }
  assert.equal(groups.size,5);
  for (const row of groups.values()) {
    assert(words(row.passage)>=400 && words(row.passage)<=850);
    if (row.readingRole==='paired') {
      const slices = row.passage.split(/\n\nII үзүндү\./u);
      assert.equal(slices.length,2);
      assert(slices.every(pass=>words(pass)>=400));
    }
    const lines = format.readingLines(row.passage).flat();
    assert.deepEqual(lines.filter(line=>line.label).slice(0,3).map(line=>line.label),[5,10,15]);
    assert.equal(lines.map(line=>line.text).join(' '),row.passage.replace(/\s+/gu,' ').trim());
  }
  const rotations = new Set();
  const pairs = new Set();
  const activePassages = role => new Set(rows.filter(row =>
    row.sec==='D' && row.readingRole===role && !row.practiceOnly && row.passageId?.startsWith('ort26-')
  ).map(row=>row.passageId));
  const singles=activePassages('standalone'), doubles=activePassages('paired');
  // Preserve coverage of the four earlier standalone texts and two linked pairs.
  const attempts=Math.max(10,Math.ceil((4+singles.size)/2),2+doubles.size);
  for(let run=0; run<attempts; run++) {
    const {available,selected} = quality.mock(rows,30,{full:true,language:'ky',exposures:counts});
    assert.deepEqual(available,[30,30,30,30,30]);
    const reading = selected.filter(row=>row.sec==='D');
    assert.deepEqual([0,10,20].map(i=>reading[i].readingRole),['standalone','standalone','paired']);
    for(const index of [0,10,20]) assert.equal(new Set(reading.slice(index,index+10).map(row=>row.passageId)).size,1);
    pairs.add(reading[20].passageId);
    assert.notEqual(reading[0].passageId,reading[10].passageId);
    rotations.add(reading[0].passageId).add(reading[10].passageId);
    if(run===1)assert.equal(rotations.size,4);
    for(const row of selected) counts[quality.canonical(row)] = (counts[quality.canonical(row)] || 0) + 1;
  }
  assert.equal(rotations.size,4+singles.size);
  for(const id of singles) assert(rotations.has(id),id);
  assert(rotations.has('ort26-album') && rotations.has('ort26-pulse'));
  assert(rotations.has('ort26-signal'));
  assert(rotations.has('ort26-wick'));
  assert(rotations.has('ort26-silence'));
  assert(rotations.has('ort26-echo'));
  assert(rotations.has('ort26-bridge'));
  assert(rotations.has('ort26-shore'));
  assert(rotations.has('ort26-shade'));
  assert(rotations.has('ort26-sound'));
  assert.equal(pairs.size,2+doubles.size);
  for(const id of doubles) assert(pairs.has(id),id);
  assert(pairs.has('ort26-dual'));
  assert(pairs.has('ort26-rings'));
  assert(pairs.has('ort26-queue'));
  assert(pairs.has('ort26-ditch'));
  assert(pairs.has('ort26-bell'));
  assert(rotations.has('ort26-map') && rotations.has('ort26-leaf') && rotations.has('ort26-halo'));
  const completions = newRows.filter(row=>row.kind==='completion');
  assert.deepEqual(completions.map(row=>row.question.match(/_{2,}/gu).length),[1,2,3,4]);
  assert.deepEqual(completions.map(row=>row.options.every(option=>option.split(' / ').length===row.question.match(/_{2,}/gu).length)),[true,true,true,true]);
});

test('archived items retain original answers and never appear in new practice', () => {
  const counts = managed.teacherRows(null,'ky');
  for(const id of ['700095','700096','700098','700104','700108']) {
    const record = managed.view(null,'ky',id);
    assert.equal(record.status,'archived');
    assert.equal(record.source.id,Number(id));
    assert.ok(record.source.options[record.source.answer]);
    assert(!counts.some(row=>String(row.id)===id));
  }
});
