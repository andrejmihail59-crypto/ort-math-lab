'use strict';const test=require('node:test'),assert=require('node:assert/strict'),core=require('../center15-core-server');
const actor=(uid,admin=false)=>({uid,email:uid+'@example.test',verified:true,admin});
test('center isolation, invitations, group permissions and private results',()=>{const s=core.empty(),admin=actor('admin',true),d=actor('director'),t=actor('teacher'),u=actor('student'),v=actor('other'),w=actor('otherteacher');const c=core.apply(s,admin,{action:'create',name:'Test A',slug:'test-a'}).id;const c2=core.apply(s,admin,{action:'create',name:'Test B',slug:'test-b'}).id;function join(by,a,role,centerId=c){core.apply(s,by,{action:'invite',centerId,email:a.email,role});const i=core.list(s,a).invites[0];assert.throws(()=>core.apply(s,actor('wrong'),{action:'accept',inviteId:i.id,name:'Wrong'}),{status:403});core.apply(s,a,{action:'accept',inviteId:i.id,name:a.uid});assert.throws(()=>core.apply(s,a,{action:'accept',inviteId:i.id,name:'Again'}),{status:403})}join(admin,d,'director');join(d,t,'teacher');join(d,w,'teacher');join(d,u,'student');join(admin,v,'student',c2);assert.throws(()=>core.view(s,v,c),{status:403});assert.throws(()=>core.view(s,d,c2),{status:403});assert.throws(()=>core.apply(s,u,{action:'invite',centerId:c,email:'x@example.test',role:'teacher'}),{status:403});core.apply(s,d,{action:'group',centerId:c,name:'G1',teacher:t.uid});const g=core.view(s,d,c).groups[0].id;core.apply(s,d,{action:'enroll',centerId:c,groupId:g,uid:u.uid});const grade={action:'grade',centerId:c,groupId:g,uid:u.uid,day:'2026-12-09',subject:'Math',max:100,score:80};assert.throws(()=>core.apply(s,u,grade),{status:403});assert.throws(()=>core.apply(s,w,grade),{status:403});core.apply(s,t,grade);assert.equal(core.view(s,u,c).grades[0].score,80);assert.equal(core.view(s,w,c).grades.length,0);core.apply(s,d,{action:'payment',centerId:c,uid:u.uid,day:'2026-12-09',amount:500,note:'demo'});assert.equal(core.view(s,t,c).payments.length,0);assert.equal(core.view(s,u,c).payments.length,1);assert.throws(()=>core.apply(s,t,{action:'payment',centerId:c,uid:u.uid,day:'2026-12-09',amount:500,note:'demo'}),{status:403});core.apply(s,t,{action:'attendance',centerId:c,groupId:g,uid:u.uid,day:'2026-12-09',status:'present'});assert.equal(core.view(s,u,c).attendance[0].status,'present');const sch={action:'schedule',centerId:c,groupId:g,day:'2026-12-09',start:'09:00',end:'10:00',subject:'Math'};core.apply(s,d,sch);assert.throws(()=>core.apply(s,d,sch));assert.throws(()=>core.apply(s,d,{...sch,day:'2026-02-31'}));core.apply(s,t,{action:'assignment',centerId:c,groupId:g,title:'Exercise',text:'Solve 2x=4',due:'2026-12-10'});assert.equal(core.view(s,u,c).assignments.length,1);const aid=core.view(s,u,c).assignments[0].id;core.apply(s,u,{action:'submit',centerId:c,assignmentId:aid,text:'x=2'});const sub=core.view(s,t,c).submissions[0];assert.equal(core.view(s,w,c).submissions.length,0);assert.throws(()=>core.apply(s,w,{action:'feedback',centerId:c,submissionId:sub.id,text:'x'}),{status:403});core.apply(s,t,{action:'feedback',centerId:c,submissionId:sub.id,text:'Correct'});assert.equal(core.view(s,u,c).submissions[0].feedback,'Correct');assert.throws(()=>core.list(s,{uid:'x',email:'x@example.test',verified:false}),{status:401})});
test('subject bank: eight subjects and unique question texts, valid answers',()=>{const vm=require('node:vm'),fs=require('node:fs'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../subject15-bank.js'),'utf8'),ctx);const bank=ctx.window.ORT15_SUBJECTS;assert.equal(Object.keys(bank).length,8);const rows=Object.values(bank).flatMap(x=>x.rows);assert.equal(rows.length,660);assert.equal(new Set(rows.map(x=>x[1])).size,rows.length);for(const q of rows){assert.equal(q[2].length,4);assert.equal(new Set(q[2]).size,4);assert.ok(Number.isInteger(q[3])&&q[3]>=0&&q[3]<4)}});

test('center HTTP routes derive administrative authority from the verified account',async t=>{
 const express=require('express');
 const fs=require('node:fs/promises');
 const os=require('node:os');
 const path=require('node:path');
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-center-audit-'));
 const env={ORT15_ENABLE:'1',ORT_DATA_DIR:root,ORT_ADMIN_EMAIL:'owner@example.invalid',ORT_ADMIN_UID:'verified-owner',
  DATABASE_URL:undefined,RENDER:undefined};
 const previous=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
 const set=(values)=>{for(const [key,value] of Object.entries(values)){
  if(value===undefined)delete process.env[key];else process.env[key]=value;
 }};
 set(env);
 t.after(async()=>{set(previous);await fs.rm(root,{recursive:true,force:true});});
 const app=express();
 const owner={email:env.ORT_ADMIN_EMAIL,user:{firebaseUid:env.ORT_ADMIN_UID,verified:true,adminGranted:true}};
 const learner={email:'learner@example.invalid',user:{firebaseUid:'learner',verified:true}};
 app.locals.ortGetAccount=async req=>req.get('X-Fixture-Account')==='owner'?owner:
  req.get('X-Fixture-Account')==='learner'?learner:null;
 require('../center15-server')(app,express);
 const server=await new Promise(resolve=>{const listener=app.listen(0,'127.0.0.1',()=>resolve(listener));});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port;
 const request=(route,who,data)=>fetch(base+'/api/v15/'+route,{
  headers:{'X-Fixture-Account':who,...(data&&{'Content-Type':'application/json'})},
  ...(data&&{method:'POST',body:JSON.stringify(data)})
 });
 assert.equal((await request('centers','guest')).status,401);
 const created=await request('action','owner',{action:'create',name:'Fixture center',slug:'fixture-center'});
 assert.equal(created.status,200);
 const {id}=await created.json();
 assert.equal((await request('centers','owner')).status,200);
 assert.deepEqual((await (await request('centers','learner')).json()).centers,[]);
 assert.equal((await request('centers/'+id,'learner')).status,403);
 assert.equal((await request('action','learner',{action:'create',name:'Another center',slug:'another'})).status,403);
});
