'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
for(const name of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[name];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab24-'));
process.env.ORT_DATA_DIR=dir;
const staging=process.argv.includes('--staging');
const {server,io}=staging?{}:require('../server');
const folder=process.env.AG23_SHOTS||dir;
// Compare the deployed editions to this checkout, even when a new batch changes
// the catalogue size. The staging job has only Playwright and Node installed.
const editions={ORT_BANK_V7:[],ORT_RU72:[]};
require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../ort26.js'),'utf8'),{window:editions});
const atlas={AG23_MODELS:require('../lab23-models')};
require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../lab31.js'),'utf8'),atlas);
const expected=Array.from(editions.ORT_BANK_V7,r=>r.canonicalId).sort();
assert(expected.length>=820 && new Set(expected).size===expected.length);
assert.deepEqual(Array.from(editions.ORT_RU72,r=>r.canonicalId).sort(),expected);

async function practice(page,base,language){
  await page.goto(base+'/ort-platform.html#setup');
  await page.locator('#ptMain .ag-exam-mode').first().waitFor();
  // Restore an anonymous local draft in a disposable browser context. Never
  // submit results or upload content to staging.
  const {stems,ids}=await page.evaluate(language=>{
    const source=(language==='ky'?window.ORT_BANK_V7:window.ORT_RU72)
      .filter(row=>String(row.id).startsWith('ort26-'));
    const ids=source.map(r=>r.canonicalId).sort();
    const items=['pair-021','math-021','math-050','math-071','quant-238','grammar-110','quant-291','quant-315','quant-329','quant-353','quant-359','quant-364','quant-380','quant-384','quant-381','quant-418','quant-423','quant-425','quant-428','quant-432','pair-262','grammar-176','complete-060','quant-463','quant-467','quant-471','quant-472','quant-473','quant-475','quant-480','grammar-220','pair-281','complete-081','quant-460','quant-469','quant-486','complete-091'].map(slug=>
      source.find(r=>r.id==='ort26-'+slug+'-'+language));
    const started=Date.now();
    const draft={items,answers:items.map(()=>null),flags:[],index:0,seconds:3600,
      deadline:started+3600000,mode:'quick',language,started};
    localStorage.setItem(window.ORT_PROFILE12.key('ort_platform_6_state'),JSON.stringify({bankVersion:7,draft}));
    location.hash='resume';
    return {stems:items.map(q=>q.question),ids};
  },language);
  assert.deepEqual(ids,expected,'Public practice edition differs from checkout: '+language);
  await page.reload();
  await page.locator('[data-answer]').first().waitFor();
  for(let i=0;i<stems.length;i++){
    await page.locator('[data-jump="'+i+'"]').evaluate(b=>b.click());
    await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
    const prompt=page.locator('.pt-question');
    if(!i)assert.equal((await prompt.innerText()).trim(),stems[i]);
    if(i===1||i===4||i===6||i===7||i===8||i===9||i===11||i===12||i===13||i>=15&&i<=19||i>=23&&i<=29)await page.locator('.pt-workspace svg[role="img"]').first().waitFor();
    if(i===14)assert.equal(await prompt.locator('.katex').count(),3);
    if(i===2||i===3||i===10)await prompt.locator('.katex').first().waitFor();
    assert(await prompt.evaluate(el=>el.scrollWidth<=el.clientWidth+3&&document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+i);
    await page.screenshot({path:path.join(folder,language+'-practice-'+i+'.png'),animations:'disabled'});
  }
}
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const base=staging?'https://agartuu-staging.onrender.com':'http://127.0.0.1:'+server.address().port;
    if(staging){
      const health=await (await fetch(base+'/health')).json();
      assert(health.ok&&health.commit&&health.commit===(process.env.AG31_TARGET_SHA||process.env.GITHUB_SHA),'Unexpected staging revision');
    }
    const errors=[];

    fs.mkdirSync(folder,{recursive:true});
    const part=process.env.AG31_PROOF_PART||'all';
    assert(['all','walk','gallery'].includes(part));
    if(part!=='gallery')for(const mobile of process.env.ATLAS26_MOBILE?[true]:[false,true]){
      const page=await browser.newPage({serviceWorkers:'block',viewport:mobile?{width:390,height:844}:{width:1440,height:1020},hasTouch:mobile,isMobile:mobile});
      page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
      page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,150))});
      await page.addInitScript(language=>localStorage.setItem('agartuu_language_v16',language),mobile?'ky':'ru');
      // Exercise the actual start button before restoring any sample draft.
      const start=require('./start26-check.cjs');
      page.setDefaultTimeout(60000);
      const lang=mobile?'ky':'ru';
      await (await start.setup(page,base,{lang})).click();
      await start.check(page,100,lang,process.env.AG23_SHOTS && 'guest-start-'+lang);
      await page.goto(base+'/lab23.html#cubeSum');
      page.setDefaultTimeout(60000);
      for(const id of (process.env.ATLAS26_IDS||'cubeSum brain heart lungs skeleton cone cylinder pyramid prism circulation digestion visualPath').split(' ')){
        await page.evaluate(id=>{location.hash=id},id);
        await page.waitForFunction(id=>document.querySelector('#models23').value===id,id);
        await page.locator('#scene[data-renderer=webgl]').waitFor();
        if(!['cubeSum','cone','cylinder','pyramid','prism'].includes(id))await page.locator('#scene[data-anatomy=glb]').waitFor();
        await page.waitForTimeout(400);
        const file=path.join(folder,(mobile?'phone-':'pc-')+id);
        async function capture(suffix=''){
          const stage=page.locator('.stage');
          await stage.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
          await page.waitForTimeout(250);
          assert(await page.locator('#scene').evaluate(node=>{
            const r=node.getBoundingClientRect();
            return document.elementFromPoint(r.left+r.width/2,r.top+12)===node;
          }),id+' obscured');
          await stage.screenshot({path:file+suffix+'.png'});
        }
        await capture();
        if(['prism','circulation','cone'].includes(id)){
          assert(await page.locator('#formula math mfrac').count(),id);
          await page.locator('#formula').screenshot({path:file+'-formula.png'});
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
        const btn=page.locator('.modes25 button');
        await btn.nth(3).click();
        await page.waitForTimeout(850);
        await capture('-split');
        await btn.nth(4).click();await page.waitForTimeout(650);
        await page.locator('#parts button').first().click();
        assert.match(await page.locator('#explain').innerText(),/ — /);
        if(!['cubeSum','cone','cylinder','pyramid','prism'].includes(id)){
          const model=require('../lab23-models').find(item=>item.id===id);
          const [ky,ru,latin,locKy,locRu]=atlas.AG31_LANDMARKS(model)[0];
          const description=model.atlasParts[0].split('|')[mobile?0:1].split(' — ').slice(1).join(' — ');
          const location=mobile?locKy:locRu;
          assert(ky&&ru&&latin&&location&&description,id+' missing atlas metadata');
          const sentence=description.replace(/^./u,ch=>ch.toUpperCase()).replace(/\.$/,'');
          assert.equal(await page.locator('#explain').innerText(),
            ky+' · '+ru+' · '+latin+' — '+location+'. '+sentence+'.',id+' '+lang);
        }
        console.log(mobile,id,(await page.locator('#explain').innerText()).slice(0,78));
        await page.locator('#parts button').first().click();
        if(id==='cubeSum'){
          const next=page.locator('.study26 button').last();
          for(let i=0;i<4;i++)await next.click();
          assert.match(await page.locator('#explain').innerText(),/4\/4 .*343$/);
          await page.locator('#variables input').first().fill('5');
          assert.match(await page.locator('#formula').innerText(),/512/);
        }else if(['pyramid','prism'].includes(id)){
          assert.equal(await page.locator('#parts button').count(),5);
          await page.locator('#variables input').first().fill('4');
          await page.locator('.study26 button').last().click();
          assert((await page.locator('#explain').innerText()).includes(id==='pyramid'?'2al':'3ah'));
          await page.waitForTimeout(700);
          await capture('-net');
        }else if(['cone','cylinder'].includes(id)){
          await page.locator('#variables input').first().fill('3');
          await page.locator('.study26 button').last().click();
          const result=await page.locator('#explain').innerText();
          assert(result.includes(id==='cone'?'πrl':'2πrh'));
          await page.waitForTimeout(700);
          await capture('-net');
        }else if(id==='heart'){
          const phase=page.locator('.study26 .cycle27');
          const step=page.locator('.study26 button').filter({hasText:/Следующая фаза|Кийинки фаза/});
          for(const n of [1,2,3,4,5]){
            assert((await phase.innerText()).startsWith(n+'/5'));
            if(n===3)await capture('-ejection');
            await step.click();
          }
          assert((await phase.innerText()).startsWith('1/5'));
          await page.locator('.study26 input').first().fill('0.1');
          await capture('-cut');
          await page.locator('#parts button').nth(4).click();
          await page.locator('.study26 button').first().click();
          await page.locator('.study26 button').nth(1).click();
          await page.locator('#controls button').first().click();
          await page.waitForTimeout(400);
          await page.locator('#controls button').first().click();
        }
      }
      await practice(page,base,mobile?'ky':'ru');
      await require('./reading26-check.cjs').checkReading(page,base,mobile?'ky':'ru',folder);
      await page.close();
    }
    if(staging&&part!=='walk')await gallery(browser,base,folder,errors);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
