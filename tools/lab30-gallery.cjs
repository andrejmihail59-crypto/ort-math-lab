'use strict';
// Run after lab30-views. Local PNGs only. Never crawl the repository for assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const models=require('../lab23-models');
const root=process.argv[2],small=process.argv.includes('--embed');
assert(root,'usage: node tools/lab30-gallery.cjs SHOT_DIRECTORY [--embed]');
const widths=[390,820,1440],frames=[];
function frame(dir,width,m,suffix,title,required=false){
  const file=[dir,width,m.subject+'-'+m.id+suffix+'.png'].filter(Boolean).join('/');
  if(!fs.existsSync(path.join(root,file))){
    assert(!required,file);return;
  }
  frames.push({file,width,model:m.id==='plantCell'?'cell':m.id,title});
}
for(const m of models){
  for(const w of widths){
    frame('before',w,m,'','Мурун',true);
    frame('after',w,m,'','Кийин',true);
    if(m.sectionable)for(const specimen of m.specimen?[m,m.specimen]:[m]){
      const lab=w===390&&fs.existsSync(path.join(root,'cross','390','stats.json'))?'cross':'cuts';
      const prefix=specimen===m?'':'Жалбырак · ';
      if(m.id==='heart')for(const a of [0,45,90])frame('heart',w,m,'-chambers'+a,'Жүрөк көңдөйлөрү · '+a+'°',true);
      if(specimen!==m)frame(lab,w,specimen,'',prefix+'Клетка');
      for(const [view,title] of Object.entries({cut0:'0°',cut45:'45°',cut90:'90°',second:'II бөлүк',apart:'Эки бөлүк',macro:'×3',joined:'Бириктирүү'})){
        frame(lab,w,specimen,'-'+view,prefix+title,view!=='second');
      }
    }
  }
  for(const [view,title] of Object.entries({gauge:'Өлчөөлөр',motion:'35%',end:'100%',stem:'Сабактын кесилиши'}))
    frame('lessons',390,m,'-'+view,title);
  for(const [view,title] of Object.entries({pieces:'Бөлүктөр',built:'Чогултулган',detail:'Түзүлүш'}))
    frame('assembly',1440,m,'-'+view,title);
}
for(const source of ['atlas-final','atlas-study']){
  const folder=path.join(root,source);
  if(fs.existsSync(folder))for(const file of fs.readdirSync(folder).filter(n=>/^[\w-]+\.png$/.test(n)))
    frames.push({file:source+'/'+file,width:0,model:'atlas',title:file.slice(0,-4).replaceAll('-',' ')});
}
const entries=models.map(m=>({id:m.id,title:m.title.join(' · '),subject:m.subject}));
entries.push({id:'atlas',title:'Анатомиялык атлас · Анатомический атлас',subject:'biology'});
async function main(){
  if(small){
    for(const shot of frames){
      const bytes=await sharp(path.join(root,shot.file)).resize({width:shot.width?540:840,withoutEnlargement:true}).webp({quality:76}).toBuffer();
      shot.file='data:image/webp;base64,'+bytes.toString('base64');
    }
  }
  const html=fs.readFileSync(path.join(__dirname,'lab30-gallery.html'),'utf8')
    .replace('/*CATALOG*/',()=>JSON.stringify(entries)).replace('/*FRAMES*/',()=>JSON.stringify(frames));
  fs.writeFileSync(path.join(root,small?'gallery.html':'index.html'),html);
  console.log(frames.length,'images',Buffer.byteLength(html),'bytes');
}
main().catch(e=>{console.error(e);process.exitCode=1});
