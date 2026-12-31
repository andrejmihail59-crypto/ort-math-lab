'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {sectionData:section}=require('../geometry23');
const models=require('../lab23-models');
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b);

test('oblique slab through a narrow box preserves both volumes',()=>{
  // At x + y = 2.25 the remaining height ranges from 1.25 to 2.25.
  const thin=section('box',[1,8,8],45,.5);
  near(thin.right,14);
  near(thin.left,50);
  near(thin.area,8*Math.SQRT2);
  near(section('box',[2,3,4],0,0,false,90).area,8);
  near(section('cube',[2],Math.asin(1/Math.sqrt(3))*180/Math.PI,0,false,45).area,3*Math.sqrt(3));
});
test('independent plane coordinates, monotone sweeps and equal halves at arbitrary azimuth',()=>{
  for(const m of models){
    const vars=m.vars.map(v=>v.value);
    if(!section(m.id,vars,0,0))continue;
    for(const [e,a] of [[0,90],[45,37],[121,173],[90,50]]){
      const theta=e*Math.PI/180,phi=a*Math.PI/180;
      let previous=-1;
      for(const cut of [-.85,-.4,0,.4,.85]){
        const q=section(m.id,vars,e,cut,false,a);
        assert(q.area>0&&q.left>previous&&q.right>0,m.id);
        for(const [x,y,z] of q.cap)near(Math.cos(theta)*(x*Math.cos(phi)+z*Math.sin(phi))+y*Math.sin(theta),q.d);
        previous=q.left;
      }
      const eq=section(m.id,vars,e,0,true,a);
      near(eq.left,eq.total/2,eq.total*1e-6);
    }
  }
});
const read=(id,u,...args)=>Object.fromEntries(models.find(m=>m.id===id).readouts(u,...args));
test('all new instruments have finite readings at both limits and throughout a run',()=>{
  const setups=models.filter(m=>m.readouts);
  assert.equal(setups.length,73);
  for(const m of setups)for(const key of ['min','max','value'])for(const u of [0,.25,.5,.75,1]){
    const data=m.readouts(u,...m.vars.map(v=>v[key]));
    assert.ok(data.length&&data.length<=6,m.id);
    for(const [name,value] of data)assert.ok(Number.isFinite(value),m.id+' '+key+' '+name);
  }
});
test('energy, net displacement, branch currents, moments and Snell law',()=>{
  for(const u of [0,.15,.5,.85,1]){
    const a=read('throw',u,10,60),b=read('fall',u,4);
    near(a['vₓ']**2+a['vᵧ']**2+19.62*a.h,100);
    near(b['v↓']**2,19.62*(4-b.h));
    const f=read('friction',u,6,.3);
    near(f.v**2+19.62*.3*f.s,36);
    const move=read('meeting',u,160,70,90);
    near(move['s₁']+move['s₂']+move['Δs'],160);
    const chase=read('chase',u,60,70,40);
    near(chase['s₁']-chase['s₂']+chase['Δs'],60);
    const tank=read('tank',u,120,4,3);
    near(tank['V₁']+tank['V₂'],tank.V);
  }
  near(read('parallel',0,12,4,6).I,5);
  const s=read('series',0,12,4,6);
  near(s['U₁']+s['U₂'],12);
  near(read('lever',0,15,4,3)['F₂'],20);
  near(Math.sin(read('refraction',0,30,1.5).β*Math.PI/180),1/3);
});
test('oxygen and hydrogen are conserved for every allowed initial mixture',()=>{
  for(let a=1;a<=6;a++)for(let b=1;b<=4;b++){
    const row=read('reaction',1,a,b);
    near(row['H₂']+row['H₂O'],a);near(2*row['O₂']+row['H₂O'],2*b);
    assert.ok(row['H₂']<2||!row['O₂']);
  }
});
test('sums, bounds, diagonals and orbital counts agree with independent constructions',()=>{
  for(let n=1;n<=18;n++){
    const row=read('integral',0,n);
    const xs=Array.from({length:n},(_,i)=>i/n);
    near(row['Lₙ'],xs.reduce((s,x)=>s+x*x/n,0));
    near(row['Rₙ'],xs.reduce((s,x)=>s+(x+1/n)**2/n,0));
    assert.ok(row['Lₙ']<1/3&&1/3<row['Rₙ']);
    const atom=read('atom',0,n);
    near(atom.K+atom.L+atom.M,n);
    for(const q of [1,1.25,2]){
      let sum=0,term=3;
      for(let i=0;i<n;i++){sum+=term;term*=q}
      near(read('geomSeq',0,3,q,n)['Sₙ'],sum);
    }
  }
  near(read('box',0,2,3,6).D,7);
  near(read('frustum',0,5,2,4)['ℓ'],5);
  near(read('parallelLength',0,90,180).L,0);
  near(read('dna',0,17,50).H,42);
});
test('both localisations of every atlas submesh can be resolved',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const {AG_ATLAS27:catalog}=requireCatalog();
  function requireCatalog(){
    const context={};
    vm.runInNewContext(fs.readFileSync(require.resolve('../atlas27-catalog.js'),'utf8'),context);
    return context;
  }
  const js=fs.readFileSync(require.resolve('../atlas27.js'),'utf8');
  const translate=new Function(js.slice(js.indexOf('const subdivisions='),js.indexOf('export function showAtlas'))+';return componentLabel')();
  const folder=path.resolve(__dirname,'../artwork');
  for(const file of fs.readdirSync(folder).filter(f=>/^atlas27-.*glb$/.test(f))){
    const glb=fs.readFileSync(path.join(folder,file));
    const {nodes}=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
    for(const {name,extras:{key}} of nodes){
      const entry=catalog.find(r=>r.key===key);
      assert.ok(entry,key);
      for(const lang of [0,1]){
        const t=s=>s.split('|')[lang];
        const label=translate(name,t(entry.label),t);
        assert.match(label,/[А-Яа-яӨҮҢөңү]/,name);
        assert.doesNotMatch(label,/undefined|NaN|\|/);
      }
    }
  }
});
test('flat patterns conserve areas and both frustum circumferences',()=>{
  const {development}=require('../geometry23');
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let h=1;h<=6;h++){
    for(const shape of ['cube','box']){
      const {panels}=development(shape,[a,b,h]);
      near(panels.reduce((s,[,,w,l])=>s+w*l,0),shape==='cube'?6*a*a:2*(a*b+a*h+b*h));
    }
  }
  for(let R=4;R<=7;R++)for(let r=1;r<=3;r++)for(let h=1;h<=8;h++){
    const {inner,outer,sweep}=development('frustum',[R,r,h]);
    near(outer*sweep,2*Math.PI*R);near(inner*sweep,2*Math.PI*r);
    near(sweep*(outer**2-inner**2)/2,Math.PI*(R+r)*Math.hypot(R-r,h));
  }
});
test('sum cube regions tile a cut once including coplanar internal boundaries',()=>{
  const {sumRegions}=require('../geometry23');
  for(const a of [2,3,5])for(const b of [2,4])for(const angle of [0,45,90,133])for(const bearing of [0,37,90]){
    const {area,cap}=section('cubeSum',[a,b],angle,0,false,bearing);
    let actual=0;
    for(const {polygon,degree} of sumRegions(cap,a,b)){
      assert.ok(degree>=0&&degree<=3);
      const sum=[0,0,0];
      polygon.forEach((p,i)=>{
        const q=polygon[(i+1)%polygon.length];
        for(let j=0;j<3;j++)sum[j]+=p[(j+1)%3]*q[(j+2)%3]-p[(j+2)%3]*q[(j+1)%3];
      });
      actual+=Math.hypot(...sum)/2;
    }
    near(actual,area);
  }
});
test('all reaction meshes retain their atom inventory and depict bond multiplicity',()=>{
  const model=models.find(m=>m.id==='reaction');
  for(let h=1;h<=6;h++)for(let o=1;o<=4;o++){
    const [from,to]=model.states(h,o);
    const atoms=rows=>rows.filter(r=>r.kind==='ball').map(r=>r.color).sort();
    assert.deepEqual(atoms(from),atoms(to));
    assert.equal(atoms(from).length,2*(h+o));
    assert.equal(from.filter(r=>r.kind==='line').length,h+2*o);
    assert.equal(to.filter(r=>r.kind==='line').length,h+2*o);
    assert.equal(read('reaction',.5,h,o)['ΣO'],2*o);
  }
});

