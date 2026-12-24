'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const core = require('../answer-explanation1944');
const bank = require('../managed-question-bank17-server');
const old = require('../ort1944-explanations');
const comparisons = require('../ort1945-comparisons');
const archive = require('../legacy-archive17');
const retained = catalog => Object.keys(catalog).filter(id=>!archive.ky.includes(id) && !archive.ru.includes(id));

const relation = ([a,b]) => a > b ? 0 : a < b ? 1 : 2;
const compare = examples => {
  const results = new Set(examples.map(relation));
  return results.size === 1 ? [...results][0] : 3;
};

test('the completed comparison stage preserves keys and has independent mathematical checks',()=>{
  const combinations = digits => digits.flatMap(a=>digits.map(b=>10*a+b)).filter(n=>n>=10 && n%2===0).length;
  const f = x => x*x-3*x;
  const power = 10n;
  const mean = values => values.reduce((sum,n)=>sum+n)/values.length;
  const values = {
    700006: [[Math.hypot(3,4),5]],
    700011: [[6*8/2,25]],
    700016: [[Math.abs(-4),7]],
    700031: [[2*3,5]],
    710004: [[5*5,25]],
    'ort191-divisor-count': [[Array.from({length:36},(_,i)=>i+1).filter(n=>36%n===0).length,
      Array.from({length:48},(_,i)=>i+1).filter(n=>n%2 && 48%n===0).length]],
    'ort191-equal-rate': [[110-11,100]],
    'ort191-opposite-inputs': [[f(4)+f(-4),f(1)+f(-1)+30]],
    'ort192-unbalanced-mean': [[mean([2,3,4,11]),mean([3,4])]],
    'ort192-root-versus-step': [[(5/2)**2,7]],
    'ort192-absolute-threshold': [1,2,3].map(x=>[Math.abs(x),Math.abs(x-4)]),
    'ort192-factor-gap': [-4,0,7].map(t=>[(t+2)*(t-3)+4,(t+1)*(t-2)]),
    'ort192-reverse-rate': [[5*4,7*3]],
    'ort192-iterated-rule': [[(3-2*(3-2)),3-2*2]],
    'ort192-transversal-pair': [[180*3/(3+2),100]],
    'ort192-even-endings': [[combinations([1,2,3]),combinations([0,1,2,3])]],
    'ort193-opposite-neighbours': [-1.9,-1,-0.1].map(x=>[Math.abs(x-2),Math.abs(x+2)]),
    'ort193-shifted-unknown': [2,3,3.5].map(a=>[a,6-a]),
    'ort193-square-and-sum': [1,3,4].map(x=>[x*(8-x),15]),
    'ort194-shape-of-square-gap': [[3,1],[5,2],[12,7]].map(([x,y])=>[(x-y)**2,x*x-y*y]),
    'ort194-relative-midpoints': [[(4+4+6)/2-4/2,(4+6)/2]],
    'ort194-double-offsets': [[120-24,100]],
    'ort194-overlap-unknown': [2,6].map(n=>{
      assert(20-(12+9-n)>=0 && 12-n>=0 && 9-n>=0);
      return [n,4];
    }),
    'ort194-both-sides-multiply': [[1,2],[3,4],[5,20]].map(([a,b])=>[a/(a+b),.5]),
    'ort194-one-value-above-mean': [[mean([2,4,6,6]),mean([2,4,6])]],
    'ort194-two-chords-one-circle': [[2*Math.sin(Math.PI/6),2*Math.sin(Math.PI/4)]],
    'ort194r-odd-square-remainder': [-9,-1,1,3,9].map(n=>[n*n%4,1]),
    'ort194r-prime-remainders': [5,7].map(p=>[p%6,3]),
    'ort194r-regroup-power-bases': [[2n**(3n*power),3n**(2n*power)]],
    'ort194r-order-of-operations': [[-1,3],[2,4]].map(([x,y])=>[2*x+y,2*y+x]),
    'ort194r-clock-hands-offset': [[180-(3.5*30),60]],
    'ort194r-printed-to-unprinted': [[60*3,4*40]],
    'ort194r-meeting-in-interval': [[2*((4-1)/(2-1)),(4-1)/(2-1)+4]],
    'ort194r-interval-midpoint-distance': [[-1,3],[-2,3]].map(([u,v])=>[Math.abs(v),Math.abs(u)]),
    'ort194r-signed-factor-product': [0,1.75].map(x=>[(x-2)*(x+2),-1]),
    'ort194r-point-and-opposite-segment': [[Math.hypot(-2,-3),Math.hypot(2,-3)]],
    'ort194r-mean-deviation-shift': [[6-mean([2,4,6]),9-mean([5,7,9])]],
    'ort194r-semicircle-boundary': [[Math.PI+2,Math.PI]],
    'ort194r-length-with-shared-rate': [[12*60,18*40]],
    'ort194r-cone-volume-boundary': [[6*6/3,6*3]],
    'ort194r-point-below-axis-sign': [[3/-2,-2]]
  };
  const checked = new Set();
  for (const [language,total] of [['ky',50],['ru',45]]) {
    const rows=bank.teacherRows(null,language).filter(row=>!/^ort(?:21[34567][bcdef]?|23|25|26)-/.test(String(row.id))).filter(row=>row.sec==='A');
    assert.equal(rows.length,total);
    for(const row of rows) {
      if(old[row.id]) {
        assert(core.lookup(row,old));
        assert.equal(comparisons[row.id],undefined);
        continue;
      }
      const base=String(row.id).replace(/-(ky|ru)$/,'');
      assert.equal(row.answer,compare(values[base]),row.id);
      assert(core.lookup(row,comparisons),row.id);
      checked.add(String(row.id));
    }
  }
  assert.equal(checked.size,77);
  assert.equal(checked.size,Object.keys(comparisons).length);
});

