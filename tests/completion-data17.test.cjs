'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { categories } = require('../topic-catalog17');
const { topics, all, russian } = require('../bank-server');
const archive = require('../legacy-archive17');

function load(files) {
  const context = vm.createContext({ window:{} });
  for (const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname,'../',file),'utf8'),context);
  return context.window;
}

test('all legacy topic IDs remain reachable and have bilingual catalog labels', () => {
  const ids = Object.entries(categories).flatMap(([section, groups])=>groups.flatMap(group=>{
    assert(group.ids.length > 0);
    assert.equal(group.label.length, 2);
    assert(group.ids.every(id=>topics.find(topic=>topic.id===id)?.sec===section));
    return group.ids;
  }));
  assert.equal(ids.length,topics.length);
  assert.equal(new Set(ids).size,topics.length);
  const { AGARTUU_TOPIC_TITLES_RU:titles } = load(['topic-titles-ru17.js']);
  assert(topics.every(row=>typeof titles[row.id] === 'string' && titles[row.id].length > 3));
  const { AGARTUU_TOPIC_WORKED:worked } = load(['topic-worked17.js']);
  const idsWithWorked = Object.keys(worked);
  assert.equal(idsWithWorked.length, 8);
  assert.ok(idsWithWorked.includes('read_fact14') && idsWithWorked.includes('read_order14'));
  for (const id of idsWithWorked) {
    for (const level of ['easy', 'medium', 'hard']) {
      const [prompt, steps, solution] = worked[id][level];
      assert.ok(prompt.length && steps.length && solution.length);
    }
  }
  const archived = new Set(archive.ky);
  const archivedRussian = new Set(archive.ru);
  const managed = require('../managed-question-bank17-server');
  assert.deepEqual(managed.teacherRows(null,'ky').map(row=>row.id),[...all.filter(row=>!archived.has(String(row.id))),...managed.changes(null,'ky').published].map(row=>row.id));
  assert.deepEqual(managed.teacherRows(null,'ru').map(row=>row.id),[...russian.filter(row=>!archivedRussian.has(String(row.id))),...managed.changes(null,'ru').published].map(row=>row.id));
});

test('University records preserve existing IDs and distinguish verified facts from the 2025 register', () => {
  const { AGARTUU_UNIVERSITIES:rows, AGARTUU_UNIVERSITY_REGISTRY_2025:register } = load([
    'university-data17.js','university-registry17.js','university-verified17.js'
  ]);
  assert.equal(rows.length,29);
  assert.equal(new Set(rows.map(row=>row.id)).size,29);
  for (const id of ['knu','kstu','oshsu','ksma','krsu','manas','auca','uca']) assert(rows.some(row=>row.id===id && row.site));
  assert.equal(register.reduce((sum,row)=>sum+row.programs.length,0),218);
  for (const row of rows) {
    for (const subject of [row,...row.programs||[]]) {
      for (const item of Object.values(subject.admissions||{})) {
        assert.match(item.source,/^https:\/\//);
        assert.match(item.reviewedAt,/^\d{4}-\d{2}-\d{2}$/);
        assert(Number.isInteger(item.year));
      }
    }
    for (const program of row.registryPrograms||[]) {
      assert.match(program.code,/^\d{6}$/);
      assert.equal(program.year,2025);
      assert.match(program.source,/edu\.gov\.kg/);
    }
  }
  assert.equal(rows.find(row=>row.id==='oshsu').programs[0].admissions.tuition.value,58500);
  assert.equal(rows.find(row=>row.id==='uca').admissions.tuition.unit,'USD');
  assert.equal(rows.find(row=>row.id==='uca').admissions.requirements.year,2027);
});
