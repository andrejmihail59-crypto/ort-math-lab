'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const {teacherRows}=require('../managed-question-bank17-server');
const {canonical,testConflicts}=require('../question-selection19');
const read=name=>fs.readFileSync(path.join(__dirname,'../docs/'+name+'.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const editions=['ky','ru'].map(lang=>{
  const rows=teacherRows(null,lang).concat(require('../bank-server').withheld[lang]).filter(r=>String(r.id).startsWith('ort26-'));
  const index=new Map(rows.map(r=>[r.canonicalId,r]));
  assert.equal(index.size,rows.length);
  return index;
});
const [ky,ru]=editions;
test('28 · one canonical identity across languages and attempt history',()=>{
  assert.deepEqual([...ky.keys()].sort(),[...ru.keys()].sort());
  for(const [id,k] of ky){
    const r=ru.get(id);
    assert.equal(canonical(k),id);assert.equal(canonical(r),id);
    assert(testConflicts(k,[r]),id);
    for(const key of ['level','topicId','answer','sec','passageId'])assert.equal(k[key],r[key],id+' '+key);
    for(const q of [k,r]){
      assert(q.explanation.trim() && q.question.trim() && q.options[q.answer],id);
      assert.equal(new Set(q.options).size,q.options.length,id);
    }
  }
});
test('28 · provenance, source overlaps and alignment of both editions',()=>{
  const ids=new Set(),sources=new Map();
  for(const [pdf,page,no,sec,id,skill,level,status] of read('registry28')){
    const key=[pdf,page,no,sec].join('/');
    assert(!ids.has(id)&&!sources.has(key)&&skill&&status,key);
    sources.set(key,id);ids.add(id);
    const a=ky.get(id),b=ru.get(id);
    assert(a&&b,id);assert.equal(a.sec,sec);
    assert.equal(a.level,['Жеңил','Орто','Кыйын','Өтө кыйын'][level-1]);
    if(['A','B'].includes(sec)){
      const math=q=>[q.question,...(q.columns||[]),q.explanation].map(s=>s.match(/\\\(.*?\\\)|\d+(?:[.,]\d+)?/g));
      assert.deepEqual(math(a),math(b),id);
      if(sec==='B')assert.deepEqual(a.options,b.options,id);
      const drawing=q=>q.figure?.replace(/aria-label="[^"]*"/,'');
      assert.equal(drawing(a),drawing(b),id);
    }
  }
  for(const [pdf,page,no,sec,primary,p,n,id] of read('aliases28')){
    const key=[pdf,page,no,sec].join('/');
    assert(!sources.has(key),key);
    if(primary==='06-6'){
      assert.equal(id,'ort26-pair-'+((+p>=7?200:181)+Number(n)));assert(ky.has(id)&&ru.has(id));
    }else assert.equal(sources.get([primary,p,n,sec].join('/')),id);
    sources.set(key,id);
  }
  for(const sec of ['E','C'])for(let n=1;n<=30;n++){
    assert.equal([...sources.keys()].filter(k=>k.startsWith('02-2/')&&k.endsWith('/'+n+'/'+sec)).length,1);
  }
});

test('28 · PDF and independent exercises are disjoint and all new identities have both editions',()=>{
  const linked=read('registry28');
  const independent=read('originals28');
  const ids=[...linked.map(r=>r[4]),...independent.map(r=>r[0])];
  assert.deepEqual(ids,require('./counts28.cjs').ids);
  // Protect both original prefixes against replacements, deletions and reordering.
  const baseline=linked.slice(0,332).map(r=>r[4]).concat(independent.slice(0,20).map(r=>r[0]));
  assert.equal(require('node:crypto').createHash('sha256').update(baseline.join('\n')).digest('hex'),
    '98e97bb0851a8bc8e1d8913d133ee40db900d624f767b2b4dea4be982016e2e8');
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(ky.size,1210+ids.length);
  for(const id of ids)assert(ky.has(id)&&ru.has(id),id);
  const paper=linked.filter(r=>r[0]==='03-1'&&r[3]==='A');
  assert.equal(paper.length,30);
  for(const [i,[,page,n,section,id]] of paper.entries()){
    assert.equal(+n,i+1);
    assert.equal(+page,1+Number(i>=8)+Number(i>=18)+Number(i>=24));
    assert.equal(section,'A');
    assert.equal(id,'ort26-quant-'+(491+i));
  }
  for(const [id,sec,topic,origin,edition] of independent){
    assert.equal(origin,'original');
    assert.equal(edition,'paired');
    const k=ky.get(id),r=ru.get(id);
    assert.equal(k.sec,sec);
    if(sec==='A'){
      const numbers=q=>[q.question,...q.columns,q.explanation].map(s=>s.match(/\\\(.*?\\\)|\d+(?:[.,]\d+)?/g));
      assert.deepEqual(numbers(k),numbers(r),id);
    }
  }
});

