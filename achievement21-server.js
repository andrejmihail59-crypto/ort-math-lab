'use strict';

const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { lettering, qrCode } = require('./certificate17-template-server');
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const palettes = {
  DIAMOND: ['#dcf6ff','#31748f','#05364f','M0 -25 24 -10 16 18 0 27 -16 18 -24 -10Z'],
  GOLD: ['#fff0c7','#aa711a','#573606','M0 -27 8 -10 26 -8 13 6 16 25 0 16 -16 25 -13 6 -26 -8 -8 -10Z'],
  SILVER: ['#e8effb','#617891','#263d58','M0 -26 23 -19 20 9 0 26 -20 9 -23 -19Z'],
  BRONZE: ['#ffeddf','#ac643b','#67391e','M0 -26 22 -13 22 13 0 26 -22 13 -22 -13Z'],
  STARTER: ['#dfedff','#376bb3','#183863','M-20 -18 0 -7 20 -18 20 9 0 25 -20 9Z']
};
const ornaments = {
  STARTER: '<path d="M0 50V0H50 M10 40V10H40" />',
  BRONZE: '<path d="M0 71V0H71L0 71ZM10 47V10H47Z M18 24L24 18" />',
  SILVER: '<path d="M0 72V0H72 M12 56V12H56 M25 42V25H42"/><circle cx="25" cy="25" r="7"/>',
  GOLD: '<path d="M0 80V0H80 M0 54Q0 18 18 18Q18 0 54 0 M15 52Q19 19 52 15 M23 38L38 23"/>',
  DIAMOND: '<path d="M0 88V0H88L65 34L35 65Z M23 0L35 65L0 23 M0 44L44 0L65 34L34 65Z"/>'
};
const logos = Object.fromEntries(['standard','winter'].map(edition=>
  [edition,readFileSync(path.join(__dirname,'icons/agartuu-'+edition+'.png')).toString('base64')]));

function tier(correct,total) {
  if (!Number.isSafeInteger(correct) || !Number.isSafeInteger(total) || total < 1 || correct < 0 || correct > total) return null;
  for (const [floor, name] of [[90,'DIAMOND'],[80,'GOLD'],[65,'SILVER'],[50,'BRONZE']]) {
    if (100n * BigInt(correct) >= BigInt(floor) * BigInt(total)) return name;
  }
  return 'STARTER';
}

function issue(result,name) {
  if (result?.mode !== 'full' || result.maximum !== 245 || result.total !== 150 ||
      result.breakdown?.map(row=>row.section).join('') !== 'ABCDE' || !result.breakdown.every(row=>row.total===30 && Number.isInteger(row.answered) &&
        Number.isInteger(row.correct) && 0 <= row.correct && row.correct <= row.answered && row.answered <= row.total) ||
      !result.breakdown.some(row=>row.answered > 0) ||
      result.correct !== result.breakdown.reduce((sum,row)=>sum+row.correct,0)) return null;
  const level = tier(result.correct,result.total);
  if (!level || !Number.isInteger(result.score) || result.score<0 || result.score>245 || !Number.isFinite(Date.parse(result.date))) return null;
  return { id:randomUUID(), attemptId:result.id, level, name:typeof name==='string' ? name.normalize('NFC').replace(/\p{C}/gu,'').trim().slice(0,100) : '',
    score:result.score, maximum:result.maximum, correct:result.correct, total:result.total, date:result.date, language:result.language };
}