test('completed mathematics solutions match independently derived answers and keep historical keys',()=>{
  const solutions = require('../ort1945-mathematics');
  const range = (first,last) => Array.from({length:last-first+1},(_,i)=>first+i);
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const lcm = (a,b) => a*b/gcd(a,b);
  const questions = {
    1211228: Math.round(Math.asin(.5)*180/Math.PI),
    8160001: (9-6)*(9+6),
    8160002: range(-9,0).filter(x=>Math.abs(x+4)<3).length,
    8160003: '−2x',
    8160004: (-8+4)/2,
    8160005: 7+(11-2)/3,
    8160006: 'x ≤ −3',
    8160007: ['x < −6 же x > 2'],
    8160008: Math.max(...range(-7,7).filter(x=>-5<2*x-1 && 2*x-1<=9)),
    8160009: range(-4,4).filter(x=>x>-2 && x<=3).length,
    8160010: '−1 < x < 5',
    'ort191-crates': 13-(18-13+1),
    'ort191-switch-order': ['Б дайыма акыркы','Б всегда последний'],
    'ort192-coin-complement': '7/8',
    'ort192-two-machines': 42/(15-32/4),
    'ort192-corridor-width': 3/2*(2+4),
    'ort192-trapezoid-base': (2*7+4)/2,
    'ort192-rhombus-diagonal': 8*8/2,
    'ort192-polygon-shortcuts': 6*(6-3)/2,
    'ort192-prism-thickness': 60/(6*4/2),
    'ort192-complement-cos': Math.sqrt(25-9)+'/5',
    'ort192-ticket-table': 18-(16-5),
    'ort192-clock-remainder': range(1,30).filter(i=>i%4===0&&i%6===0).length,
    'ort192-reflection-count': 2*(1+1)-(-3+4),
    'ort192-binding-rule': 3+2*2+2*1,
    'ort192-pastry-difference': (8+10)/3,
    'ort193-gcd-tiles': gcd(18,24),
    'ort193-lcm-multiple': range(41,69).find(i=>i%lcm(8,12)===0),
    'ort193-incircle-area': 36/(24/2),
    'ort193-incircle-tangents': (7+6-9)/2,
    'ort193-incircle-become-double': Math.sqrt(4),
    'ort193-circumcenter-hypotenuse': String(Math.hypot(3,4)/2).replace('.',','),
    'ort193-circumcenter-coordinate': '(0; 5/6)',
    'ort193-circumcenter-outside': '120°',
    'ort193-diagonal-angle': (180-108)+'°',
    'ort193-age-time-gap': (1.5*6-6)/(2-1.5),
    'ort193-two-centres-interval': range(-10,10).filter(x=>Math.abs(x-1)<3&&Math.abs(x+2)<=4).length,
    'ort193-arc-half-length': (2*6*90/360)+'π',
    'ort193-annulus-equal-difference': (5**2-2*3**2)+'π',
    'ort193-fixed-axis': 'x='+((1+7)/2),
    'ort193-no-adjacent-choices': range(1,5).flatMap(i=>range(1,5).filter(j=>j>i+1)).length,
    'ort193-cylinder-cone-volume': 12-12/3,
    'ort193-from-slope-to-intercept': String(1-2*((5-1)/(4-2))).replace('-','−'),
    'ort193-round-sum-threshold': String(7.4+7.4).replace('.',','),
    'ort193-odd-square-gap': 16/2,
    'ort193-paired-translation': '('+(-2+1-(-2))+'; '+(4+1-3)+')',
    'ort193-elapsed-clock-time': ((19*60+35)-(18*60+5))/6,
    'ort194-pay-three-quarters': 15/.25-15,
    'ort194-flat-face-hidden': 2*(4*2+4*2+2*2),
    'ort194-axis-crossing': '(0; '+(1+2*(7-1)/(4-(-2)))+')',
    'ort194-opened-cylinder': (2*2*3)+'π',
    'ort194-cubes-from-doubling': 2**3,
    'ort194-fraction-precision': 70-68,
    'ort194-adjacent-angle-difference': (180-30)/2+'°',
    'ort194-quarter-grid-return': '(3; 4; 4)',
    'ort194-angle-arc-route': 360/3+'°',
    'ort194-rate-double-handoff': '1/2',
    'ort194-point-under-half-turn': '(2; −1)',
    'ort194-matching-function-values': ['−1 жана 3','−1 и 3'],
    'ort194r-linear-sequence-reversal': (26-2)/3,
    'ort194r-spheres-compare-change': 3**2
  };
  const checked = new Set();
  for (const [laneIndex,language] of ['ky','ru'].entries()) {
    const rows=bank.teacherRows(null,language).filter(row=>!/^ort(?:21[34567][bcdef]?|23|25|26)-/.test(String(row.id))).filter(row=>row.sec==='B');
    assert.equal(rows.length,language==='ky'?70:59);
    for(const row of rows) {
      if(old[row.id]) {
        assert(core.lookup(row,old));
        assert.equal(solutions[row.id],undefined);
        continue;
      }
      const base=String(row.id).replace(/-(ky|ru)$/,'');
      const expected=questions[base];
      assert.notEqual(expected,undefined,row.id);
      assert.equal(row.options[row.answer],String(Array.isArray(expected)?expected[laneIndex]:expected).replaceAll('-', '−'),row.id);
      assert(core.lookup(row,solutions),row.id);
      checked.add(String(row.id));
    }
  }
  assert.equal(checked.size,111);
  assert.equal(checked.size,Object.keys(solutions).length);
  const corrected=bank.view(null,'ru','ort193-odd-square-gap-ru').question;
  assert.match(corrected.explanation,/a\+b=16\/2=8/);
});

