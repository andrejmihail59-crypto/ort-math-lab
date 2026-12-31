'use strict';

const bank = require('./bank-server');

const widgets = new Set(['line','fraction','angle','distribution','volume','numberline']);
const clean = (value,max) => typeof value==='string' && value.length<=max ? value.normalize('NFC').trim() : '';
const list = (value,max,limit) => Array.isArray(value) && value.length<=max ? value.map(item=>clean(item,limit)).filter(Boolean) : [];
function locale(value) {
  const title = clean(value?.title,140);
  const objective = clean(value?.objective,500);
  const theory = list(value?.theory,6,1200);
  const rules = list(value?.rules,6,240);
  const formulas = list(value?.formulas,8,220);
  const mistakes = list(value?.mistakes,6,260);
  const shortcut = clean(value?.shortcut,360);
  const q = clean(value?.example?.q,500), a = clean(value?.example?.a,250);
  const steps = list(value?.example?.steps,8,330);
  if (!title || !objective || !theory.length || !rules.length || !mistakes.length || !shortcut || !q || !a || steps.length<2) return null;
  return { title,objective,theory,rules,formulas,mistakes,shortcut,example:{q,steps,a} };
}
function draftOf(body) {
  if (!['A','B','C','D','E'].includes(body.section)) return null;
  const id = clean(body.id,72);
  const existing = bank.byId[id];
  if (!id || (!existing && !/^lesson-[a-z][a-z0-9-]{2,60}$/.test(id)) || (existing && existing.sec!==body.section)) return null;
  if (body.widget && !widgets.has(body.widget)) return null;
  const ky=locale(body.ky), ru=locale(body.ru);
  return ky && ru && { id, section:body.section, widget:body.widget || '', ky, ru };
}

function published(state = {}) {
  return Object.values(state).map(row=>row.live).filter(Boolean);
}

module.exports = { draftOf, published };
