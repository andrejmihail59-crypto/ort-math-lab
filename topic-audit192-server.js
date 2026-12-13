'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bank = require('./bank-server');
const managed = require('./managed-question-bank17-server');
const quality = require('./question-selection19');
const evidence = require('./ceatm192');
const curriculum = require('./curriculum193');

const translations = { window:{} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'topic-titles-ru17.js'),'utf8'),translations);
const russian = translations.window.AGARTUU_TOPIC_TITLES_RU;

const tiers = ['easy','medium','hard','advanced','unknown'];
function levelOf(row) {
  if (row.level === 'Өтө кыйын' || row.difficulty === 'advanced') return 'advanced';
  const tier = managed.levelOf(row);
  return tiers.includes(tier) ? tier : 'unknown';
}

function coverage(history, language) {
  const current = managed.teacherRows(history,language);
  const canonical = new Set(), designs = new Set(), exact = new Set();
  const totals = Object.fromEntries([...('ABCDE')].map(section=>[section,0]));
  const domains = { A:{}, B:{} };
  const topicRows = new Map(bank.topics.filter(topic=>curriculum.canonical(topic.id)===topic.id).map(topic=>[topic.id,{
    id:topic.id, section:topic.sec, title:language==='ru'?(russian[topic.id] || topic.title):topic.title,
    unique:0, levels:Object.fromEntries(tiers.map(tier=>[tier,0]))
  }]));
  for (const row of current) {
    const id = quality.canonical(row), family = quality.family(row), signature = quality.signature(row);
    if (canonical.has(id) || (family && designs.has(family)) || exact.has(signature)) continue;
    canonical.add(id);
    if (family) designs.add(family);
    exact.add(signature);
    const actual = curriculum.canonical(row.topicId);
    const topicId = topicRows.has(actual) || /^lesson-/.test(actual) ? actual : 'unassigned-'+row.sec;
    if (!topicRows.has(topicId)) topicRows.set(topicId,{
      id:topicId,section:row.sec,title:actual===topicId ? actual : language==='ru'?'Тема не размечена':'Тема белгиленген эмес',
      unique:0,levels:Object.fromEntries(tiers.map(tier=>[tier,0]))
    });
    const entry = topicRows.get(topicId);
    entry.unique++;
    entry.levels[levelOf(row)]++;
    totals[row.sec]++;
    if (domains[row.sec]) {
      const domain = quality.domainOf(row);
      domains[row.sec][domain] = (domains[row.sec][domain] || 0) + 1;
    }
  }
  const topics = [...topicRows.values()].sort((a,b)=>a.section.localeCompare(b.section) || a.unique-b.unique || a.id.localeCompare(b.id));
  return { language, total:canonical.size, excluded:current.length-canonical.size, totals, topics, domains,
    evidence:evidence.byLanguage[language], verbalEvidence:evidence.verbal[language] };
}

module.exports = { coverage, levelOf };
