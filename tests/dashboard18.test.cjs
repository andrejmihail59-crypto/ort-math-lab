'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { dateInBishkek, overview, rankGroup } = require('../dashboard18-server');

test('dashboard separates 245-point history from practice, calculates streak and only uses actual evidence', () => {
  const now = '2026-12-11';
  assert.equal(dateInBishkek(Date.parse('2026-12-10T17:59:59Z')), '2026-12-10');
  assert.equal(dateInBishkek(Date.parse('2026-12-10T18:00:00Z')), now);
  const history = [
    { id:'legacy', day:'2026-12-09', mode:'short-exam', score:190, maxScore:245, breakdown:[] },
    { id:'practice', day:now, completedAt:'2026-12-11T09:30:00Z', mode:'practice', score:8, maxScore:10,
      breakdown:[{ id:'A', correct:8, total:10 }] }
  ];
  const user = { profile16:{ target:220 }, mistakes17:{ q1:{status:'review'}, q2:{status:'learned'} },
    assessment17:{
      history:[{ id:'official', date:'2026-12-09T19:00:00Z', mode:'full', score:210, maximum:245, total:150,
        correct:125, breakdown:[{ section:'A', correct:20, total:25 }] }],
      last:{ review:[{ section:'B', topic:'Алгебра', choice:0, answer:0 }, { section:'B', topic:'Алгебра', choice:1, answer:1 },
        { section:'B', topic:'Алгебра', choice:2, answer:2 }, { section:'C', topic:'Кошумча мисал', choice:0, answer:0 }] }
    }
  };
  const questions = new Map([['q1',{ topicId:'percent', sec:'A' }],['q2',{ topicId:'percent', sec:'A' }]]);
  const result = overview(user, history, now, questions);
  assert.deepEqual([result.best,result.average,result.count,result.target,result.last.maximum], [210,200,3,220,10]);
  assert.equal(result.activeDays, 3);
  assert.equal(result.streak, 3);
  assert.equal(result.xp, 270);
  assert.equal(result.level, 3);
  assert.deepEqual(result.sections[0], { section:'A', correct:28, total:35 });
  assert.deepEqual(result.mistakes, [{ id:'percent', section:'A', count:1 }]);
  assert.deepEqual(result.strengths.map(row=>row.name), ['Алгебра']);
  assert(result.achievements.some(item => item.id === 'three-days'));
  const empty = overview({}, [], now, questions);
  assert.equal(empty.best, null);
  assert.equal(empty.average, null);
  assert.equal(empty.last, null);
  assert.deepEqual(empty.strengths, []);
});

test('weekly group ranking uses consent, group membership, Bishkek dates, and server XP only', () => {
  const today = '2026-12-11';
  const create = (alias, enabled = true) => ({ ranking13:{ alias, enabled },
    dailyChallenge18:{ '2026-12-11':{ result:{ correct:5 } }, '2026-12-01':{ result:{ correct:5 } } },
    results:[{ score:245 }], profile16:{ name:'private' } });
  const groups = [{ group:{ name:'Math', members:[{ email:'student-a' }, { email:'student-b' }, { email:'student-c' },
    { email:'joined-later', joinedAt:'2026-12-12T00:00:00Z' }, { email:'hidden' }] } }];
  const accounts = {
    'student-a':create('Alpha'), 'student-b':create('Beta'), 'student-c':create('email@invalid'),
    'joined-later':create('Later'), hidden:create('Private', false), 'outside-group':create('Outside')
  };
  const result = rankGroup('student-b', today, groups, accounts);
  assert.deepEqual(result[0].leaders, [{ alias:'Alpha', xp:35, mine:false, place:1 }, { alias:'Beta', xp:35, mine:true, place:1 }]);
  assert.deepEqual(result[0].own, result[0].leaders[1]);
});
