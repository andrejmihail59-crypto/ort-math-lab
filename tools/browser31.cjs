'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS','ORT_ADMIN_EMAIL'])delete process.env[key];
const dir=process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'ag31-'));
const email='preview@example.invalid',sub='preview31';
const rows=[121,144,138,164,156,179,193].map((score,i)=>({id:'trial'+i,score,maxScore:245,mode:'exam',total:150,correct:Math.floor(score*150/245),completedAt:new Date(Date.now()-(7-i)*86400000).toISOString(),breakdown:[{id:'A',correct:17,total:30}]}));
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({[email]:{role:'student',verified:true,firebaseUid:sub,results:rows,profile16:{name:'Айдана Токтосунова',language:'ky'}}}));
require('../firebase-server').verify=async token=>{assert.equal(token,sub);return {email,sub,exp:Math.floor(Date.now()/1000)+3600}};
const {server,io}=require('../server');
async function run(){
 const base='http://127.0.0.1:'+server.address().port,folder=process.env.SHOTS31;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({serviceWorkers:'block',hasTouch:true});
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',d=>d.accept());
 await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
 const r=await page.request.post(base+'/api/account/firebase',{data:{idToken:sub}});
 assert.ok(r.ok());
 await page.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),(await r.json()).profileId);
 const shot=async name=>{
   await page.waitForTimeout(400);
   const info=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.body.innerText.slice(0,38).replaceAll('\n',' ')]);
   console.log(name,...info);
   if(folder)await page.screenshot({path:path.join(folder,info[0]+'-'+name+'.png'),animations:'disabled'});
   if(info[1]>info[0]+1)errors.push(name+' '+info.join(' '));
 };
 for(const width of (process.env.W31||'390 1440').split(' ').map(Number)){
  await page.setViewportSize({width,height:width>800?960:860});
  for(const [name,url,sel] of [['home','index.html','#dashboard14[aria-busy=false]'],['exam','ort-platform.html#setup','.ag-exam-mode'],['short','ort-platform.html?mode=short#setup','#ptCount'],['subjects','subject15.html','.ag-subject-choice'],['results','index.html#results','.ag18-chart'],['profile','account.html','main'],['lab','lab23.html#heart','#scene[data-anatomy=glb]']]){
    if(process.env.PAGES&&!process.env.PAGES.split(' ').includes(name))continue;
    await page.goto(base+'/'+url,{waitUntil:'domcontentloaded'});
    await page.waitForSelector(sel,{state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    await shot(name);
    if(name==='home'){
      await page.evaluate(()=>localStorage.setItem('ort14_theme','dark'));
      await page.reload();await page.waitForSelector(sel);await shot('dark');
      await page.evaluate(()=>localStorage.setItem('ort14_theme','light'));
    }
    if(name==='short'){
      await page.selectOption('#ptSection','A');
      await page.locator('[data-action=start]').first().click();
      await page.waitForSelector('.ag17-testing');
      await shot('attempt');
    }
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
