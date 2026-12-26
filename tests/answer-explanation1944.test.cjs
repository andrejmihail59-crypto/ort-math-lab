'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const explanation = require('../answer-explanation1944');
const catalog = require('../ort1944-explanations');
const bank = require('../managed-question-bank17-server');
const questions = require('../question-selection19');
const fixture = require('./fixtures/assessment17.cjs');
const assessment = require('../assessment17-model.cjs');

test('reviewed explanations match exact bilingual questions and every distractor',()=>{
  const coverage={};
  for(const language of ['ky','ru']){
    const rows=bank.teacherRows(null,language);
    coverage[language]=Object.fromEntries([...new Set(rows.map(row=>row.sec))].map(section=>
      [section,rows.filter(row=>row.sec===section && Object.hasOwn(catalog,row.id) && explanation.lookup(row,catalog)).length]));
    for(const row of rows.filter(row=>Object.hasOwn(catalog,row.id))) {
      const solution=explanation.lookup(row,catalog);
      assert.ok(solution,row.id);
      assert.equal(explanation.lookup({...row,answer:(row.answer+1)%row.options.length},catalog),null);
      assert.equal(explanation.lookup({...row,question:row.question+' өзгөрдү'},catalog),null);
      if(['C','D','E'].includes(row.sec)) assert.equal(solution.options.length,row.options.length);
      if(row.sec==='D'){
        const lines=explanation.lines(row.passage);
        for (const range of explanation.evidenceRanges(row.passage,solution.evidence)){
          assert.ok(range.first>0);
          assert.ok(range.last<=lines.length);
        }
        if(row.readingRole==='paired')assert(solution.evidence.length>=2);
      }
    }
  }
  assert.equal(Object.values(coverage).flatMap(Object.values).reduce((sum,n)=>sum+n,0),Object.keys(catalog).length);
  for(const language of ['ky','ru'])for(const section of 'ABCDE')assert(coverage[language][section]>0);
});

test('stable reading landmarks identify exact quotes across whitespace and reject ambiguous excerpts',()=>{
  const passage='Биринчи сүйлөмдө көрүнүштүн шарттары сүрөттөлгөн.\n\nЭкинчи сүйлөмдө себеп жана жыйынтык берилет.\n\nДалил табылды. Далил табылды.';
  const [range]=explanation.evidenceRanges(passage,['сүйлөмдө    себеп жана жыйынтык','Далил табылды.']);
  assert.deepEqual(explanation.lines(passage).map(line=>line.number),[1,2,3,4,5]);
  assert.equal(range.first,3);
  assert.equal(range.last,3);
  assert.deepEqual(explanation.evidenceRanges(passage,['Далил табылды.','Жок үзүндү']),[null,null]);
});

test('targeted mistake practice skips clones and used passages, choosing an unseen task',()=>{
  const source={id:'source',sec:'B',topicId:'frac',question:'3+5 = ?',options:['8','9'],answer:0};
  const clone={...source,id:'clone',question:'4+5 = ?'};
  const seen={...source,id:'seen',question:'Сколько долей участка огорожено?'};
  const fresh={...source,id:'fresh',question:'Калган бөлүк үчкө бөлүндү. Канча үлүш калды?'};
  assert.deepEqual(explanation.similar(source,[clone,seen,fresh],questions,{exposures:{seen:2}}).map(row=>row.id),['fresh']);
  assert.deepEqual(explanation.similar({...source,passage:'Текст'},[{...seen,passage:'Текст'}],questions,{}),[]);
  assert.equal(explanation.status(source,null),'unanswered');
  assert.equal(explanation.status(source,1),'incorrect');
  assert.equal(explanation.status(source,0),'correct');
});

test('protected server solutions are hidden until completion and follow shuffled options',()=>{
  const bank=fixture();
  for(const q of bank.questions.filter(q=>q.section==='B')){
    for(const value of Object.values(q.languages)) value.solution={given:'A numerical exercise',rule:'An applicable rule',
      reason:'PRIVATE fixture explanation',pitfall:'An example of a possible mistake',
      steps:['Read the given values','Apply the rule to each term']};
  }
  for(const q of bank.questions.filter(q=>q.section==='C')){
    for(const value of Object.values(q.languages)) value.solution={reason:'PRIVATE analogy reason',
      pitfall:'The reverse relation',filled:'The completed sentence.',
      options:value.options.map(option=>'Reason for '+option)};
  }
  assessment.validateBank(bank);
  const attempt=assessment.createAttempt(bank,'full','ru',0);
  assert.equal(assessment.result(attempt),null);
  const open=assessment.advance(attempt,95*60000);
  const publicView=assessment.project(open,95*60000);
  assert(!JSON.stringify(publicView).includes('PRIVATE'));
  assert(!publicView.questions.some(row=>Object.hasOwn(row,'answer')||Object.hasOwn(row,'solution')));
  const complete=assessment.advance(open,215*60000);
  assert.equal(assessment.project(complete,215*60000),null);
  const review=assessment.result(complete).review;
  for(const row of review.filter(q=>q.section==='C')){
    assert.deepEqual(row.solution.options,row.options.map(option=>'Reason for '+option));
  }
  assert.equal(review.filter(row=>row.solution).length,60);
});