test('verbal explanations cover all four choices and have the scored sentence inserted',()=>{
  const solutions = require('../ort1945-verbal');
  const missing = [];
  const counted = new Set();
  for (const language of ['ky','ru']) {
    for (const row of bank.teacherRows(null,language).filter(row=>!/^ort(?:21[34567][bcdef]?|23|25|26)-/.test(String(row.id))).filter(row=>row.sec==='C')) {
      if (old[row.id]) continue;
      const solution = core.lookup(row,solutions);
      if (!solution) { missing.push(row.id); continue; }
      assert.equal(solution.options.length,4,row.id);
      assert.equal(new Set(solution.options).size,4,row.id);
      if (solution.filled) {
        let position=0;
        const words=row.options[row.answer].split(' / ');
        const full=row.question.replace(/_{2,}/g,()=>words[position++]).replace(/ +([.,])/g,'$1');
        assert.equal(position,words.length,row.id);
        assert.equal(solution.filled,full,row.id);
      } else {
        assert(!/_{2,}/u.test(row.question),row.id);
      }
      counted.add(String(row.id));
    }
  }
  assert.deepEqual(missing,[]);
  assert.deepEqual([...counted].sort(),retained(solutions).filter(id=>solutions[id].solution).sort());
  assert.match(solutions['700100'].reviewNote,/Сүйлөм : текст|сүйлөм : текст/u);
});