test('28 · inscribed angle and cube at z = 2 use a consistent projection in both languages',()=>{
  for(const bank of [ky,ru]){
    const angle=bank.get('ort26-quant-567');
    assert.equal(angle.answer,(180-108)/2<40?1:0);
    assert.match(angle.figure,/x="146" y="65"[^>]*>108°/);
    const cube=bank.get('ort26-quant-603');
    // x, y and z project to (-8,3.5), (11,0) and (0,-11).
    const project=(x,y,z)=>[131-8*x+11*y,122+3.5*x-11*z];
    for(const xyz of [[0,0,0],[0,0,2],[3,-3,2],[-3,3,8]]){
      const [x,y]=project(...xyz);
      assert(cube.figure.includes(x+' '+y)||cube.figure.includes('cx="'+x+'" cy="'+y+'"'));
    }
    assert.equal(cube.options[cube.answer],'(−3;3;8)');
  }
});

test('29 · verify coordinates embedded in the eight 04-3 comparison drawings',()=>{
  function pathFor(n){
    const svg=ky.get('ort26-quant-'+(n+878)).figure;
    return [...svg.matchAll(/<path d="([^"]+)"/g)].at(-1)[1];
  }
  function numbers(d){return d.match(/-?\d+(?:\.\d+)?/g).map(Number)}
  const near=(x,y,eps=.001)=>assert(Math.abs(x-y)<eps,[x,y].join(' vs '));
  const ticks=[...pathFor(3).matchAll(/M(\d+) 73v12/g)].map(m=>Number(m[1]));
  assert(ticks[0]<ticks[1]&&ticks[1]<ticks[2]);
  const vertices=numbers(pathFor(6).split('M55 100L')[1]);
  assert.deepEqual(vertices.map((v,i)=>i%2?(80-v)/20:(v-135)/20),[-2,2,0,-1,1,-2,2,1,4,-1]);
  const [ax,ay,bx,by,,,mx,my]=numbers(pathFor(11));
  near((ax+bx)/2,mx);near((ay+by)/2,my);
  near((bx-ax)/(ay-by),Math.sqrt(3));
  assert.match(pathFor(15),/M211 19L44 135.9/);
  near(19+(211-131)*.7,75);
  const [x,y,u,v,,w,,j,k,l]=numbers(pathFor(17));
  near((x+u)/2,k);near((y+v)/2,l);near(w,l);near(j,y);
  const [left,bottom,top,right,lower,a,b,fx,fy,ex,ey]=numbers(pathFor(21));
  near(lower,bottom);near(bottom-top,right-left);near(a,left);near(b,top);
  near(fx-right,fy-bottom);near(ey,bottom);near(Math.hypot(fx-right,fy-bottom),ex-right);
  const [x0,y0,x1,y1]=numbers(pathFor(25));
  near((x1-x0)/(y1-y0),Math.sqrt(3));
  const d=pathFor(30);
  const [x2,y2,x3,y3,,px,py,cx,qx,qy]=numbers(d);
  near(x3-x2,y3-y2);near((x2+x3)/2,cx);near((y2+y3)/2,py);
  near(Math.hypot(qx-cx,qy-py),px-cx);
  near((qx-cx)/(px-cx),Math.cos(Math.PI/3));
});

test('29 · table readings, pie sectors and coordinate scales of 04-3 problems',()=>{
  const svg=n=>ky.get('ort26-quant-'+(n+878)).figure;
  const values=n=>Array.from(svg(n).matchAll(/<text [^>]*>([^<]*)<\/text>/g),m=>m[1]);
  const planets=values(36);
  assert.equal(planets[planets.indexOf('Марс')+6],'3,7');
  assert.deepEqual(values(41),['h','20','25','30','35','40','n','2','4','6','3','1']);
  const percentages=values(43).filter(t=>t.endsWith('%')).map(parseFloat);
  let angle=0;
  const arcs=[...svg(43).matchAll(/A62 62 0 0 1 ([\d.]+) ([\d.]+)Z/g)];
  assert.equal(arcs.length,4);
  for(const [i,[,x,y]] of arcs.entries()){
    angle+=percentages[i]*Math.PI/50;
    assert(Math.hypot(x-78-62*Math.sin(angle),y-79+62*Math.cos(angle))<.001);
  }
  assert(Math.abs(angle-2*Math.PI)<1e-8);
  const [,sx,sy]=svg(46).match(/M135 79L([\d.]+) ([\d.]+)/);
  assert(Math.abs(Math.atan2(79-sy,sx-135)-Math.PI/3)<1e-5);
  assert(Math.abs(Math.hypot(79-sy,sx-135)-58)<.001);
  const pts=[...svg(48).matchAll(/<circle cx="(\d+)" cy="(\d+)"/g)];
  assert.deepEqual(pts.map(([,x,y])=>[(x-130)/18,(95-y)/18]),[[-2,-2],[2,4]]);
  assert.match(svg(48),/M86 143L172 14/);
  for(const [x,y] of [[86,143],[172,14]])assert.equal((95-y)/18,1.5*(x-130)/18+1);
  const [,x0,y0,x1,y1]=svg(49).match(/M(\d+) (\d+)L(\d+) (\d+)"/);
  assert.deepEqual([(x0-135)/17,(111-y0)/17,(x1-135)/17,(111-y1)/17],[-3,-1,3,5]);
});
