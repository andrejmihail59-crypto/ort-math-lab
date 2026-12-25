'use strict';

// Audit the open catalogues only. Isolate all runtime state from any accounts
// or imported server exam data in the developer's working directory.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['RENDER','DATABASE_URL','ORT_HTTPS'])delete process.env[key];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'notation26-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
const {teacherRows}=require('../managed-question-bank17-server');

function inspect(rows){
  const format=window.AGARTUU_QUESTION_FORMAT;
  const host=document.createElement('span');
  const counts={rows:rows.length,math:0,fractions:0,roots:0,failures:[]};
  for(const {id,sec,question,columns=[],options,explanation} of rows){
    const fields=[question,...columns,...(sec==='B'?options:[])];
    for(const value of fields.map(format.notation).concat(explanation)){
      if(!value||typeof value!=='string')continue;
      const expected=format.inlineNotation(value).split('\\(').length-1;
      if(!expected)continue;
      format.renderText(host,value);
      const actual=host.querySelectorAll('math').length;
      if(actual!==expected)counts.failures.push({id,actual,expected});
      counts.math+=actual;
      counts.fractions+=host.querySelectorAll('mfrac').length;
      counts.roots+=host.querySelectorAll('msqrt,mroot').length;
    }
  }
  return counts;
}

(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
    await page.goto('http://127.0.0.1:'+server.address().port+'/ort-platform.html#setup');
    await page.locator('#ptMain .ag-exam-mode').first().waitFor();
    for(const lang of ['ky','ru']){
      const rows=teacherRows(null,lang).map(({id,sec,question,columns,options,explanation})=>
        ({id,sec,question,columns:columns||[],options,explanation}));
      const counts=await page.evaluate(inspect,rows);
      console.log(lang,counts);
      assert.deepEqual(counts.failures,[]);
      assert(counts.fractions>0 && counts.roots>0);
    }
  }finally{
    await browser?.close();
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