test('reading reviews cite verifiable lines in the required excerpts',()=>{
  const reading = require('../ort1945-reading');
  const scopes = {
    'ort1942-catalog-cause': [false,true],
    'ort1942-catalog-link': [true,true],
    'ort1942-clock-inference': [false,true],
  };
  for (const [id,sides] of Object.entries(scopes)) {
    const row = bank.view(null,'ky',id).question;
    const solution = core.lookup(row,{...old,...reading});
    assert(solution,id);
    const divider = core.lines(row.passage).find(line=>/^II үзүндү\./u.test(line.text)).number;
    const ranges = core.evidenceRanges(row.passage,solution.evidence);
    assert.deepEqual([ranges.some(range=>range.last<divider),ranges.some(range=>range.first>divider)],sides,id);
    const incorrectLines = core.lines(row.passage).filter(line=>line.number>1 && line.number<3).map(line=>line.text);
    assert.equal(core.valid(row,{...solution,evidence:incorrectLines}),false,id);
  }
  const reviewed = new Set();
  for (const language of ['ky','ru']) {
    const rows = bank.teacherRows(null,language).filter(row=>!/^ort(?:21[34567][bcdef]?|23|25|26)-/.test(String(row.id))).filter(row=>row.sec==='D');
    for (const row of rows) {
      if (old[row.id]) continue;
      const solution = core.lookup(row,reading);
      assert(solution,row.id);
      assert.equal(new Set(solution.options).size,4,row.id);
      assert(core.evidenceRanges(row.passage,solution.evidence).every(Boolean),row.id);
      reviewed.add(String(row.id));
    }
  }
  assert.deepEqual([...reviewed].sort(),retained(reading).sort());
});

test('practical grammar reviews cover the bilingual bank and keep the existing scores',()=>{
  const grammar = require('../ort1945-grammar');
  const reviewed = new Set();
  for (const language of ['ky','ru']) {
    const rows = bank.teacherRows(null,language).filter(row=>!/^ort(?:21[34567][bcdef]?|23|25|26)-/.test(String(row.id))).filter(row=>row.sec==='E');
    for (const row of rows) {
      if (old[row.id]) continue;
      const solution = core.lookup(row,grammar);
      assert(solution,row.id);
      assert.equal(new Set(solution.options).size,4,row.id);
      assert.notEqual(solution.rule,solution.example,row.id);
      assert.equal(core.lookup({...row,answer:(row.answer+1)%4},grammar),null,row.id);
      reviewed.add(String(row.id));
    }
  }
  assert.deepEqual([...reviewed].sort(),retained(grammar).sort());
  const examples = {
    1211319: ['-тен','Чыгыш'],
    1211337: ['-ти','Табыш'],
    1211361: ['-ка','Барыш'],
    730212: ['расписанию','дательн'],
    730227: ['не читал','глагола'],
  };
  for (const [id,[form,rule]] of Object.entries(examples)) {
    const {solution} = grammar[id];
    assert(solution.reason.includes(form) || solution.example.includes(form),id);
    assert(solution.rule.includes(rule) || solution.reason.includes(rule),id);
  }
});
