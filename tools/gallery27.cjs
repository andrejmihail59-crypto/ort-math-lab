'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
for(const name of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[name];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab-sections-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
const folder=process.env.AG23_SHOTS||dir;
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const errors=[];
    fs.mkdirSync(folder,{recursive:true});
    const width=Number(process.env.WIDTH||410);
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:960},deviceScaleFactor:1});
    page.setDefaultTimeout(45000);
    page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)});
    page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,120))});
    await page.addInitScript(l=>localStorage.setItem('agartuu_language_v16',l),width>820?'ru':'ky');
    const catalogue=require('../lab23-models').filter(m=>!process.env.IDS||process.env.IDS.split(',').includes(m.id));
    await page.goto(base+'/lab23.html#'+catalogue[0].id);
    for(const model of catalogue){
      await page.evaluate(id=>{location.hash=id},model.id);
      await page.waitForFunction(id=>document.querySelector('#models23').value===id,model.id);
      const scene=page.locator('#scene[data-renderer=webgl]');
      await scene.waitFor();
      if(model.atlasParts)await page.locator('#scene[data-anatomy=glb]').waitFor();
      const name=path.join(folder,model.subject+'-'+model.id);

      if(model.id==='globe')await page.locator('#scene[data-map=natural-earth]').waitFor();
      await scene.evaluate(el=>{el.blur();el.scrollIntoView({block:'center',behavior:'instant'})});
      await page.waitForTimeout(260);
      await scene.screenshot({path:name+'.png'});
      if(process.env.DETAIL28==='1'&&['atom','isotope'].includes(model.id)){
        const modes=page.locator('.modes25');
        const input=page.locator('#variables input').first();
        await modes.getByRole('button',{name:/^(Бөлүү|Разобрать)$/}).click();
        await page.locator('#scene[data-spread="1"]').waitFor();
        for(const value of model.id==='atom'?[8,1,11,18]:[12,13,14]){
          await input.fill(String(value));
          await scene.evaluate(c=>c.scrollIntoView({block:'center',behavior:'instant'}));
          await scene.screenshot({path:name+'-slots'+value+'.png'});
        }
      }
      if(process.env.DETAIL28==='1'&&model.id==='net'){
        for(const [angle,view] of [[0,'open'],[65,'fold'],[90,'closed']]){
          const hinge=page.locator('#variables input').nth(1);
          await hinge.fill(String(angle));
          assert.equal(await hinge.inputValue(),String(angle));
          await page.waitForTimeout(160);
          await scene.screenshot({path:name+'-'+view+'.png'});
        }
      }
      if(process.env.DETAIL28==='1'&&['newton','pendulum','spring'].includes(model.id)){
        const cart=model.id==='newton',spring=model.id==='spring';
        const panel=page.locator('.lab-measure28');
        const play=page.locator('#controls button').first();
        const reset=page.locator('#controls button').nth(3);
        const inputs=page.locator('#variables input');
        const read=()=>panel.innerText();
        await panel.waitFor();
        assert.equal(await panel.evaluate(el=>el.scrollWidth-el.clientWidth),0);
        const initial=await read();
        await page.locator('.stage').screenshot({path:name+'-instrument.png'});
        await inputs.first().fill(cart?'16':'4');
        if(cart)await inputs.nth(1).fill('1');
        if(spring){
          assert.match(await read(),/mg = 39[,.]24 N/);
          await inputs.nth(1).fill('40');
          assert.match(await read(),/Fₛ = 59[,.]24 N/);
        }
        assert.match(await read(),spring?/T = 1[,.]99 s/:cart?/a = 16 m/:/T ≈ 4[,.]01 s/);
        const changed=await read();
        await play.click();
        // Pause on the first changed frame, before a one-second run can finish
        // while the browser driver is waiting to send a second command.
        await page.waitForFunction(value=>{
          if(document.querySelector('.lab-measure28').innerText===value)return false;
          document.querySelector('#controls button').click();
          return true;
        },changed);
        assert.match(await play.innerText(),/^(Иштетүү|Запустить)$/);
        const paused=await read();
        await page.waitForTimeout(130);
        assert.equal(await read(),paused);
        await play.click();
        if(cart){
          await page.waitForFunction(()=>document.querySelector('.lab-measure28').innerText.includes('s = 8 m'));
          assert.match(await read(),/v = 16 m/);
        }else{
          await page.waitForFunction(prefix=>document.querySelector('.lab-measure28').innerText.includes(prefix),spring?'x = -':'θ = -');
          await play.evaluate(b=>b.click());
        }
        await page.locator('.stage').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.locator('.stage').screenshot({path:name+'-running.png'});
        await reset.click();
        assert.equal(await read(),initial);
      }
      if(process.env.DETAIL28==='1'&&['pressure','buoyancy'].includes(model.id)){
        const parts=page.locator('#parts button');
        assert.equal(await parts.count(),4);
        for(const edge of ['min','max']){
          await page.locator('#variables input').first().fill(String(model.vars[0][edge]));
          await scene.evaluate(c=>c.scrollIntoView({block:'center',behavior:'instant'}));
          await scene.screenshot({path:name+'-'+edge+'.png'});
        }
        await parts.last().click();
        assert.match(await page.locator('#explain').innerText(),/Манометр|Тең салмак|Равновесие/);
      }
      if(process.env.DETAIL28==='1'&&['mirror','refraction'].includes(model.id)){
        const parts=page.locator('#parts button');
        assert.equal(await parts.count(),4);
        for(const angle of [5,85]){
          await page.locator('#variables input').first().fill(String(angle));
          if(model.id==='refraction')await page.locator('#variables input').nth(1).fill(angle===5?'2':'1');
          await scene.evaluate(c=>c.scrollIntoView({block:'center',behavior:'instant'}));
          await scene.screenshot({path:name+'-angle'+angle+'.png'});
        }
        await parts.last().click();
        assert.match(await page.locator('#explain').innerText(),/Чагылган нур|Сынган нур|Отражённый луч|Преломлённый луч/);
      }
      if(process.env.CUT29==='1'&&model.sectionable){
        async function sections(prefix){
          const panel=page.locator('.slice26'),buttons=panel.locator('button');
          const frame=async view=>{
            await scene.evaluate(c=>{c.blur();c.scrollIntoView({block:'center',behavior:'instant'})});
            await scene.screenshot({path:prefix+'-'+view+'.png'});
          };
          const click=locator=>locator.evaluate(b=>b.click());
          if(!await panel.evaluate(el=>el.open))await click(panel.locator('summary'));
          const position=page.locator('.study26 input').first();
          for(const [i,deg] of [[0,0],[2,45],[1,90]]){
            await click(buttons.nth(i));
            assert.equal(await panel.locator('input').first().inputValue(),String(deg));
            if(['brain','lungs','cell','heart'].includes(model.id))console.log('CAPS',model.id,deg,await scene.getAttribute('data-cut-faces'));
            await frame('plane'+deg);
          }
          await panel.locator('input').first().fill('32');
          await position.fill('0.15');
          await frame('shift');
          await click(buttons.nth(3));
          await frame('split');
          await click(buttons.nth(5));
          await frame('second');
          await click(buttons.nth(4));
          const front=panel.locator('[data-normal],[data-stem]');
          if(await front.count())await click(front);
          await scene.dispatchEvent('wheel',{ctrlKey:true,deltaY:-150});
          await frame('inside');
          await click(buttons.last());
          assert.equal(await position.inputValue(),'1');
          await click(page.locator('#controls button').nth(3));
          await frame('joined');
        }
        await sections(name);
        if(model.specimen){
          const parts=page.locator('#parts button');
          assert.equal(await parts.count(),11);
          for(const [index,tag] of [[8,'lysosomes'],[9,'centrioles'],[10,'nucleus']]){
            await parts.nth(index).evaluate(b=>b.click());
            await scene.screenshot({path:name+'-'+tag+'.png'});
          }
          await parts.nth(10).evaluate(b=>b.click());
          const modes=page.locator('.modes25');
          await modes.getByRole('button',{name:/^(Бөлүү|Разобрать)$/}).click();
          await page.locator('#scene[data-spread="1"]').waitFor();
          await scene.evaluate(c=>c.scrollIntoView({block:'center',behavior:'instant'}));
          await scene.screenshot({path:name+'-organelles.png'});
          await page.locator('[data-specimen=plantCell]').click();
          await sections(name+'-leaf');
        }
      }
      const spherical=['sphere','section'].includes(model.id);
      if(process.env.DETAIL28==='1'&&(spherical||['prism','pyramid','cone','cylinder'].includes(model.id))){
        const frame=async view=>{
          await scene.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
          await scene.screenshot({path:name+'-'+view+'.png'});
        };
        if(spherical){
          const r=page.locator('#variables input').first();
          await r.fill('5');
          assert.match(await page.locator('#variables').innerText(),/r = 5/);
          if(model.id==='section')await page.locator('#variables input').nth(1).fill('60');
          await frame('radius');
        }else{
          const modes=page.locator('.modes25');
          await modes.getByRole('button',{name:/^(Бөлүү|Разобрать)$/}).click();
          await page.waitForTimeout(1100);
          await frame('net');
        }
        const panel=page.locator('.slice26');
        if(!await panel.evaluate(el=>el.open))await panel.locator('summary').click();
        await panel.locator('button').nth(2).click();
        if(spherical){
          const position=page.locator('.study26 input').first();
          for(const value of ['-0.6','0.6']){
            await position.fill(value);
            const label=(await panel.locator('output').innerText()).replaceAll(',','.');
            assert.match(label,/d ≈ 3 · ρ ≈ 4 · S ≈ 50[.]27/);
          }
          await frame('offset');
        }
        await panel.getByRole('button',{name:/Тең көлөм|Равные объёмы/}).click();
        const out=await panel.locator('output').innerText();
        const v=out.split(/V[₁₂] ≈ /).slice(1).map(x=>x.split(' ')[0]);
        assert.equal(v.length,2,out);assert.equal(v[0],v[1],out);
        await frame('cut');
        await panel.locator('[data-normal]').click();
        await frame('normal');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),model.id);
      console.log('PASS',model.id);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
  .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
