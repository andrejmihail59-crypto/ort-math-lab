'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const html=require('node:fs').readFileSync(process.argv[2]);
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const host=require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});
await new Promise(r=>host.listen(0,'127.0.0.1',r));
try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+host.address().port);
 console.log(await p.evaluate(async()=>{
 let views=0;
 for(const row of data){
   group.value=row.group;list();item.value=row.id;sizes();
   if(!size.value||q('h2').textContent!==row.name)throw Error(row.id);
   for(const w in row.widths){
     size.value=w;draw();
     const imgs=Array.from(document.querySelectorAll('main img'));
     if(imgs.length!==row.widths[w].length)throw Error('count');
     await Promise.all(imgs.map(i=>i.decode()));
     if(document.documentElement.scrollWidth>innerWidth+1)throw Error('overflow '+row.id);
     views++;
   }
 }
 return [data.length,views,photos.length];
 }));
 await p.locator('main button').first().click();
 await p.locator('dialog[open] button').click();
 await p.setViewportSize({width:1440,height:960});
 await p.locator('#group').selectOption('Биология');
 await p.locator('#item').selectOption('microKnee');
 await p.locator('#size').selectOption('1440');
 await p.locator('#next').click();
 assert.deepStrictEqual(errors,[]);
}finally{host.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
