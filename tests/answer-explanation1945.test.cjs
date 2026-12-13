'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const core = require('../answer-explanation1944');
const bank = require('../managed-question-bank17-server');
const old = require('../ort1944-explanations');
const comparisons = require('../ort1945-comparisons');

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
    const rows=bank.teacherRows(null,language).filter(row=>row.sec==='A');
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
