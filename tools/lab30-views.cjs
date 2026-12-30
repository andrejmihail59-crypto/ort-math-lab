'use strict';
// Local, isolated rendering. No network service or question API is exercised.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[key];
const folder=process.env.AG23_SHOTS, width=Number(process.env.WIDTH);
assert(folder&&[390,820,1440].includes(width));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab30-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
const models=require('../lab23-models');
const ids=process.env.IDS?.split(',');
const cuts=process.argv.includes('--cuts');
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({serviceWorkers:'block',viewport:{width,height:960},hasTouch:width<1000});
  const errors=[],stats=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  fs.mkdirSync(folder,{recursive:true});
  await page.addInitScript(l=>localStorage.setItem('agartuu_language_v16',l),width>820?'ru':'ky');
  const rows=models.filter(m=>!ids||ids.includes(m.id));
  await page.goto('http://127.0.0.1:'+server.address().port+'/lab23.html#'+rows[0].id);
  const scene=page.locator('#scene[data-renderer=webgl]'),panel=page.locator('.slice26');
  for(const m of rows){
   if(cuts&&!m.sectionable)continue;
   await page.evaluate(id=>{location.hash=id},m.id);
   await page.waitForFunction(id=>document.querySelector('#models23').value===id,m.id);
   await scene.waitFor();
   if(m.atlasParts)await page.locator('#scene[data-anatomy=glb]').waitFor();
   if(m.id==='globe')await page.locator('#scene[data-map=natural-earth]').waitFor();
   const shot=async (id,view='')=>{
    await scene.evaluate(el=>{el.blur();el.scrollIntoView({block:'center',behavior:'instant'})});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await scene.screenshot({path:path.join(folder,m.subject+'-'+id+view+'.png')});
    const info=await scene.evaluate(el=>({calls:+el.dataset.calls,triangles:+el.dataset.triangles,faces:+el.dataset.cutFaces||0,
     overflow:document.documentElement.scrollWidth-innerWidth,alive:!el.getContext('webgl2').isContextLost()}));
    console.log(id,view,info.faces,info.calls,info.triangles);
    assert(info.alive&&info.calls>0&&info.triangles>0&&info.overflow<=1,JSON.stringify({id,view,info}));
    stats.push({id,view,...info});assert.deepEqual(errors,[]);
   };
   if(!cuts){await shot(m.id);continue}
   for(const id of m.id==='cell'?['cell','plantCell']:[m.id]){
    if(id==='plantCell'){await page.locator('[data-specimen="plantCell"]').click();await shot(id)}
    await panel.locator('summary').click();
    const buttons=panel.locator('button');
    const click=async i=>buttons.nth(i).evaluate(b=>b.click());
    for(const [i,a] of [[0,0],[2,45],[1,90]]){
      await click(i);
      await panel.locator('[data-normal]').evaluate(b=>b.click());
      await shot(id,'-cut'+a);
    }
    await click(2);
    await panel.locator('[data-azimuth]').fill('32');
    await page.locator('.study26 input').first().fill('0.1');
    await click(5);await click(4);
    await click(3);
    await page.locator('#controls button').nth(2).evaluate(b=>b.click());
    await shot(id,'-apart');
    await panel.locator('[data-macro]').evaluate(b=>b.click());
    await shot(id,'-macro');
    await buttons.last().evaluate(b=>b.click());
    assert.equal(await scene.getAttribute('data-cut-faces'),null);
    await shot(id,'-joined');
   }
  }
  fs.writeFileSync(path.join(folder,'stats.json'),JSON.stringify(stats));
 }finally{await b.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
 .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
