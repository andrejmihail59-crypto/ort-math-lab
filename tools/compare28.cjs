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
  for(const {id,subject,sectionable,specimen} of models){
    const {title,note,status}=audit.get(id);
    assert(title&&note&&status,id);
    const stage=/^29/.test(status)||/^28(?:A[DHKQSX]|BB)/u.test(status)?'changed':status.includes('В очереди')?'pending':'prior';
    const shots={},extra=[];
    if(['pyramid','prism','cylinder','cone'].includes(id))extra.push(['net','Развёртка'],['cut','Равные объёмы'],['normal','Вид на срез']);
    if(['newton','pendulum','spring'].includes(id))extra.push(['instrument','Приборы'],['running','Изменение параметров']);
    if(id==='net')extra.push(['open','Развёртка'],['fold','Сгиб 65°'],['closed','Куб']);
    if(id==='sphere'||id==='section')extra.push(['radius','Радиус 5'],['offset','Смещение'],['cut','Равные объёмы'],['normal','Вид на срез']);
    if(['mirror','refraction'].includes(id))extra.push(['angle5','α = 5°'],['angle85','α = 85°']);
    if(id==='pressure'||id==='buoyancy')extra.push(['min',id==='pressure'?'1 m':'100 kg/m³'],['max',id==='pressure'?'6 m':'1000 kg/m³']);
    if(id==='atom'||id==='isotope')for(const v of id==='atom'?[1,8,11,18]:[12,13,14])extra.push(['slots'+v,'Разборка · '+(id==='atom'?'Z':'A')+' = '+v]);
    if(specimen)extra.push(['lysosomes','Лизосомы'],['centrioles','Центриоли'],['nucleus','Ядерная оболочка'],['organelles','Разбор клетки']);
    if(sectionable)for(const prefix of specimen?['','leaf-']:['']){
      for(const [tag,label] of Object.entries({plane0:'0°',plane45:'45°',plane90:'90°',shift:'32° · смещение 0,15',split:'Обе части',second:'Вторая часть',inside:'Приближение',joined:'После сборки'}))
        extra.push([prefix+tag,(prefix?'Клетка листа · ':'')+label]);
    }
    for(const w of sizes){
      const name=subject+'-'+id;
      const pair=[await picture('before/'+w+'/'+name+'.png'),await picture('after/'+w+'/'+name+'.png')];
      for(const [view] of extra)pair.push(await picture('after/'+w+'/'+name+'-'+view+'.png'));
      shots[w]=pair;
    }
    entries.push({id,subject,title,note,status,stage,shots,captions:['До · 2428be2','После · 29',...extra.map(pair=>pair[1])]});
  }
  const html=fs.readFileSync(path.join(__dirname,'compare28.html'),'utf8')
    .replace('/* DATA */',()=>JSON.stringify(entries).replaceAll('<','\\u003c'));
  fs.writeFileSync(path.join(root,embed?'gallery.html':'index.html'),html);
}
build(false).then(()=>build(true)).catch(e=>{console.error(e);process.exitCode=1});
