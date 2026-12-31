'use strict';
// Input folders: archived 31 captures and the isolated local runs documented
// in AGARTUU32_3D_UI_PROGRESS.md. Refuse missing pairs or substituted images.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const sharp=require('sharp');
const [archive,root]=process.argv.slice(2);
assert(archive&&root,'gallery32.cjs <31 captures> <32 captures>');
const ctx={AG23_MODELS:require('../lab23-models')};
for(const name of ['studies32','lab31'])vm.runInNewContext(fs.readFileSync(require.resolve('../'+name),'utf8'),ctx);
const groups={biology:'Биология',geography:'География',math:'Математика',physics:'Физика',chemistry:'Химия'};
const ui={journal:'Электрондук журнал',attendance:'Катышуу',homework:'Үй тапшырмалары',archive:'Архив',notifications:'Билдирүүлөр',teacher:'Мугалим',admin:'Администратор',classroom:'Класс',users:'Колдонуучулар',lab:'Лаборатория',home:'Башкы бет',exam:'ЖРТ',profile:'Профиль',settings:'Жөндөөлөр',subjects:'Предметтер',live:'QR таймаш',olympiad:'Олимпиада',plans:'Тарифтер',login:'Кирүү',register:'Катталуу',reset:'Сырсөздү калыбына келтирүү'};
const files=new Map(),rows=[];
const photo=(base,...segments)=>{
 const file=path.join(base,...segments);
 assert(fs.statSync(file).size>1000,file);
 if(!files.has(file))files.set(file,files.size);
 return files.get(file);
};
const pic=(...segments)=>photo(root,...segments);
for(const [id,name] of Object.entries(ui).sort(([a],[b])=>Number(b==='home')-Number(a==='home'))){
 const widths={};
 for(const w of [390,1440]){
   const file=w+'-'+id+'.png',views=[];
   if(fs.existsSync(path.join(root,'before',file)))views.push(['31.0',pic('before',file)]);
   views.push(['32 · KY',pic('after',file)],['32 · RU',pic('ru',file)]);
   widths[w]=views;
 }
 rows.push({id:'ui-'+id,group:'Интерфейс',name,widths});
}
const bench={cube:'angle',water:'water',methane:'methane',ammonia:'ammonia',co2:'co2',microLens:'graph'};
for(const m of [...ctx.AG23_MODELS,...ctx.AG31_DETAILS]){
 const {id,subject}=m,prefix=subject+'-'+id,file=prefix+'.png';
 const views=[],widths={390:views};
 const old=['eye','space','specimens','tissues','models'].find(dir=>fs.existsSync(path.join(archive,dir,'390',file)));
 if(old)views.push(['31.0',photo(archive,old,'390',file)]);
 views.push([old?'32 · негизги көрүнүш':'32 · жаңы модель',pic(m.detail31?'final':'base',file)]);
 if(bench[id])views.push([id==='cube'?'Бурч':id==='microLens'?'График':'Мейкиндик модели',pic('bench390',bench[id]+'.png')]);
 for(const [suffix,label] of [['-oblique','37° · азимут 26°'],['-motion','Кыймыл · 43%']]){
   const dir=m.detail31?'review':'check',f=prefix+suffix+'.png';
   if(fs.existsSync(path.join(root,dir,f)))views.push([label,pic(dir,f)]);
 }
 if(m.sectionable)assert(views.some(v=>v[0].startsWith('37°')),id);
 for(const dir of ['bone','systems','recut','details']){
   if(!fs.existsSync(path.join(root,dir,prefix+'-macro.png')))continue;
   for(const [suffix,label] of [['cut45','45°'],['turned','Эки бөлүк'],['macro','Жакындан']])
     views.push([label+(dir==='bone'?' · 32':' · 32, аралык текшерүү'),pic(dir,prefix+'-'+suffix+'.png')]);
   break;
 }
 const desktop=[];
 if(bench[id])desktop.push(['32 · курал',pic('bench1440',bench[id]+'.png')]);
 for(const suffix of ['','-motion','-macro']){
   const f=prefix+suffix+'.png';
   const key={'':'Жалпы көрүнүш','-motion':'Кыймыл','-macro':'Жакындан'}[suffix];
   if(fs.existsSync(path.join(root,'close',f)))desktop.push([key+' · 32',pic('close',f)]);
   else if(fs.existsSync(path.join(root,'desktop',f)))desktop.push([key+' · 32, аралык текшерүү',pic('desktop',f)]);
 }
 if(desktop.length)widths[1440]=desktop;
 rows.push({id,group:groups[subject],name:m.title.join(' / '),widths,old:!!old});
}
assert.equal(rows.filter(r=>r.old).length,91);
for(const [key,name] of Object.entries({combined:'Скелет жана кан тамырлар','system-10':'Тери',femur:'Сан сөөгү',knee:'Тизе',stirrup:'Үзөңгү',skeleton:'Скелет','system--1':'Жалпы көрүнүш',mobile:'Телефон'}))
 rows.push({id:'atlas-'+key,group:'Атлас',name,widths:{[key==='mobile'||key==='stirrup'?375:1280]:[['32',pic('atlas','atlas-'+key+'.png')]]}});
(async()=>{
 const images=[];
 for(const file of files.keys())images.push((await sharp(file).webp({quality:87}).toBuffer()).toString('base64'));
 const html=fs.readFileSync(path.join(__dirname,'gallery32.html'),'utf8')
   .replace('__IMAGES__',JSON.stringify(images)).replace('__ROWS__',JSON.stringify(rows).replace(/</g,'\\u003c'));
 fs.writeFileSync(path.join(root,'gallery.html'),html);
 console.log(rows.length,'entries,',images.length,'unique local captures');
})().catch(e=>{console.error(e);process.exitCode=1});
