'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function checkReading(page,base,language,folder) {
  await page.goto(base+'/ort-platform.html#setup');
  await page.locator('#ptMain .ag-exam-mode').first().waitFor();
  await page.evaluate(language=>{
    const pool=language==='ky'?window.ORT_BANK_V7:window.ORT_RU72;
    const items=['map-010','map-009','bell-009'].map(key=>pool.find(r=>r.id==='ort26-'+key+'-'+language));
    const started=Date.now();
    const draft={items,answers:[null,null,null],flags:[],index:0,seconds:3600,
      deadline:started+3600000,mode:'quick',language,started};
    localStorage.setItem(window.ORT_PROFILE12.key('ort_platform_6_state'),JSON.stringify({bankVersion:7,draft}));
    location.hash='resume';
  },language);
  await page.reload();
  const width=page.viewportSize().width;
  const panel=page.locator('.ag-reading-text');
  const links=page.locator('.ag-reading-refs button');
  const toggle=page.locator('.readSwitch25');
  const gotoQuestion=async()=>{
    if(!await links.first().isVisible() && await toggle.isVisible())await toggle.click();
    await links.first().waitFor();
  };
  async function capture(name){
    await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(folder)await page.screenshot({path:path.join(folder,'reading-'+language+'-'+width+'-'+name+'.png'),animations:'disabled'});
  }
  await panel.waitFor();
  const ky=language==='ky';
  assert.equal(await panel.locator('[data-line]').count(),ky?107:105);
  assert.deepEqual((await panel.locator('.ag-reading-line > span:first-child').allTextContents()).filter(Boolean).slice(0,3),['5','10','15']);
  await page.locator('.ag-reading-toggle').click();
  assert.equal(await panel.locator('[data-line]').count(),0);
  await gotoQuestion();
  assert.equal(await links.count(),2);
  await capture('question');
  for(const [i,[first,last]] of (ky?[[42,49],[105,107]]:[[42,50],[103,105]]).entries()){
    await gotoQuestion();
    await links.nth(i).click();
    await panel.waitFor();
    assert.deepEqual(await panel.locator('.ag-cited-line').evaluateAll(rows=>rows.map(x=>+x.dataset.line)),
      Array.from({length:last-first+1},(_,k)=>k+first));
    assert(await panel.evaluate(el=>{
      const a=el.querySelector('.ag-cited-line').getBoundingClientRect(),b=el.getBoundingClientRect();
      return a.top>=b.top-2&&a.top<b.bottom;
    }));
    await capture('range'+i);
  }
  for(const [i,count,line] of [[1,1,ky?20:19],[2,2,ky?138:126]]){
    await page.locator('[data-jump="'+i+'"]').evaluate(b=>b.click());
    await gotoQuestion();
    assert.equal(await links.count(),count);
    await links.last().click();
    assert.equal(await panel.locator('.ag-cited-line').first().getAttribute('data-line'),String(line));
    if(i===1)assert.match(await panel.locator('.ag-cited-line').innerText(),/тили байланып|лишилась дара речи/u);
    await capture(i===1?'word':'paired');
  }
  console.log('PASS reading references',language,width);
}
module.exports={checkReading};