function design(row,language,url,{story=false,anonymous=false,winter=false}={}) {
  const [tint,accent,ink,emblem] = palettes[row.level];
  const ru = language==='ru';
  const width = story ? 1080 : 1491, height = story ? 1920 : 1055, center=width/2;
  const qr = qrCode(url);
  const corners = [[62,62,1,1],[width-62,62,-1,1],[62,height-62,1,-1],[width-62,height-62,-1,-1]]
    .map(([x,y,sx,sy])=>`<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${ornaments[row.level]}</g>`).join('');
  const text = (value,y,size,weight=600,fill=ink) => lettering(value,{x:center,y,size,weight,fill,maxWidth:width-180});
  const offset = story ? 300 : 0;
  const date = new Intl.DateTimeFormat(ru?'ru-RU':'ky-KG',{dateStyle:'long',timeZone:'Asia/Bishkek'}).format(new Date(row.date));
  // Truncation keeps a displayed interval consistent with the exact tier at its upper boundary.
  const percent = Math.floor(row.correct * 10000 / row.total) / 100;
  const line = text(ru?'Внутренний сертификат достижения AGARTUU.':'AGARTUU платформасынын ички жетишкендик сертификаты.',height-91,22,650);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs><linearGradient id="emblem" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${tint}"/><stop offset=".54" stop-color="${accent}"/><stop offset="1" stop-color="${ink}"/></linearGradient></defs>
    <rect width="${width}" height="${height}" fill="${tint}"/><rect x="42" y="42" width="${width-84}" height="${height-84}" rx="31" fill="#fcfdff" stroke="${accent}" stroke-width="3"/>
    <path d="M42 205Q${center} 108 ${width-42} 205V42H42Z" fill="${tint}" opacity=".68"/>
    <g fill="none" stroke="${accent}" stroke-width="2" opacity=".74">${corners}</g>
    <image href="data:image/png;base64,${logos[winter?'winter':'standard']}" x="${center-40}" y="${78+offset}" width="80" height="80"/>
    ${text('AGARTUU',190+offset,30,800)}${text('ACHIEVEMENT CERTIFICATE',249+offset,22,780,accent)}
    ${text(ru?'Сертификат достижения':'Жетишкендик сертификаты',311+offset,52,820)}
    <g transform="translate(${center} ${396+offset}) scale(1.05)" stroke="${ink}" stroke-width="2"><path d="${emblem}" fill="url(#emblem)"/>
      ${row.level==='DIAMOND'?'<path d="M-24 -10H24M0 -25 -10 -10 0 27 10 -10Z" fill="none" stroke="#e9fbff" stroke-width="1.3"/>':''}</g>
    ${text(row.level,476+offset,46,800,accent)}
    ${text(!anonymous && row.name ? row.name : ru?'Участник AGARTUU':'AGARTUU катышуучусу',553+offset,49,770)}
    ${text(ru?'Полный пробный ОРТ':'Толук сынамык ОРТ',610+offset,30,650)}
    ${text(`${row.score} / ${row.maximum} · ${percent.toLocaleString(ru?'ru':'ky',{maximumFractionDigits:2})}%`,667+offset,38,800)}
    ${text(date,716+offset,23)}${text(row.id.toUpperCase(),755+offset,17)}
    <g transform="translate(${center-61} ${story?1160:770}) scale(${122/qr.size})"><rect width="${qr.size}" height="${qr.size}" fill="white"/><path d="${qr.path}" fill="#101b29"/></g>
    ${text(ru?'Будущее начинается со знаний':'Билимден башталган келечек',height-132,24,760,accent)}${line}
    ${text(ru?'Не является официальным сертификатом ОРТ.':'Расмий ЖРТ сертификаты эмес.',height-61,21,600)}
  </svg>`;
}

function pdf(image,width,height) {
  const chunks=[], offsets=[0];
  let length=0;
  const add=value=>{const bytes=Buffer.isBuffer(value)?value:Buffer.from(value); chunks.push(bytes); length+=bytes.length;};
  const entry=(...values)=>{offsets.push(length); add(`${offsets.length-1} 0 obj\n`); values.forEach(add); add('\nendobj\n');};
  const drawing='q 841.89 0 0 595.28 0 0 cm /Im Do Q\n';
  add('%PDF-1.4\n');
  entry('<< /Type /Catalog /Pages 2 0 R >>');
  entry('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  entry('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>');
  entry(`<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width ${width} /Height ${height} /Length ${image.length} >>\nstream\n`,image,'\nendstream');
  entry(`<< /Length ${drawing.length} >>\nstream\n${drawing}endstream`);
  const index=length;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach(offset=>add(`${String(offset).padStart(10,'0')} 00000 n \n`));
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${index}\n%%EOF`);
  return Buffer.concat(chunks);
}

async function render(row,language,url,format,anonymous,winter=false) {
  const story=format==='story';
  const source=design(row,language,url,{story,anonymous,winter});
  if (format==='svg') return {type:'image/svg+xml',content:source};
  const raster=sharp(Buffer.from(source)).resize(story?1080:3508,story?1920:2480,{fit:'fill'}).withMetadata({density:300});
  if (format==='pdf') return {type:'application/pdf',content:pdf(await raster.jpeg({quality:93}).toBuffer(),3508,2480)};
  return {type:'image/png',content:await raster.png().toBuffer()};
}

function install(app,{auth,route,limit,archive,readAll}) {
  const endpoint='/api/account/achievements21';
  const header=res=>res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
  const records=user=>(user?.assessment17?.history || []).map(row=>row.certificate21).filter(Boolean);
  app.get(endpoint,auth,(req,res)=>{
    const available=records(req.account.user).reverse(), offset=Math.max(0,Number.parseInt(req.query.offset,10)||0);
    header(res).json({items:available.slice(offset,offset+20),more:offset+20<available.length});
  });
  app.get(endpoint+'/:id',auth,route(async(req,res)=>{
    header(res);
    const row=idPattern.test(req.params.id) && records(req.account.user).find(item=>item.id===req.params.id);
    if (!row) return res.sendStatus(404);
    const format=req.query.format ?? 'svg';
    if (!['svg','png','story','pdf'].includes(format)) return res.sendStatus(400);
    if (await app.locals.ortAssessmentInProgress(req)) return res.sendStatus(409);
    const origin=process.env.ORT_CERTIFICATE_ORIGIN || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get('host')}`;
    const url=new URL('/achievement21.html',origin);
    url.searchParams.set('id',row.id);
    const winter=(await app.locals.ortSmartFlags()).winter === true;
    const output=await render(row,req.query.lang==='ru'?'ru':'ky',url.href,format,req.query.anonymous==='1',winter);
    res.set('Content-Security-Policy',"default-src 'none'; img-src data:; sandbox");
    if (format!=='svg') res.attachment(`agartuu-${row.id}.${format==='pdf'?'pdf':'png'}`);
    res.type(output.type).send(output.content);
  }));
  app.get('/api/achievements21/verify',limit,route(async(req,res)=>{
    header(res);
    const id=req.query.id;
    if (typeof id!=='string' || !idPattern.test(id)) return res.status(404).json({valid:false});
    const stored=await archive.verifiesCertificate(id);
    const valid=stored ?? Object.values(await readAll()).some(user=>records(user).some(row=>row.id===id));
    res.status(valid?200:404).json({valid});
  }));
}

module.exports={tier,issue,design,render,install};