test('dense anatomical cuts weld duplicated seams but keep sub-pixel wall layers separate',()=>{
  const T=require('three');
  const source=require('node:fs').readFileSync(require.resolve('../lab23-webgl.js'),'utf8');
  const trace=new Function('T',source.slice(source.indexOf('function tracePlane('),source.indexOf('export function create('))+';return tracePlane')(T);
  const block=new T.BoxGeometry(2,2,2).toNonIndexed();
  const outer=block.attributes.position.array;
  const inner=outer.map(v=>v*(1-1e-7));
  const vertices=new T.BufferAttribute(new Float32Array([...outer,...inner]),3);
  const transform=new T.Matrix4().makeRotationY(.13);
  for(const angle of [.02,.46,1.23]){
    const n=new T.Vector3(Math.cos(angle),Math.sin(angle),0);
    const rings=trace(vertices,null,transform,n,0,1e-6,true);
    assert.equal(rings.length,2);
    const areas=rings.map(r=>Math.abs(T.ShapeUtils.area(r)));
    assert.ok(areas[0]>areas[1]&&areas[0]-areas[1]<2e-6);
  }
});

test('hydrostatic display rows are independent of single-value apparatus state',()=>{
  for(const [id,param,channel,expected] of [['pressure',4,'Δp',39.24],['buoyancy',700,'V↓/V',70]]){
    const model=models.find(m=>m.id===id);
    const apparatus={...model,instrument:value=>({value})};
    assert.deepEqual(apparatus.instrument(param),{value:param});
    for(const phase of [0,.5,1]){
      const values=Object.fromEntries(apparatus.readouts(phase,param));
      near(values[channel],expected);
    }
  }
});
