const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const folder=process.env.AG23_SHOTS;
 const server=require('node:http').createServer((req,res)=>{
   if(!/^\/[a-zA-Z0-9_/-]+\.(png|html)$/.test(req.url))return res.writeHead(404).end();
   res.setHeader('Content-Type',req.url.endsWith('png')?'image/png':'text/html; charset=utf-8');
   fs.createReadStream(require('node:path').join(folder,req.url)).on('error',()=>res.writeHead(404).end()).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 server.unref();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:800}}),issues=[];
 p.on('pageerror',e=>issues.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/'+process.argv[2]+'.html');
 assert.equal(await p.locator('article').count(),77);
 await p.selectOption('#subject','biology');assert.equal(await p.locator('article').count(),11);
 await p.selectOption('#model','heart');assert.equal(await p.locator('article').count(),1);
 for(const size of [390,820,1440]){
   await p.selectOption('#width',String(size));await p.locator('summary').click();
   await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('article img'),i=>i.decode())));
   await p.locator('article button').nth(1).click();await p.locator('dialog').waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
   await p.keyboard.press('Escape');
 }
 const n=await p.evaluate(async()=>{
   for(let k=0;k<shots.length;k+=10)await Promise.all(shots.slice(k,k+10).map(async f=>{const im=new Image();im.src=f.file;await im.decode()}));
   return shots.length;
 });
 assert.deepEqual(issues,[]);console.log(process.argv[2],n,'decoded');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
