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
let models=require('../lab23-models');
if(process.argv.includes('--details')){
 const ctx={AG23_MODELS:models};
 require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../studies32'),'utf8'),ctx);
 require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../lab31'),'utf8'),ctx);
 models=ctx.AG31_DETAILS;
}
const ids=process.env.IDS?.split(',');
const explore=process.argv.includes('--explore');
const experiments=process.argv.includes('--experiments');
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
   if(process.argv.includes('--review')){
     const measurements=await scene.evaluate(async (el,cut)=>{
       const gl=el.getContext('webgl2');
       const input=(field,x)=>{field.value=x;field.dispatchEvent(new Event('input',{bubbles:true}))};
       const audit=[];
       const read=tag=>{
         const out=document.querySelector('#formula').textContent;
         if(!out.trim()||/NaN|Infinity|undefined/.test(out)||gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!+el.dataset.calls)throw Error(location.hash+' '+tag+' '+out);
         audit.push([tag,Number(el.dataset.calls),Number(el.dataset.cutFaces||0)]);
       };
       const params=Array.from(document.querySelectorAll('#variables input'));
       const initial=params.map(e=>e.value);
       for(const edge of ['min','max','initial']){
         params.forEach((e,i)=>input(e,edge==='initial'?initial[i]:e[edge]));
         read(edge);
       }
       const clock=document.querySelector('.lab-time30 input');
       if(clock&&clock.getClientRects().length){
         input(clock,430);read('43%');
       }
       if(cut){
         const panel=document.querySelector('.slice26');
         panel.open=true;
         const a=panel.querySelector('input'),b=panel.querySelector('[data-azimuth]'),d=document.querySelector('.study26 input');
         for(const angle of [0,45,90]){input(a,angle);read(angle+'°')}
         input(a,37);input(b,26);input(d,-.1);read('37°/26° −10%');
         input(d,.1);read('37°/26° +10%');
         panel.querySelector('[data-normal]').click();
       }
       return audit;
     },!!m.sectionable);
     if(m.sectionable){
       await shot(m.id,'-oblique');
       await panel.locator('button').last().evaluate(b=>b.click());
       assert.equal(await scene.getAttribute('data-cut-faces'),null);
     }else if(m.moving||measurements.some(r=>r[0]==='43%'))await shot(m.id,'-motion');
     else await shot(m.id);
     stats.at(-1).measurements=measurements;
     fs.writeFileSync(path.join(folder,'stats.json'),JSON.stringify(stats));
     continue;
   }
   if(process.argv.includes('--poster')){await shot(m.id);continue}
   if(process.argv.includes('--sweep')){
     const result=await page.evaluate(async()=>{
       const el=document.querySelector('#scene'),gl=el.getContext('webgl2');
       const inputs=[...document.querySelectorAll('#variables input')];
       const original=inputs.map(e=>e.value);
       const check=async()=>{
         await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
         if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!(+el.dataset.triangles>0))
           throw Error('WebGL: '+location.hash);
         const text=document.querySelector('#formula').textContent;
         if(!text.trim()||/NaN|undefined|Infinity/.test(text))throw Error(location.hash+' '+text);
         return text;
       };
       const start=await check();
       for(const position of ['min','max','initial']){
         inputs.forEach((e,i)=>{
           e.value=position==='initial'?original[i]:e[position];
           e.dispatchEvent(new Event('input',{bubbles:true}));
         });
         await check();
         if(position==='initial'&&inputs.some((e,i)=>e.value!==original[i]))
           throw Error('Restore: '+location.hash);
       }
       return {count:inputs.length,start};
     });
     assert.equal(result.count,m.vars.length,m.id);
     assert.deepEqual(errors,[]);
     stats.push({id:m.id,...result});
     console.log('sweep',m.id,result.count);
     continue;
   }
   if(explore){
     const modes=page.locator('.modes25 button');
     const disassemble=modes.filter({hasText:/^(Бөлүү|Разобрать)$/});
     if(!await disassemble.count())continue;
     await disassemble.evaluate(b=>b.click());
     await page.waitForTimeout(650);
     await shot(m.id,'-pieces');
     await modes.nth(4).evaluate(b=>b.click());
     await page.waitForTimeout(650);
     await shot(m.id,'-built');
     if(m.atlasParts){
       const trail=page.locator('.lab-trail30');
       await trail.locator('button').last().click();
       assert.match(await trail.innerText(),/1 \//);
       assert.equal(await page.locator('#parts [aria-pressed=true]').count(),1);
       await shot(m.id,'-detail');
     }
     continue;
   }
   if(experiments){
     const input=page.locator('.lab-time30 input');
     const visible=await input.isVisible();
     if(m.oneShot)assert.ok(visible,m.id);
     if(visible){
       await input.fill('350');
       assert.equal(await page.locator('.lab-time30 span').textContent(),'35%');
       await shot(m.id,'-motion');
       const run=await input.evaluate(el=>{
         const gl=document.querySelector('#scene').getContext('webgl2'),cost=[];
         for(let k=1;k<=6;k++){
           const start=performance.now();
           el.value=String(k*150);
           el.dispatchEvent(new Event('input',{bubbles:true}));
           const end=performance.now();cost.push(end-start);
         }
         return {submitMs:cost,glError:gl.getError()};
       });
       assert.equal(run.glError,0);
       Object.assign(stats.at(-1),run);
       if(m.oneShot){
         await input.fill('999');
         await page.locator('#controls button').first().click();
         await page.waitForFunction(()=>document.querySelector('.lab-time30 input').value==='1000',null,{timeout:12000});
         await shot(m.id,'-end');
       }
     }
     if(m.readouts||m.motion){
       assert.ok(await page.locator('.lab-measure28').isVisible());
       assert.doesNotMatch(await page.locator('.lab-measure28').textContent(),/NaN|Infinity|undefined/);
       await page.locator('.stage').screenshot({path:path.join(folder,m.subject+'-'+m.id+'-gauge.png')});
     }
     if(m.id==='plant'){
       await panel.locator('summary').click();
       await panel.locator('[data-stem]').evaluate(b=>b.click());
       await shot(m.id,'-stem');
     }
     continue;
   }
   if(m.detail31){
     await shot(m.id);
     await page.locator('.lab-time30 input').fill('365');
     await shot(m.id,'-motion');
     await page.locator('#parts button').first().click();
     assert.ok((await page.locator('#explain').textContent()).includes(m.info31[0][1]));
     await page.locator('#parts button').first().click();
     if(!m.sectionable)continue;
   }
   if(!cuts&&!m.detail31){await shot(m.id);continue}
   for(const id of m.id==='cell'?['cell','plantCell']:[m.id]){
    if(id==='plantCell'){await page.locator('[data-specimen="plantCell"]').click();await shot(id)}
    await panel.locator('summary').click();
    const buttons=panel.locator('button');
    const click=async i=>buttons.nth(i).evaluate(b=>b.click());
    for(const [i,a] of [[0,0],[2,45],[1,90]]){
      await click(i);
      await panel.locator('[data-normal]').evaluate(b=>b.click());
      await shot(id,'-cut'+a);
      if(id==='heart'){
        const toggle=panel.locator('[data-chambers]');
        const count=Number(await scene.getAttribute('data-cut-faces'));
        await toggle.evaluate(b=>b.click());
        await shot(id,'-chambers'+a);
        const walls=Number(await scene.getAttribute('data-cut-faces'));
        assert(walls>0&&walls<count,'intact tissue, separate blood meshes');
        await toggle.evaluate(b=>b.click());
        assert.equal(Number(await scene.getAttribute('data-cut-faces')),count);
      }
    }
    await click(2);
    await panel.locator('[data-azimuth]').fill('32');
    await page.locator('.study26 input').first().fill('0.1');
    await click(5);await panel.locator('[data-normal]').evaluate(b=>b.click());
    await shot(id,'-second');
    await click(4);await panel.locator('[data-normal]').evaluate(b=>b.click());
    await click(3);
    await page.locator('#controls button').nth(2).evaluate(b=>b.click());
    await shot(id,'-apart');
    await panel.locator('[data-half="0"]').fill('-55');
    await panel.locator('[data-half="1"]').fill('70');
    await shot(id,'-turned');
    assert.ok(stats.at(-1).faces>0,id);
    await click(4);await panel.locator('[data-normal]').evaluate(b=>b.click());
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
