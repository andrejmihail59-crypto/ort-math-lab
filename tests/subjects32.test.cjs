'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const rows=require('../subject32'),subjects=require('../subjects-server');
const audit=require('../tools/audit-subject32.cjs');
const {gradeSubject}=require('../learning16-server');
const at=(s,n)=>rows.find(r=>r.id==='ort32-'+s+'-'+String(n).padStart(3,'0'));
test('32 · audit every subject in both catalogues, check stable scoring and translations',()=>{
  const stats=audit();
  assert.equal(Object.keys(stats).length,9);
  assert.equal(Object.values(stats).reduce((a,b)=>a+b.added,0),rows.length);
  for(const q of rows){
    assert.equal(q.status,'ACTIVE');
    const bank=subjects[q.subject];
    const index=bank.rows.findIndex(r=>r[6]===q.id);
    const row=bank.rows[index];
    assert(bank.activeRows.includes(row));
    assert(bank.rows.slice(0,index).some(other=>other[0]===q.lesson),q.lesson);
    for(const [source,lang] of [[row,'ky'],[subjects.translation(row),'ru']]){
      const version=q[lang];
      assert.equal(source[1],version.question);
      assert.equal(source[4],version.explanation);
      assert(version.explanation.length>=40,q.id);
      assert.deepEqual([...source[2]],version.options);
      assert.equal(source[3],q.answerIndex);
    }
    for(let j=0;j<4;j++){
      const result=gradeSubject({id:crypto.randomUUID(),subject:q.subject,responses:[[index,j]],elapsed:3});
      assert.equal(result.correct,Number(q.answerIndex===j));
    }
  }
});
test('32 · mathematical and physical checks, independent of stored option indices',()=>{
  function value(s,n){const q=at(s,n);return q.ky.options[q.answerIndex]}
  const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
  near((5*Math.sqrt(3)+3*Math.sqrt(5))/(Math.sqrt(15)+3),Math.sqrt(5));
  assert.equal(value('math',1),String.raw`\(\sqrt{5}\)`);
  near(Math.log2(5)*Math.log(8)/Math.log(25),3/2);
  assert.equal(value('math',2),String.raw`\(\frac32\)`);
  near(Math.log(36-9*3)/Math.log(3),+value('math',3));
  assert.equal(value('math',4),'II, III');
  assert.equal(value('math',5),'b');
  assert.equal(value('math',6),'3n/2');
  near(1/9-1,-8/9);assert.equal(value('math',7),'−8/9');
  near(27/3+27/6,Number(value('physics',1).replace(',','.')));
  assert.equal(value('physics',2),'4');
  assert.equal(value('physics',3),'h₁ = 2h₂');
  near(1/(1/20+1/60),parseInt(value('physics',4)));
});
test('32 · infer the beetle pedigree by enumerating allele pairs',()=>{
  const possible=[];
  for(let mask=0;mask<2**7;mask++){
    const g=Array.from({length:7},(_,i)=>[2,5].includes(i)?0:1+(mask>>i&1));
    const child=(a,b,c)=>g[c-1]>=(g[a-1]===2)+(g[b-1]===2)&&g[c-1]<=(g[a-1]>0)+(g[b-1]>0);
    if(child(1,2,3)&&child(1,2,4)&&child(3,5,6)&&child(3,5,7))possible.push(g);
  }
  const ids=possible[0].map((_,i)=>i+1);
  const answer=n=>{const q=at('biology',n);return q.ky.options[q.answerIndex]};
  assert.equal(answer(2),ids.filter(i=>new Set(possible.map(g=>g[i-1])).size>1).join(', '));
  assert.equal(answer(3),ids.filter(i=>possible.every(g=>g[i-1]===1)).join(', '));
  assert.equal(new Set([1,2,3].map(i=>at('biology',i).familyId)).size,1);
});
test('32 · equal gas volumes, hydrate composition and limiting reagent',()=>{
  const answer=n=>{const q=at('chemistry',n);return q.ru.options[q.answerIndex]};
  assert.equal(Math.round((124.4-120)*28/(122.8-120)),12+2*16);
  assert.equal(answer(2),'CO₂');
  assert.equal(Number(answer(4)),2*15-3*4);
  assert.equal(answer(5),'Al, '+(5.4-14.2/71*2/3*27).toFixed(1).replace('.',',')+' г');
});
test('32 · second specialist maths worksheet 1–20, independent solutions',()=>{
  const answers=Array.from({length:20},(_,i)=>{const q=at('math',8+i);return q.ky.options[q.answerIndex].replaceAll('−','-')});
  const f=String.raw;
  assert.deepEqual(answers,[
    f`\(-\frac18\)`,String(6*4/3/2),String(Math.abs(-7+Math.abs(-12))-8),String(Math.round((-Math.cbrt(4))**3+1)),
    f`\(\frac47\)`,'3,8','0,2',String(22/0.88),(360-120-120)/2+'°',f`\(\frac27\)`,
    String((16*5-3*12)/2),String(6+3/3),'m + 2n',f`\(\frac{x(x-2)}{x+2}\)`,'19',f`\(-6\ln3\)`,
    String(174/6-5),f`\(y=\lvert x-2\rvert-3\)`,String((8**2-(32/8)**2)/4),f`\(\frac13\)`
  ]);
  assert.equal([146,164,416,461,614,641].filter(n=>!(n%4)).length,2);
  for(const x of [-9,-4,1,2,3,4,6,10]){
    assert(Math.abs(((x*x-4)/x)/(((x+2)/x)**2)-x*(x-2)/(x+2))<1e-9);
  }
});
test('32 · second specialist worksheet 21–40, check computed quantities and signs',()=>{
  const answers=Array.from({length:20},(_,i)=>{const q=at('math',28+i);return q.ky.options[q.answerIndex].replaceAll("−","-")});
  const f=String.raw;
  const factorial=Array.from({length:30},(_,i)=>BigInt(i+1)).reduce((a,b)=>a*b);
  let power=0;while(factorial%9n**BigInt(power+1)===0n)power++;
  assert.deepEqual(answers,[
    f`\(\frac S3\)`,String(Math.round(3*Math.sin(5*Math.PI/6)+5*Math.sin(7*Math.PI/6))),'I, III',f`\(8\sqrt5\)`,'(1; 2)',
    String(Math.sqrt(39**2-36**2)),'(0; 1)',String(81/3*2/3),String(7+9*(-5-7)/6),f`\(12\)`,
    String((18/1.5-14/2)/2).replace('.',','),String(30/2+1),String(360/120),
    String([-3,-2,-1,0,1,2,3].filter(x=>x+2>0).length),f`\(\frac45\)`,f`\((-3;0;3\sqrt2)\)`,
    f`\(\sqrt[6]{-a^4b}\)`,String((7-3)/2),'2',String(power)
  ]);
  assert.equal((226-34)*(130-62)/2/((226-34)*(130-28)),1/3);
  assert.equal(((174-118)**2+(72-128)**2)/(168/12)**2,32);
  assert(Math.abs(Math.sin(2*Math.atan(2))-.8)<1e-10);
});
