'use strict';
const { randomUUID } = require('node:crypto');

const text = (value, max) => typeof value === 'string' ? value.normalize('NFC').trim().slice(0, max) : '';
function videoUrl(value) {
  try {
    const url = new URL(text(value, 500));
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    let id = '';
    if (['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname) && url.pathname === '/watch')
      id = url.searchParams.get('v') || '';
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) return 'https://www.youtube.com/watch?v=' + id;
    if (['vimeo.com', 'www.vimeo.com'].includes(url.hostname) && /^\/\d{5,12}$/.test(url.pathname))
      return 'https://vimeo.com' + url.pathname;
    return null;
  } catch { return null; }
}
function videoEvidence(value) {
  if (!value || value.verified!==true) return null;
  const topic=text(value.topic,100), author=text(value.author,160), source=text(value.source,160);
  const subject = /^subject:([a-z]+):([a-z0-9-]+)$/.exec(topic);
  const known = subject ? require('./subjects-server').hasLesson(subject[1],subject[2])
    : Object.hasOwn(require('./bank-server').byId,topic);
  if (!known || !author || !source || !['ky','ru'].includes(value.language)) return null;
  return {topic,author,source,language:value.language,verified:true,reviewedAt:new Date().toISOString()};
}
function contentItem(body, rows, current) {
  const { kind } = body;
  if (!['subject', 'topic', 'question', 'announcement', 'video'].includes(kind) || (current && kind !== current.kind)) return null;
  const title = text(body.title, 180), description = text(body.description, 12000);
  if (!title || !description || typeof body.published !== 'boolean') return null;
  const parent = kind === 'topic' || kind === 'question' ? rows.find(row => row.id === body.parent &&
    row.kind === (kind === 'topic' ? 'subject' : 'topic')) : null;
  if ((kind === 'topic' || kind === 'question') && !parent) return null;
  const options = kind === 'question' && Array.isArray(body.options) && body.options.length === 4
    ? body.options.map(value => text(value, 240)) : null;
  if (kind === 'question' && (!options || options.some(value => !value) ||
    new Set(options.map(value => value.toLowerCase())).size !== 4 ||
    !Number.isInteger(body.answer) || body.answer < 0 || body.answer > 3)) return null;
  const video = kind === 'video' ? videoUrl(body.url) : null;
  if (kind === 'video' && !video) return null;
  const evidence = kind==='video' ? videoEvidence(body.videoEvidence) : null;
  if (kind==='video' && body.videoEvidence?.verified && !evidence) return null;
  const retained=kind==='video' && current?.url===video && body.videoEvidence===undefined ? current.videoEvidence : null;
  return { id: current?.id || randomUUID(), revision: (current?.revision || 0) + 1,
    kind, title, description, published: body.published, parent: parent?.id,
    ...(kind === 'question' ? { options, answer: body.answer } : {}),
    ...(video ? { url: video, ...((evidence || retained) && {videoEvidence:evidence || retained}) } : {}),
    updatedAt: new Date().toISOString() };
}

function publicContent(rows) {
  const published = new Map(rows.filter(row => row.published).map(row => [row.id, row]));
  return [...published.values()].filter(row => !row.parent || (published.has(row.parent) &&
    (row.kind !== 'question' || published.has(published.get(row.parent).parent)))).map(row => ({
    id: row.id, kind: row.kind, title: row.title, description: row.description,
    parent: row.parent, options: row.options, answer: row.answer, url: row.kind === 'video' ? videoUrl(row.url) : undefined,
    videoEvidence:row.kind==='video'?row.videoEvidence:undefined, updatedAt: row.updatedAt
  }));
}
module.exports = { contentItem, publicContent };
