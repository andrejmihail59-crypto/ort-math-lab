'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const {signature}=require('../question-selection19');
const katex=require('katex');
const rows=['ky','ru'].map(lang=>teacherRows(null,lang).filter(q=>q.sec==='B'));
const id=i=>'ort26-quant-'+(1103+i);
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
const sum=a=>a.reduce((s,x)=>s+x,0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
const parse=s=>Number(s.replace('−','-').replace(',','.'));
const selected=(r,i)=>r.find(q=>q.canonicalId===id(i));
const svg=i=>selected(rows[0],i).figure;
const points=i=>[...svg(i).matchAll(/L(-?[\d.]+) (-?[\d.]+)/g)].map(([_,x,y])=>[+x,+y]);

test('30 · independent B extensions keep complete bilingual semantics and distinct shapes',()=>{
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
      assert(!q.practiceOnly);
      assert.equal(q.options.length,5);
      assert.equal(new Set(q.options).size,5);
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

test('30 · derive independent B keys by enumeration, algebra and geometry',()=>{
  const z=range(-100,150);
  const P=(t,k)=>2*t**4-t**3+k*t-9;
  const cartons=z.filter(n=>n>0&&range(0,n).some(a=>7*a+11*(n-a)===138));
  const [x,y,w]=z.map(x=>[x,5-x,8-x]).find(([,y,w])=>y+w===7);
  const a=(7+Math.sqrt(33))/4;
  const absRoots=z.filter(x=>Math.abs(x-2)+Math.abs(x+3)===13);
  assert.equal(absRoots.length,2);
  const exp=z.map(x=>[x,(24-2*x)/3]).find(([x,y])=>9**x===27**y);
  const radicals=Math.sqrt(11+6*Math.SQRT2)-Math.sqrt(11-6*Math.SQRT2);
  near(radicals,2*Math.SQRT2);
  const cube=(Math.cbrt(-250)+2*Math.cbrt(2))**3;
  const determinant=(ax,ay,bx,by,cx,cy)=>Math.abs((bx-ax)*(cy-ay)-(cx-ax)*(by-ay))/2;
  const results=[
    z.find(x=>x>100&&x%6===5&&x%7===2),
    P(1,z.find(k=>P(-2,k)===P(2,k))),Math.min(...cartons),x*y+y*w+x*w,4*a*a+4/(a*a),
    z.find(n=>n*250*.88-4600===13000),z.find(n=>3*n+5+9===47)+5,
    z.filter(n=>1.5<(14-3*n)/4&&(14-3*n)/4<=5).length,
    (9*2000-5*3400)/(9-5),absRoots[0]*absRoots[1],exp[0]-exp[1],
    String.raw`\(2\sqrt2\)`,cube,2*((-5+3*7)/4)+5,
    determinant(-3,0,6,0,0,6)-determinant(-3,0,0,6,0,2),
    z.find(t=>100+50*t===2*(500-50*t)),sum([6,8,4,2].flatMap((n,i)=>Array(n).fill(i+2)))/20,
    String.raw`\(\frac25\)`,Math.log10(.0048*1e5/(1.2e-2)/4),z.find(n=>(n/2-3)/2===8)
  ];
  const vertices=[[24,122],...points(20)];
  const intersections=Y=>new Set(vertices.slice(1).flatMap(([x2,y2],i)=>{
    const [x1,y1]=vertices[i];
    return (y2-Y)*(y1-Y)>0?[]:[x1+(Y-y1)*(x2-x1)/(y2-y1)];
  })).size;
  const f=t=>2*(t-1)-3;
  const b=z.find(b=>1-b===25+5*b),c=-4-(1-b);
  const cubePairs=[[1,6],[2,4],[3,5]];
  const excluded=Array.from(selected(rows[0],27).options).filter(opt=>cubePairs.some(pair=>pair.every(n=>opt.split(',').includes(String(n)))));
  assert.deepEqual(excluded,['1,3,5']);
  const known=[4,9,11,16,17],sorted=[...known,6*12-sum(known)].sort((a,b)=>a-b);
  const perm=a=>a.length?a.flatMap(x=>perm(a.filter(t=>t!==x)).map(p=>[x,...p])):[[]];
  results.push(intersections(52)+intersections(108),z.find(a=>f(f(a))===a),
    Math.min(...z.map(x=>x*x+b*x+c)),z.find(h=>h>0&&(-4)*9+h*h===0),
    12*((5/2)**2-1),Math.abs((55+210)/2-(30+135)/2)/10,
    ((65**2-39**2)*12**2/(187-83)**2)+'π',excluded[0],(sorted[2]+sorted[3])/2,
    perm([1,2,3,4,5]).filter(p=>Math.abs(p.indexOf(1)-p.indexOf(2))>1).length);
  assert.equal(results.length,30);
  near(6/(9+6),2/5);
  for(const pool of rows)results.forEach((expected,i)=>{
    const q=selected(pool,i);
    const found=Array.from(q.options).filter(s=>typeof expected==='number'?Math.abs(parse(s)-expected)<1e-6:s===expected);
    assert.deepEqual(found,[q.options[q.answer]],q.id);
  });
});

test('30 · independent B diagrams retain dimensions, scales and labels',()=>{
  const figures=range(0,29).map(svg).filter(Boolean);
  assert.equal(new Set(figures).size,11);
  assert.match(svg(13),/M34 33V43M178 33V43M226 33V43/);
  near((178-34)/(226-178),3);
  assert.match(svg(14),/M55 124L103 28L199 124M55 124L103 92/);
  assert.deepEqual([55,199].map(x=>(x-103)/16),[-3,6]);
  assert.deepEqual([28,92].map(y=>(124-y)/16),[6,2]);
  assert.match(svg(15),/M48 112L224 24M48 24L224 112/);
  near((134-112)/(134-24),100/500);
  const columns=[...svg(16).matchAll(/M\d+ 133V(\d+)H\d+V133/g)];
  assert.deepEqual(columns.map(m=>(133-Number(m[1]))/12),[6,8,4,2]);
  assert.deepEqual([...svg(17).matchAll(/>(\d+)<\/text>/g)].map(m=>+m[1]),[5,9,10,6]);
  assert.match(svg(20),/M24 122L72 24L111 108L174 80L228 136/);
  assert.match(svg(23),/M26 126L90 30L234 126ZM90 30V126/);
  near((26-90)*(234-90)+(126-30)**2,0);
  assert.match(svg(24),/M110 22L35 137H235ZM80 68H160/);
  near((160-80)/(235-35),2/5);
  near((68-22)/(137-22),2/5);
  assert.match(svg(25),/M55 26H135L210 130H30ZM55 26L210 130M135 26L30 130M82.5 78H132.5/);
  assert.match(svg(26),/r="65".*r="39".*M83 41H187/);
  near((135-83)**2+(80-41)**2,65**2);
  assert.match(svg(27),/M45 58H225V103H45ZM90 103V13H135V148H180V58/);
});
