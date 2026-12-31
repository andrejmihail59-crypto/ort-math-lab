'use strict';
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lesson25-'));
for(const key of ['RENDER','DATABASE_URL','ORT_HTTPS'])delete process.env[key];
process.env.ORT_DATA_DIR=dir;
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({
  'teacher@example.invalid':{role:'teacher',verified:true,firebaseUid:'teacher',profile16:{language:'ru'}}
}));
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Date.now()/1000+3600});
const {server,io}=require('../server');
async function check(engine,opts){
  const browser=await engine.launch(opts);
  const base='http://127.0.0.1:'+server.address().port;
  const folder=process.env.AG23_SHOTS;
  const errors=[];
  const create=async(width)=>{
    const p=await browser.newPage({serviceWorkers:'block',viewport:{width,height:900}});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(16000);
    await p.addInitScript(()=>localStorage.setItem('agartuu_language_v16','ru'));
    return p;
  };
  if(folder)fs.mkdirSync(folder,{recursive:true});
  const teacher=await create(1440),student=await create(390);
  const shot=async(p,id)=>{
    if(folder)await p.screenshot({path:path.join(folder,id+'.png')});
    assert(await p.evaluate(()=>document.querySelector('#board25').scrollWidth<=innerWidth+1),id);
  };
  try{
    const me=await (await teacher.request.post(base+'/api/account/firebase',{data:{idToken:'teacher'}})).json();
    assert.equal(me.role,'teacher');
    await teacher.goto(base+'/multiplayer.html');
    await teacher.locator('#conn.ok').waitFor();
    await teacher.locator('[data-v=topic]').click();
    await teacher.waitForFunction(()=>document.querySelector('#topic').options.length>2);
    await teacher.selectOption('#topic',[{index:0},{index:1}]);
    await teacher.locator('#create:enabled').waitFor();
    assert.match(await teacher.locator('#capacity25').innerText(),/· [1-9]/);
    await teacher.locator('#create').click();
    await teacher.locator('#s-lobby').waitFor();
    const code=await teacher.locator('#code').innerText();
    await student.goto(base+'/join.html');
    await student.fill('#code',code);await student.fill('#name','Тест');
    await student.click('#join');
    await teacher.locator('#start:enabled').waitFor();
    assert.equal(await student.evaluate(code=>new Promise(resolve=>socket.emit('host:lesson25',{code,board:{items:[]}},resolve)),code),false);
    await teacher.locator('.nexus-top-actions').getByText('Smart Board').click();
    await teacher.locator('#board25 nav select').last().selectOption('triangle25');
    await teacher.locator('#scene[data-renderer]').waitFor();
    const paper=teacher.locator('#board25 .layout25 > svg');
    await paper.scrollIntoViewIfNeeded();
    const box=await paper.boundingBox();
    const draw=async(x,y,x2,y2)=>{
      await teacher.mouse.move(box.x+x*box.width,box.y+y*box.height);
      await teacher.mouse.down();await teacher.mouse.move(box.x+x2*box.width,box.y+y2*box.height,{steps:8});await teacher.mouse.up();
    };
    const tool=teacher.locator('#board25 nav select').first();
    await tool.selectOption('laser');
    await draw(.1,.1,.4,.5);
    await teacher.locator('#board25 .pointer26').waitFor({state:'attached'});
    await teacher.locator('#board25 .pointer26').waitFor({state:'detached'});
    await tool.selectOption('line');
    await draw(.2,.72,.8,.72);await draw(.8,.72,.38,.23);await draw(.38,.23,.2,.72);
    await tool.selectOption('formula');
    await teacher.fill('#board25 nav input:not([type=checkbox])','S = a h / 2');
    await draw(.3,.86,.3,.86);
    await teacher.locator('#board25 nav button').first().click();
    assert.equal(await paper.locator(':scope > g').count(),3);
    await teacher.locator('#board25 nav button').nth(1).click();
    await teacher.locator('#board25 header button').nth(2).click();
    await teacher.locator('#board25 header button').nth(4).click();
    await student.locator('#board25 [inert] #scene[data-renderer]').waitFor();
    await shot(teacher,'board-teacher');await shot(student,'board-mobile');
    await teacher.locator('#board25 nav input[type=checkbox]').first().check();
    await student.locator('#board25 .lab23:not([inert]) #scene').waitFor();
    await teacher.locator('#board25 nav input[type=checkbox]').last().check();
    await teacher.waitForTimeout(550);
    const extra=await create(600);
    await extra.goto(base+'/join.html');
    await extra.locator('#conn.ok').waitFor();
    assert.equal(await extra.evaluate(code=>new Promise(resolve=>socket.emit('player:join',{code,name:'Late'},r=>resolve(r.ok))),code),false);
    await extra.close();
    await student.reload();
    await student.locator('#board25 #scene[data-renderer]').waitFor();
    assert.equal(await student.locator('#board25 .layout25 > svg > g').count(),4);
    await teacher.locator('#board25 header button').last().click();
    await student.locator('#board25').waitFor({state:'hidden'});
    await teacher.locator('#start').click();
    await student.locator('#s-q').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS Smart Board and mobile lesson, role enforcement, drawing, undo, formula, exploration, reconnect and test transition',engine.name());
  }catch(e){
    console.error((await teacher.locator('body').innerText()).slice(-410),(await student.locator('body').innerText()).slice(-120));
    throw e;
  }finally{await browser.close()}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    await check(chromium,{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
    if(process.env.AGARTUU_WEBKIT==='1')await check(webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{});
  }finally{await new Promise(resolve=>io.close(resolve));fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
