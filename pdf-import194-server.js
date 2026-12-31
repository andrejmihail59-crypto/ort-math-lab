'use strict';

const { createHash } = require('node:crypto');
const { inspect } = require('./question-audit-server');
const selection = require('./question-selection19');
const managed = require('./managed-question-bank17-server');

const maxPdfBytes = 20 * 1024 * 1024;
const licenses = {
  'AGARTUU-ORIGINAL': null,
  'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC-BY-SA-4.0': 'https://creativecommons.org/licenses/by-sa/4.0/'
};
const trim = (value, max) => typeof value==='string' && value.length<=max ? value.normalize('NFC').trim() : '';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function sourceOf(body, file) {
  const prefix = Buffer.isBuffer(file) && file.subarray(0,8).toString('ascii');
  if (!prefix || !/^%PDF-[12]\.\d$/.test(prefix) || !file.subarray(-2048).includes('%%EOF') || file.length>maxPdfBytes) return null;
  const title=trim(body?.title,180), author=trim(body?.author,180), filename=trim(body?.filename,210);
  if (!title || !author || !filename || !Object.hasOwn(licenses,body?.license) || body?.attested!==true) return null;
  const license=body.license, licenseUrl=licenses[license];
  let rightsUrl=null;
  if (licenseUrl || body.rightsUrl) {
    let url;
    try { url=new URL(trim(body.rightsUrl,420)); } catch { return null; }
    if (!url || url.protocol!=='https:' || url.username || url.password) return null;
    rightsUrl=url.href;
  }
  return {sha256:hash(file),filename,title,author,license,licenseUrl,rightsUrl,size:file.length};
}

function pngFigure(value) {
  if (value===undefined || value===null || value==='') return null;
  if (typeof value!=='string' || value.length>110000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  const png=Buffer.from(value.slice(22),'base64');
  if (png.length<45 || png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a' ||
      png.readUInt32BE(8)!==13 || png.toString('ascii',12,16)!=='IHDR' || png.subarray(-8,-4).toString('ascii')!=='IEND') return false;
  const width=png.readUInt32BE(16), height=png.readUInt32BE(20);
  if (!width || !height || width>1000 || height>1000) return false;
  return '<img class="ag194-raster" src="'+value+'" alt="" width="'+width+'" height="'+height+'" loading="lazy">';
}

function batch(entries, source, input, lessons) {
  if (!source || !Array.isArray(input) || !input.length || input.length>50) return {error:'batch'};
  const output={...entries};
  const seen = Object.fromEntries(['ky','ru'].map(language=>[language,managed.teacherRows(entries,language)]));
  for (const [entry,history] of Object.entries(entries || {})) {
    const language=entry.slice(0,2);
    const draft=history.at(-1)?.question;
    if (draft && Object.hasOwn(seen,language)) seen[language].push(draft);
  }
  const items = [];
  for (const [index,row] of input.entries()) {
    const reject=error=>({error,index:index+1});
    if (!row || !Object.hasOwn(seen,row.language) || !row.topicId || !Number.isInteger(row.page) || row.page<1 || row.page>500) return reject('fields');
    const figure=pngFigure(row.png);
    if (figure===false) return reject('figure');
    const { language } = row;
    const sourcePage={sha256:source.sha256,page:row.page,title:source.title,author:source.author,license:source.license,
      licenseUrl:source.licenseUrl,rightsUrl:source.rightsUrl};
    const id='pdf-'+hash(JSON.stringify([source.sha256,language,row.page,row.question,row.columns,row.passage])).slice(0,28);
    const entry=managed.key(language,id);
    if (Object.hasOwn(output,entry)) return reject('duplicate');
    const provenance={figure,source:source.title+' · '+source.author,license:source.license,provenance194:sourcePage,
      passageTitle:trim(row.passageTitle,180) || null};
    const question=managed.edit(output,language,id,row,provenance,lessons);
    if (!question || inspect([question],language).findings.length) return reject('invalid');
    if (selection.conflicts(question,seen[language])) return reject('duplicate');
    seen[language].push(question);
    output[entry]=[{date:new Date().toISOString(),status:'pending',question,hasPublished:false,workflow:'19.4.4'}];
    items.push({id,language});
  }
  return {entries:output,items};
}

module.exports = { batch, sourceOf, maxPdfBytes };
