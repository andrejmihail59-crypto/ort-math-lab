'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const path=require('node:path');
const fs=require('node:fs');
const rows=require('./subject30.json');
const registry=fs.readFileSync(path.join(__dirname,'subject30.csv'),'utf8').trim().split(/\r?\n/).slice(1);
const get=topic=>rows.find(r=>r.topic===topic);

test('30 · subject booklet has one bilingual review record per distinct example',()=>{
  const keys={
    biology:[1,2,0,3,2,3,1],chemistry:[1,3,2,0],physics:[2,3,1],
    history:[2,0,3],english:[1,2],kyrgyz:[0,2],'kyrgyz-literature':[3,1],
    russian:[2,0,1,1],'russian-literature':[3,0]
  };
  const slots=new Set(), ids=new Set(), drawings=new Set();
  assert.equal(rows.length,registry.length);
  for(const [i,r] of rows.entries()){
    const [pdf,page,n,subject,id,topic,level,status]=registry[i].split(',');
    const source=[pdf,page,subject,n].join('/');
    assert(!slots.has(source),source);
    slots.add(source);
    assert(!ids.has(id),id);
    ids.add(id);
    assert.equal(pdf,'215-2');
    assert.equal(status,'REVIEW');
    assert.deepEqual([r.id,r.subject,r.topic,r.level,r.status],[id,subject,topic,+level,status]);
    assert.equal(r.answerIndex,keys[subject][n-1],id);
    for(const v of [r.ky,r.ru]){
      assert(v.question.trim() && v.explanation.length>=40,id);
      assert.equal(v.options.length,4,id);
      assert.equal(new Set(v.options.map(s=>s.trim())).size,4,id);
      assert(v.options.every(s=>s.trim()),id);
    }
    if(r.svg){
      assert.match(r.svg,/^<svg [^>]*viewBox="0 0 \d+ \d+"/);
      assert.doesNotMatch(r.svg,/script|href=|on\w+=|NaN|Infinity/i);
      drawings.add(r.svg);
    }
    if(['chemistry','physics','biology'].includes(subject)){
      const numbers=s=>s.match(/[0-9₀-₉²⁴]+/g)||[];
      assert.deepEqual(numbers(r.ky.question),numbers(r.ru.question),id);
      if(r.topic!=='dominance'&&r.topic!=='cellular-secretion'&&r.topic!=='nuclear-inheritance'&&r.topic!=='structural-chemistry')
        assert.deepEqual(r.ky.options,r.ru.options,id);
    }
  }
  assert.equal(drawings.size,8);
  assert.equal(rows.filter(q=>q.svg).length,10);
  assert.equal(rows.length,Object.values(keys).flat().length);
});

test('30 · pedigree with two recessive offspring forces exactly four heterozygotes',()=>{
  const [a,b,c]=rows;
  assert(a.familyId && a.familyId===b.familyId && b.familyId===c.familyId);
  assert(a.svg===b.svg && b.svg===c.svg);
  const flowerColors=[...a.svg.matchAll(/<circle [^>]*fill="(black|white)"/g)].map(m=>m[1]);
  assert.deepEqual(flowerColors,['black','black','black','white','black','white','black']);
  // Genotype is the count of dominant alleles, one inherited from each parent.
  const possibleAlleles=[[0],[0,1],[1]];
  const offspring=(x,y,z)=>possibleAlleles[x].some(i=>possibleAlleles[y].includes(z-i));
  const families=[];
  for(const dominant of ['white','black']){
    for(let i=0;i<3**7;i++){
      const g=flowerColors.map((_,j)=>Math.floor(i/3**j)%3);
      if(!g.every((alleles,j)=>(alleles>0)===(flowerColors[j]===dominant)))continue;
      if(![2,3].every(j=>offspring(g[0],g[1],g[j])))continue;
      if(![5,6].every(j=>offspring(g[3],g[4],g[j])))continue;
      assert.equal(dominant,'black');
      families.push(g);
    }
  }
  assert.equal(families.length,2);
  const numbers=flowerColors.map((_,j)=>j+1);
  const uncertain=numbers.filter(n=>new Set(families.map(g=>g[n-1])).size>1);
  const hetero=numbers.filter(n=>families.every(g=>g[n-1]===1));
  assert.equal(b.ky.options[b.answerIndex],uncertain.join(', '));
  assert.equal(c.ky.options[c.answerIndex],hetero.join(', '));
});

test('30 · diagrams and independent chemistry / physics calculations',()=>{
  function select(topic,value){
    const {ky,answerIndex}=get(topic);
    assert.equal(ky.options[answerIndex],String(value),topic);
  }
  const orbitals=[...get('valence-orbitals').svg.matchAll(/<path d="M0 0H34V34H0Z ([^"]+)"/g)];
  assert.equal(orbitals.length,5);
  const occupation=orbitals.map(m=>1+Number(m[1].includes('M24 7V27')));
  assert.deepEqual(occupation,[2,2,2,1,1]);
  select('valence-orbitals',occupation.filter(n=>n===1).length);
  const formula=get('equal-gas-volumes');
  assert(formula.svg.includes('H₂')&&formula.svg.includes('C₄Hₓ'));
  const subs=n=>String(n).split('').map(c=>'₀₁₂₃₄₅₆₇₈₉'[+c]).join('');
  select('equal-gas-volumes','C₄H'+subs(29*2-4*12));
  select('hydrate-stoichiometry',13-3);
  const R=18;
  const combined=1/(1/(R/3)+1/(R/3))+R/3;
  select('combined-resistance','R/'+(R/combined));
  const particles=get('isotope-charge').svg.split('<g transform=').slice(1).map(group=>{
    const count=s=>group.split(s).length-1;
    const p=count('>+</text>'),e=count('>−</text>'),n=count('r="8"')-p;
    return [p,n,p-e];
  });
  assert.deepEqual(particles,[[1,0,-1],[1,1,0],[2,2,0],[1,1,-1]]);
  select('isotope-charge',1+particles.findIndex(([p,n,q])=>p===1&&n===1&&q===-1));
  const P=16,h=3;
  const F1=P,F2=P/2;
  select('pulley-displacement','F₂ = F₁/'+(F1/F2)+', s₂ = '+(P*h/F2/h)+'s₁');
});

test('30 · language examples retain assessed material and keys across both editions',()=>{
  for(const topic of ['adverb-formation','participial-clause','conjunction-or-postposition','consonant-voicing','rhyme-pattern','poetic-metre']){
    const {ky,ru}=get(topic);
    assert.deepEqual(ky.options,ru.options,topic);
  }
  for(const [topic,answer] of Object.entries({'adverb-formation':'differently','participial-clause':'Seeing','rhyme-pattern':'АБАБ','poetic-metre':'Амфибрахий','genre-or-part':'Баллада','syntactic-dependence':'Управление','text-cohesion':'2'})){
    const r=get(topic);
    assert.equal(r.ru.options[r.answerIndex],answer,topic);
  }
  for(const topic of ['rhyme-pattern','poetic-metre','text-cohesion','clause-punctuation','substantivization','syntactic-dependence']){
    const {ky,ru}=get(topic),lines=q=>q.question.split('\n').slice(0,-1);
    assert(lines(ky).length>0);
    assert.deepEqual(lines(ky),lines(ru),topic);
  }
});
