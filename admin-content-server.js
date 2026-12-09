'use strict';
const { randomUUID } = require('node:crypto');

const text = (value, max) => typeof value === 'string' ? value.normalize('NFC').trim().slice(0, max) : '';
function contentItem(body, rows, current) {
  const { kind } = body;
  if (!['subject', 'topic', 'question', 'announcement'].includes(kind) || (current && kind !== current.kind)) return null;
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
  return { id: current?.id || randomUUID(), revision: (current?.revision || 0) + 1,
    kind, title, description, published: body.published, parent: parent?.id,
    ...(kind === 'question' ? { options, answer: body.answer } : {}),
    updatedAt: new Date().toISOString() };
}

function publicContent(rows) {
  const published = new Map(rows.filter(row => row.published).map(row => [row.id, row]));
  return [...published.values()].filter(row => !row.parent || (published.has(row.parent) &&
    (row.kind !== 'question' || published.has(published.get(row.parent).parent)))).map(row => ({
    id: row.id, kind: row.kind, title: row.title, description: row.description,
    parent: row.parent, options: row.options, answer: row.answer, updatedAt: row.updatedAt
  }));
}
module.exports = { contentItem, publicContent };
