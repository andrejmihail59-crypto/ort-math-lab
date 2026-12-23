'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../manifest.webmanifest'),'utf8'));

test('AGARTUU launcher icons preserve install identity and carry properly sized brand variants',async()=>{
  assert.equal(manifest.id,'/');
  assert.equal(manifest.name,'AGARTUU 26.0');
  assert.equal(manifest.short_name,manifest.name);
  for (const icon of manifest.icons) {
    const file=path.join(__dirname,'..',icon.src);
    const {width,height}=await sharp(file).metadata();
    assert.equal(icon.sizes,width+'x'+height);
    const info=await sharp(file).extract({left:0,top:0,width:1,height:1}).ensureAlpha().raw().toBuffer();
    if (icon.purpose==='any') assert.equal(info[3],0);
    else { assert.equal(info[3],255); assert(info[0]<50 && info[1]<70); }
  }
  const ico=fs.readFileSync(path.join(__dirname,'../icons/agartuu-app22.ico'));
  assert.equal(ico.readUInt16LE(4),3);
});
