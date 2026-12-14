'use strict';

const { test }=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const sharp=require('sharp');
const { install,maxBytes,optimize,cropBounds }=require('../avatar21-server');
const { available,expiresAt }=require('../winter21-server');

const image=()=>sharp({create:{width:600,height:400,channels:3,background:'#637d9e'}}).png().toBuffer();

test('winter expires at midnight January 10 in Bishkek',()=>{
  assert.equal(available(Date.parse(expiresAt)-1),true);
  assert.equal(available(Date.parse(expiresAt)),false);
  assert.equal(available(Date.parse(expiresAt)+1),false);
});

test('avatar decoding checks content, applies the crop and strips metadata',async()=>{
  assert.deepEqual(cropBounds(600,400,{x:1,y:0,zoom:2}),{left:400,top:0,width:200,height:200});
  const original=await sharp(await image()).withMetadata({orientation:6}).jpeg().toBuffer();
  await assert.rejects(optimize(original,'image/png'),/IMAGE_INVALID/);
  await assert.rejects(optimize(Buffer.from('<svg/>'),'image/png'));
  const result=await optimize(original,'image/jpeg',{x:1,y:0,zoom:2});
  const info=await sharp(Buffer.from(result.split(',')[1],'base64')).metadata();
  assert.equal(info.format,'webp');
  assert.equal(info.width,200);
  assert.equal(info.height,200);
  assert.equal(info.exif,undefined);
  assert.equal(info.orientation,undefined);
});

test('the upload endpoint enforces the 10 MiB wire limit and account ownership',async t=>{
  const accounts={one:{profile16:{photo:'old-image',name:'Original'}},two:{profile16:{photo:'second-image'}}};
  const app=express();
  install(app,{express,auth:(req,res,next)=>{
    if(req.get('X-Fixture')!=='one') return res.sendStatus(401);
    req.account={email:'one',profileId:'profile-one'};next();
  },route:handler=>(req,res,next)=>Promise.resolve(handler(req,res)).catch(next),limit:(_req,_res,next)=>next(),
  write:(res,_email,operation)=>operation({users:accounts,put:(email,user)=>{accounts[email]=user;}},res)});
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  await new Promise(resolve=>server.once('listening',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/api/account/profile-photo';
  const png=await image();
  const wire=Buffer.alloc(maxBytes,0);
  png.copy(wire);
  const headers={'Content-Type':'image/png','X-Fixture':'one','X-AGARTUU-Profile':'profile-one'};
  const upload=(body,extra={})=>fetch(url,{method:'POST',headers:{...headers,...extra},body});
  assert.equal((await upload(png,{'X-Fixture':'unknown'})).status,401);
  assert.equal((await upload(png,{'X-AGARTUU-Profile':'profile-two'})).status,409);
  let response=await upload(Buffer.alloc(maxBytes+1));
  assert.equal(response.status,413);
  assert.equal((await response.json()).code,'IMAGE_TOO_LARGE');
  response=await upload(wire);
  assert.equal(response.status,200);
  assert.match(accounts.one.profile16.photo,/^data:image\/webp;base64,/);
  assert.equal(accounts.one.profile16.name,'Original');
  assert.equal(accounts.two.profile16.photo,'second-image');
  assert.equal((await fetch(url,{method:'DELETE',headers})).status,200);
  assert.equal(accounts.one.profile16.photo,'');
});
