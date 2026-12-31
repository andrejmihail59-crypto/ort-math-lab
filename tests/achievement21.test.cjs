'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const sharp=require('sharp');
const jsQR=require('jsqr');
const {tier,issue,design,render}=require('../achievement21-server');

const full={id:'synthetic-official',mode:'full',total:150,correct:134,score:216,maximum:245,date:'2026-12-15T08:00:00Z',
  language:'ky',breakdown:[...'ABCDE'].map((section,index)=>({section,total:30,answered:30,correct:index===4?26:27}))};

test('achievement levels use exact integer threshold comparisons',()=>{
  for(const [correct,level] of [[0,'STARTER'],[49,'STARTER'],[50,'BRONZE'],[64,'BRONZE'],[65,'SILVER'],[79,'SILVER'],
    [80,'GOLD'],[89,'GOLD'],[90,'DIAMOND'],[100,'DIAMOND']]) assert.equal(tier(correct,100),level);
  assert.equal(tier(134,150),'GOLD');
  assert.equal(tier(135,150),'DIAMOND');
  assert.equal(tier(97,150),'BRONZE');
  assert.equal(tier(98,150),'SILVER');
  assert.equal(tier(151,150),null);
  assert.equal(issue({...full,mode:'mathematics'},'Сыноо'),null);
  assert.equal(issue({...full,breakdown:full.breakdown.slice(1)},'Сыноо'),null);
  assert.equal(issue({...full,correct:0,score:0,
    breakdown:full.breakdown.map(row=>({...row,correct:0,answered:0}))},'Сыноо'),null);
  assert.equal(issue({...full,correct:135},'Сыноо'),null);
});

test('PDF, PNG and story render the same immutable award and the QR decodes',async()=>{
  const award=issue(full,'Өмүрбек Үсөн уулу <сынамык>');
  const url='https://example.invalid/achievement21.html?id='+award.id;
  assert.match(design(award,'ky',url),/Өмүрбек Үсөн уулу &lt;сынамык&gt;/u);
  assert.doesNotMatch(design(award,'ru',url,{anonymous:true}),/Өмүрбек/u);
  const png=(await render(award,'ky',url,'png',false)).content;
  assert.deepEqual(await sharp(png).metadata().then(x=>[x.width,x.height]),[3508,2480]);
  const qr=await sharp(png).extract({left:1460,top:1780,width:600,height:350}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(jsQR(new Uint8ClampedArray(qr.data),qr.info.width,qr.info.height)?.data,url);
  const story=(await render(award,'ru',url,'story',true)).content;
  assert.deepEqual(await sharp(story).metadata().then(x=>[x.width,x.height]),[1080,1920]);
  const pdf=(await render(award,'ru',url,'pdf',true)).content;
  assert.match(pdf.subarray(0,9).toString(),/^%PDF-1\.4/);
  assert.match(pdf.toString('latin1'),/MediaBox \[0 0 841\.89 595\.28\]/);
});