// Record each lesson independently of the scripted anatomy walkthrough.
// Only public lab views, in a clean guest context. No profile storage or logins.
async function gallery(browser,base,folder,errors){
  const models=require('../lab23-models');
  assert.equal(new Set(models.map(m=>m.id)).size,models.length);
  for(const width of [390,820,1440]){
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:920},isMobile:width<1000,hasTouch:width<1000});
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(language=>localStorage.setItem('agartuu_language_v16',language),width===1440?'ru':'ky');
    await page.goto(base+'/lab23.html#cube');
    const canvas=page.locator('#scene[data-renderer=webgl]');
    await canvas.waitFor();
    const tiles=[],sections=[];
    for(const {id,atlasParts} of models){
      await page.evaluate(id=>{location.hash=id},id);
      await page.waitForFunction(id=>document.querySelector('#models23')?.value===id,id);
      if(atlasParts)await page.locator('#scene[data-anatomy=glb]').waitFor();
      if(['globe','parallelLength','day'].includes(id))await page.locator('#scene[data-map=natural-earth]').waitFor();
      await canvas.evaluate(c=>{
        c.scrollIntoView({block:'center',behavior:'instant'});
        return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
      });
      const dimensions=await canvas.evaluate(c=>[c.clientWidth,c.clientHeight,document.documentElement.scrollWidth-innerWidth]);
      assert(dimensions[0]>100&&dimensions[1]>100,id+' empty viewport');
      console.log('VIEW',width,id,dimensions.join('/'));
      const shot=await canvas.screenshot({path:path.join(folder,'view-'+width+'-'+id+'.png'),animations:'disabled',timeout:30000});
      assert(dimensions[2]<=1,id+' viewport overflow '+width);
      if(width===1440)tiles.push({id,png:shot.toString('base64')});
      if(['cell','earthLayers','plant','heart'].includes(id)){
        const detail=page.locator('.slice26');
        await detail.locator('summary').click();
        const controls=detail.locator('button');
        for(const [n,angle] of [[0,0],[1,90],[2,45]]){
          await controls.nth(n).click();
          if(id==='heart')await canvas.screenshot({path:path.join(folder,'cut-'+angle+'-'+width+'-'+id+'.png'),animations:'disabled'});
          const count=await canvas.evaluate(c=>Number(c.dataset.cutFaces));
          assert(count>0,id+' '+angle+'° section has no closed surfaces');
          console.log('SECTION',width,id,angle,count);
        }
        await controls.nth(3).click();
        const snapshot=async label=>{
          await canvas.evaluate(c=>c.scrollIntoView({block:'center',behavior:'instant'}));
          await page.waitForTimeout(150);
          const png=await canvas.screenshot({path:path.join(folder,label+'-'+width+'-'+id+'.png'),animations:'disabled'});
          if(width===1440)sections.push({id:id+' '+label,png:png.toString('base64')});
        };
        await snapshot('split');
        await controls.nth(4).click();
        await snapshot('low');
        await controls.nth(5).click();
        await snapshot('high');
        if(id!=='plant'){
          await detail.locator('[data-normal]').click();
          await snapshot('normal');
        }
        await page.locator('.study26 input').first().fill('0.05');
        assert(await canvas.evaluate(c=>Number(c.dataset.cutFaces)>0),id+' shifted');
        await controls.last().click();
        assert.equal(await canvas.getAttribute('data-cut-faces'),null);
        if(id==='plant'){
          await detail.locator('[data-stem]').click();
          assert.equal(await canvas.getAttribute('data-cut-faces'),'23');
          assert.match(await detail.locator('output').innerText(),/флоэма/i);
          await snapshot('stem');
          await controls.last().click();
          assert.equal(await canvas.getAttribute('data-cut-faces'),null);
        }
        if(id==='cell'){
          await page.locator('[data-specimen="plantCell"]').click();
          assert.equal(await page.locator('#parts button').count(),9);
          await snapshot('leaf');
          await detail.locator('summary').click();
          await controls.nth(1).click();
          assert(await canvas.evaluate(c=>Number(c.dataset.cutFaces)>=5),'leaf layers');
          await controls.nth(3).click();
          await snapshot('leaf-split');
          await controls.last().click();
          await page.locator('#parts button').nth(7).click();
          assert.match(await page.locator('#explain').innerText(),/тилакоид/i);
          await page.locator('[data-specimen="cell"]').click();
          assert.equal(await page.locator('#parts button').count(),11);
          await page.locator('#parts button').nth(9).click();
          assert.match(await page.locator('#explain').innerText(),/микро(трубоч|түтүкчө)/i);
          await snapshot('centrioles');
          await page.locator('#parts button').nth(9).click();
        }
      }
    }
    await page.close();
    // Public lesson canvases only, captured without credentials. Provide portable
    // proof sheets when reviewers cannot open the full-resolution ZIP inline.
    tiles.push(...sections);
    if(tiles.length){
      const proof=await browser.newPage({javaScriptEnabled:true});
      for(let i=0;i<tiles.length;i+=12){
        const preview=await proof.evaluate(async entries=>{
          const canvas=document.createElement('canvas');
          canvas.width=960;canvas.height=196*Math.ceil(entries.length/4);
          const g=canvas.getContext('2d');
          g.fillStyle='#0b1c30';g.fillRect(0,0,canvas.width,canvas.height);
          g.fillStyle='#c5faf0';g.font='bold 14px sans-serif';
          for(const [n,{id,png}] of entries.entries()){
            const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
            const x=n%4*240,y=Math.floor(n/4)*196;
            const s=Math.min(232/img.width,170/img.height);
            g.drawImage(img,x+120-img.width*s/2,y,img.width*s,img.height*s);
            g.fillText(id,x+9,y+187);
          }
          return [canvas.toDataURL('image/jpeg',.79).split(',')[1],canvas.toDataURL().split(',')[1]];
        },tiles.slice(i,i+12));
        fs.writeFileSync(path.join(folder,'sheet-'+i+'.png'),preview[1],'base64');
        // Machine-readable thumbnail for the public staging report.
        if(process.env.GITHUB_ACTIONS==='true') {
          console.log('::group::Preview '+i);
          for(const fragment of preview[0].match(/.{1,4000}/g))console.log('LAB27-'+i+' '+fragment);
          console.log('::endgroup::');
        }
      }
      await proof.close();
    }
  }
}
async function main(){
  if(!staging)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{await run()}
  finally{
    if(io)await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
