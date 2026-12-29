'use strict';
// Run after gallery27.cjs on both revisions with AG23_SHOTS=<root>/<side>/<width>.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const models=require('../lab23-models');
const audit=new Map(fs.readFileSync(path.join(__dirname,'../docs/scene-audit28.md'),'utf8')
  .split('\n').filter(line=>line.startsWith('| ')).map(line=>{
    const [,id,title,note,status]=line.split('|').map(v=>v.trim());
    return [id,{title,note,status}];
  }));
const root=process.argv[2],sizes=[390,820,1440];
async function build(embed){
  assert.equal(models.length,76);
  const entries=[];
  async function picture(url){
    const file=path.join(root,url),img=sharp(file);
    const {width,height}=await img.metadata();
    assert(width>100&&height>80,url);
    if(!embed)return url;
    const thumb=await img.resize({width:760,withoutEnlargement:true}).webp({quality:85}).toBuffer();
    return 'data:image/webp;base64,'+thumb.toString('base64');
  }
  for(const {id,subject} of models){
    const {title,note,status}=audit.get(id);
    assert(title&&note&&status,id);
    const stage=/^28(?:A[DHKQSX]|BB)/u.test(status)?'changed':status.includes('В очереди')?'pending':'prior';
    const shots={};
    for(const w of sizes){
      const name=subject+'-'+id;
      const pair=[await picture('before/'+w+'/'+name+'.png'),await picture('after/'+w+'/'+name+'.png')];
      if(['pyramid','prism','cylinder','cone'].includes(id))for(const view of ['net','cut','normal'])
        pair.push(await picture('after/'+w+'/'+name+'-'+view+'.png'));
      if(['newton','pendulum','spring'].includes(id))for(const view of ['instrument','running'])
        pair.push(await picture('after/'+w+'/'+name+'-'+view+'.png'));
      if(id==='net')for(const view of ['open','fold','closed'])pair.push(await picture('after/'+w+'/'+name+'-'+view+'.png'));
      if(id==='sphere'||id==='section')for(const view of ['radius','offset','cut','normal'])
        pair.push(await picture('after/'+w+'/'+name+'-'+view+'.png'));
      shots[w]=pair;
    }
    entries.push({id,title,note,status,stage,shots});
  }
  const html=fs.readFileSync(path.join(__dirname,'compare28.html'),'utf8')
    .replace('/* DATA */',()=>JSON.stringify(entries).replaceAll('<','\\u003c'));
  fs.writeFileSync(path.join(root,embed?'gallery.html':'index.html'),html);
}
build(false).then(()=>build(true)).catch(e=>{console.error(e);process.exitCode=1});
