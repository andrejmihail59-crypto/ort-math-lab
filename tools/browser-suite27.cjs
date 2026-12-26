'use strict';
// Keep test output in the normal job log. Only static source locations and error
// classes are allowed in public workflow annotations, never page or request data.
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {join}=require('node:path');
const tests=[
  'browser16','browser-education17','browser-dashboard18','browser-mobile181',
  'browser-learning20','browser-winter21','browser-exam21','browser-subscriptions',
  'browser-checkout22','browser-brand22','browser-journey23','browser-professional24',
  'browser-interactive25','browser-start26','browser-anatomy27','browser-installed23'
];
async function suite(){
for(const name of tests){
  const file=name+'.cjs';
  console.log('Running',file);
  const child=spawn(process.execPath,[join(__dirname,file)],{stdio:['ignore','pipe','pipe']});
  let log='';
  for(const out of ['stdout','stderr']){
    child[out].on('data',data=>{
      process[out].write(data);
      log=(log+data.toString()).slice(-16384);
    });
  }
  const [code]=await once(child,'close');
  if(code===0)continue;
  if(process.env.GITHUB_ACTIONS==='true'){
    const frames=[...log.matchAll(/tools\/(browser[\w-]*|start26-check|reading26-check)\.cjs:(\d+):\d+/g)];
    const location=frames[0];
    const type=log.match(/\b(TimeoutError|AssertionError|ReferenceError|TypeError|SyntaxError|ERR_ASSERTION|Timeout)\b/)?.[0]||'Failure';
    const at=location?'tools/'+location[1]+'.cjs,line='+location[2]:'tools/'+file;
    console.error('::error file='+at+'::'+type+' in '+file);
  }
  process.exitCode=code||1;
  break;
}
}
suite().catch(error=>{console.error(error);process.exitCode=1});
