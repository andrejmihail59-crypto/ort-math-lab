'use strict';

const { validateBank, official, languages } = require('./assessment17-model.cjs');
const { signature, conflicts } = require('./question-selection19');
const { submitted } = require('./answer-explanation1944');

const code = /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/;
const usesFixture = bank => bank?.purpose === 'fixture' || /^fixture(?:$|[-_])/i.test(bank?.version || '');
const localize = (row, language) => ({ ...row, ...row.languages[language], section:row.section, kind:row.kind });

const publicShape = row => JSON.stringify([row.sec || row.section, signature({...row,figure:null,diagram:null})]);
const matchesPrivate = (banks, language, row) => {
  const shape = publicShape(row);
  return banks.some(bank=>bank?.questions.some(question=>publicShape(localize(question,language))===shape));
};

function rejectPublic(bank, history) {
  const legacy = require('./bank-server');
  const managed = require('./managed-question-bank17-server');
  for (const language of languages) {
    const rows = language === 'ky' ? legacy.all : legacy.russian;
    const changes = managed.changes(history, language);
    const publicQuestions = new Set([...rows,...changes.published].map(publicShape));
    if (bank.questions.some(row => publicQuestions.has(publicShape(localize(row,language)))))
      throw Error('ASSESSMENT_PUBLIC');
  }
}

function importCandidate(bank, history) {
  if (!bank || bank.purpose !== 'assessment-review' || bank.specificationYear !== official.year ||
      typeof bank.version !== 'string' || !code.test(bank.version) || usesFixture(bank) || !Array.isArray(bank.forms) ||
      bank.forms.length < 2 || bank.forms.length > 20 || !Array.isArray(bank.questions) ||
      bank.questions.length < 300) throw Error('ASSESSMENT_FORMAT');
  const questionKeys = new Set(['id','section','topic','kind','difficulty','assessment','scope','origin','source','license','diagram','readingRole','answer','languages','skillFamilyId','preserveOptionOrder']);
  const textKeys = new Set(['prompt','explanation','columns','options','passage','solution']);
  if (bank.questions.some(row => !row || Object.keys(row).some(key=>!questionKeys.has(key)) ||
      Object.keys(row.languages || {}).some(key=>!languages.includes(key)) ||
      languages.some(language=>Object.keys(row.languages?.[language] || {}).some(key=>!textKeys.has(key)))))
    throw Error('ASSESSMENT_FORMAT');
  validateBank(bank);
  if (bank.questions.some(row => typeof row.id !== 'string' || !code.test(row.id) || row.assessment !== false || row.scope !== 'main' ||
      !(row.origin === 'original' || (row.origin === 'licensed' && /^https:\/\//.test(row.source || '') &&
        ['CC0-1.0','CC-BY-4.0','CC-BY-SA-4.0'].includes(row.license))) ||
      !languages.every(language => submitted(localize(row,language), row.languages[language].solution))))
    throw Error('ASSESSMENT_REVIEW');
  validateForms(bank);
  rejectPublic(bank,history);
  return bank;
}

function validateForms(bank) {
  const questions = new Map(bank.questions.map(row => [row.id,row]));
  const allUsed = new Set();
  const forms = new Set();
  const fingerprints = new Set();
  const benchmarks = new Map();
  const invalid = () => { throw Error('ASSESSMENT_FORMS'); };
  for (const form of bank.forms) {
    if (!form || typeof form.id !== 'string' || !code.test(form.id) || forms.has(form.id) ||
        !Array.isArray(form.questionIds) || form.questionIds.length !== 150) invalid();
    forms.add(form.id);
    const rows = form.questionIds.map(id => {
      if (!questions.has(id) || allUsed.has(id)) invalid();
      allUsed.add(id);
      return questions.get(id);
    });
    const skills=rows.map(row=>row.skillFamilyId).filter(Boolean);
    if (new Set(skills).size!==skills.length) invalid();
    for (const [section,[count]] of Object.entries(official.sections)) {
      const part = rows.filter(row => row.section === section);
      const spread = ['easy','medium','hard'].map(level => part.filter(row => row.difficulty === level).length);
      if (part.length !== count || spread[0] > 6 || spread[2] === 0) invalid();
      const baseline = benchmarks.get(section) || spread;
      if (spread.some((amount,i) => Math.abs(amount - baseline[i]) > 3)) invalid();
      benchmarks.set(section,baseline);
      if (section === 'C' && part.filter(row => row.kind === 'analogy').length !== 20) invalid();
      for (const language of languages) {
        const selected = [];
        const passages = new Map();
        for (const row of part.map(row => localize(row,language))) {
          const fingerprint = JSON.stringify([row.section,language,signature(row)]);
          if (fingerprints.has(fingerprint) || conflicts(row,selected)) invalid();
          fingerprints.add(fingerprint);
          selected.push(row);
          if (section === 'D') {
            const text = row.passage.normalize('NFC').trim().replace(/\s+/g,' ');
            passages.set(text,(passages.get(text) || 0)+1);
          }
        }
        if (section === 'D' && (passages.size !== 3 || [...passages.values()].some(n => n !== 10))) invalid();
      }
      if (section === 'D') {
        const pairs = new Map();
        for (const row of part) {
          const key = JSON.stringify(languages.map(language => row.languages[language].passage));
          pairs.set(key,(pairs.get(key) || 0)+1);
        }
        if (pairs.size !== 3 || [...pairs.values()].some(n => n !== 10)) invalid();
      }
    }
  }
  if (allUsed.size !== questions.size) invalid();
}

module.exports = { importCandidate, validateForms, rejectPublic, usesFixture, matchesPrivate };
