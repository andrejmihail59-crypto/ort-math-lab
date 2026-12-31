'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const {signature}=require('../question-selection19');
const katex=require('katex');
const rows=['ky','ru'].map(lang=>teacherRows(null,lang).filter(q=>q.sec==='B'));
const id=i=>'ort26-spec-'+String(47+i).padStart(3,'0');
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
const sum=a=>a.reduce((s,x)=>s+x,0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
const parse=s=>Number(s.replace('−','-').replace(',','.'));
const selected=(r,i)=>r.find(q=>q.canonicalId===id(i));
const svg=i=>selected(rows[0],i).figure;
test('30 · four-choice subject extensions keep complete bilingual semantics and distinct shapes',()=>{
  const shapes=s=>(s.match(/\\\(.*?\\\)|\d+(?:[.,]\d+)?/g)||[]).sort();
  const allKeys=rows.map(pool=>{
    const seen=new Map();
    for(const q of pool){
      for(const value of [signature(q),templateKey(q)]){
        if(value)seen.set(value,(seen.get(value)||0)+1);
      }
    }
    return seen;
  });
  for(let i=0;i<30;i++){
    const [a,b]=rows.map(pool=>selected(pool,i));
    assert(a&&b,id(i));
    for(const field of ['options','answer','topicId','level'])assert.deepEqual(a[field],b[field],id(i));
    for(const field of ['question','explanation'])assert.deepEqual(shapes(a[field]),shapes(b[field]),id(i));
    const drawing=q=>q.figure?.replace(/aria-label="[^"]*"/,'');
    assert.equal(drawing(a),drawing(b),id(i));
    for(const [j,q] of [a,b].entries()){
      assert(q.practiceOnly && q.paperFormat==='supplement');
      assert.equal(q.options.length,4);
      assert.equal(new Set(q.options).size,4);
      assert(q.explanation.length>45);
      const sig=signature(q),key=templateKey(q);
      assert.equal(allKeys[j].get(sig),1,q.id);
      if(key)assert.equal(allKeys[j].get(key),1,q.id);
      for(const s of [q.question,...q.options,q.explanation]){
        for(const [,formula] of s.matchAll(/\\\((.*?)\\\)/g))katex.renderToString(formula,{throwOnError:true});
      }
    }
  }
});

test('30 · subject answers independently derived in both languages',()=>{
  const z=range(-32,32);
  const abs=x=>Math.abs(x+4)-Math.abs(x-1);
  for(const x of [-3.5,-2.75,-1,0,.8])near(abs(x),2*x+3);
  const affine=w=>3*(2*w-1)+2;
  for(const w of z)assert.equal(affine(w)-6*w,-1);
  const reflection=[-2,5].map((v,i)=>2*[1,-1][i]-v);
  const f=x=>(x+1)/(x-1);
  const d=x=>(x*x+1)*Math.exp(-x);
  near((d(.00001)-d(-.00001))/.00002,-1);
  const ext=range(1,12).map(n=>-8+3*(n-1));
  assert.equal(ext[2]+ext[9],17);
  const u=2+Math.sqrt(7),v=2-Math.sqrt(7);
  const colors=[1,1,1,1,0,0,0];
  const draws=colors.flatMap((a,i)=>colors.slice(i+1).map(b=>a!==b));
  near(draws.filter(Boolean).length/draws.length,4/7);
  const ratio=1/(2*(18-12)/(30-18));
  near(ratio,1);
  const discriminant=a=>(2*a)**2-4*(a+2);
  assert.deepEqual([-2,0,1,2].filter(a=>!discriminant(a)),[2]);
  const table=[[-2,9],[0,5],[2,3],[4,1],[6,-4]];
  const crossing=table.findIndex(([x,y])=>x>y);
  const nth=6/Math.cbrt(-48/6);
  const R=5*12/(5+12+Math.hypot(5,12));
  const factorial=range(1,20).reduce((p,n)=>p*BigInt(n),1n);
  const exponent=z.filter(n=>n>=1&&factorial%(12n**BigInt(n))===0n).at(-1);
  const results=[
    ((2**-3+4**-1)/2**-2*2)+'/2','2a+3',affine(0),'('+reflection[0]+';−'+Math.abs(reflection[1])+')',
    ((30-18)/(18-12))+':1',Math.sqrt(4*(4+12)),f(f(5)),
    z.find(x=>8**(x-1)===Math.sqrt(2**(x+4))),(3**2+2*3+1)%7,'a−b',
    z.find(x=>Math.log2(x-1)+Math.log2(x+1)===3),-1,sum(ext),-3-2,u**3+v**3,'4/7',
    171*104/2*54/(171*104), '−3/4',2,Math.log(16)/Math.log(8**(-2/3)),
    '('+table[crossing-1][0]+';'+table[crossing][0]+')',
    Math.hypot(9,9/(3/4)),sum(z.filter(x=>x>.5&&-Math.log2(2*x-1)>=-2)),
    Math.hypot(6,8)*4,nth+6*Math.cbrt(-48/6),R,(24-9)*180/9,
    z.filter(x=>Number.isFinite(Math.log2(x+2))&&Number.isFinite(Math.sqrt(9-x**2)/Math.log2(x+2))).length,3,exponent
  ];
  near(Math.sin(2*(Math.asin(.5/Math.SQRT2)-Math.PI/4)),-3/4);
  for(const a of z)for(const b of [-2,3,4])if(a&&a!==b&&a!==-b)near((a*a-b*b)/a/(1+b/a),a-b);
  assert.equal(results.length,30);
  for(const pool of rows)results.forEach((expected,i)=>{
    const q=selected(pool,i);
    const found=Array.from(q.options).filter(s=>typeof expected==='number'?Math.abs(parse(s)-expected)<1e-6:s===expected);
    assert.deepEqual(found,[q.options[q.answer]],q.id);
  });
});

test('30 · verify tangent, areas, scales, table, section, incircle and derivative',()=>{
  assert.equal(new Set(range(0,29).map(svg).filter(Boolean)).size,8);
  assert.match(svg(5),/cx="132" cy="85" r="60".*M32 85H192M32 85L96 37/);
  near(Math.hypot(132-96,85-37),60);
  near(Math.hypot(32-96,85-37),80);
  near((132-96)*(32-96)+(85-37)*(85-37),0);
  assert.match(svg(13),/M114 132V104H156.*M32 22L114 104L196 22/);
  near((114-156)/14,-3);
  near((132-104)/14,2);
  assert.match(svg(16),/M22 130L72 26H243L193 130ZM72 26L136 130L243 26/);
  near((136-22)/(193-136),2);
  assert.deepEqual([...svg(20).matchAll(/>(-?\d+)<\/text>/g)].map(m=>+m[1]),[-2,0,2,4,6,9,5,3,1,-4]);
  assert.match(svg(21),/M51 135H207V18Z/);
  near((135-18)/(207-51),3/4);
  assert.match(svg(23),/M36 134L108 86H236M108 86V22M36 134L236 86.*M36 134H164L236 86V22H108L36 70ZM36 70H164L236 22M164 70V134M36 70L236 22/);
  near((164-36)/(134-70),8/4);
  assert.match(svg(25),/cx="66" cy="92" r="36".*M30 128H246L30 38Z/);
  near((128-38)/(246-30),5/12);
  near(Math.abs(5*(66-30)-12*(92-38))/13,36);
  // Each cubic has nondecreasing or nonincreasing y, with contact at x=99.
  assert.match(svg(28),/M20 131C33 131 34 30 57 30C79 30 73 80 99 80C117 80 120 34 150 34C179 34 182 129 207 129C228 129 220 42 242 25/);
  const signs=[131,30,80,34,129,25].map(y=>Math.sign(80-y)).filter(Boolean);
  assert.equal(signs.slice(1).filter((v,i)=>v!==signs[i]).length,3);
});
