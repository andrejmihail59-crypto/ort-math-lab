(function (global) {
  'use strict';

  const clean = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 3000;
  const normalized = text => String(text ?? '').normalize('NFC').trim().replace(/\s+/gu,' ');
  const status = (row, choice = row.choice ?? row.chosen) => !Number.isInteger(choice) || choice < 0 || choice >= row.options?.length
    ? 'unanswered' : choice === row.answer ? 'correct' : 'incorrect';

  // Bind the reviewed solution to the exact exercise, including the scored answer and reading passage.
  function fingerprint(row) {
    const content = JSON.stringify([row.question ?? row.prompt, row.columns ?? null, row.options, row.answer, row.passage ?? null]);
    let hash = 2166136261;
    for (let i=0; i<content.length; i++) hash = Math.imul(hash ^ content.charCodeAt(i),16777619);
    return (hash >>> 0).toString(16).padStart(8,'0');
  }

  function lines(passage) {
    let offset = 0;
    return String(passage ?? '').trim().split(/\n\s*\n/u).filter(Boolean).flatMap((paragraph,index) => {
      const result = [];
      let current = '';
      const take = () => {
        result.push({text:current, paragraph:index, heading:/^(?:I|II|1|2)\s+(?:үзүндү|отрывок)/iu.test(paragraph),
          start:offset, end:offset+current.length});
        offset += current.length+1;
        current = '';
      };
      for (const word of normalized(paragraph).match(/\\\([^\n]*?\\\)|[^\s]+/gu) || []) {
        if (current && current.length+1+word.length>38) take();
        current += (current ? ' ' : '') + word;
      }
      take();
      return result;
    }).map((line,index)=>({...line, number:index+1}));
  }

  function evidenceRanges(passage, excerpts) {
    const list = lines(passage);
    const text = list.map(line=>line.text).join(' ');
    return excerpts.map(quote => {
      const start = text.indexOf(normalized(quote));
      if (start < 0 || text.indexOf(normalized(quote),start+1)>=0) return null;
      const end = start+normalized(quote).length;
      const included = list.filter(line=>line.end>start && line.start<end);
      return {start,end,first:included[0].number,last:included.at(-1).number};
    });
  }

  function valid(row, solution) {
    const section = row.sec || row.section;
    if (!solution || !clean(solution.reason) || !clean(solution.pitfall)) return false;
    const validList = (list,min,max) => Array.isArray(list) && list.length>=min && list.length<=max && list.every(clean);
    if (section === 'A' || section === 'B') {
      return clean(solution.given) && clean(solution.rule) && validList(solution.steps,2,14) &&
        (!solution.check || clean(solution.check)) && (!solution.shortcut || clean(solution.shortcut));
    }
    if (!validList(solution.options,row.options?.length,row.options?.length)) return false;
    if (section === 'C') return !(row.kind === 'completion' || /_{2,}/u.test(row.question ?? row.prompt ?? '')) || clean(solution.filled);
    if (section === 'E') return clean(solution.rule) && clean(solution.example);
    if (section === 'D') {
      const paired = row.readingRole === 'paired';
      const references = new Set([...(row.question ?? row.prompt ?? '').matchAll(/\b(II|I)\s+үзүндү/gu)].map(match=>match[1]));
      const namesBoth = /эки\s+(?:үзүндү|текст|автор)/iu.test(row.question ?? row.prompt ?? '');
      const singleReference = paired && !namesBoth && references.size === 1 ? [...references][0] : null;
      if (!validList(solution.evidence,paired && !singleReference ? 2 : 1,4)) return false;
      const ranges = evidenceRanges(row.passage,solution.evidence);
      if (!ranges.every(Boolean)) return false;
      if (!paired) return true;
      const divider = lines(row.passage).find(line=>/^II үзүндү\./u.test(line.text))?.number;
      if (!divider) return false;
      const first = ranges.some(range=>range.last<divider);
      const second = ranges.some(range=>range.first>divider);
      return singleReference === 'I' ? first : singleReference === 'II' ? second : first && second;
    }
    return false;
  }

  function fields(value) {
    if (!value || typeof value!=='object') return null;
    const allowed=['reason','pitfall','given','rule','steps','check','shortcut','filled','options','evidence','example'];
    return Object.fromEntries(allowed.filter(key=>Object.hasOwn(value,key) &&
      (clean(value[key]) || (Array.isArray(value[key]) && value[key].length<=14 && value[key].every(clean))))
      .map(key=>[key,Array.isArray(value[key]) ? [...value[key]] : value[key]]));
  }

  const submitted = (row,value) => valid(row,value) ? fields(value) : null;

  function lookup(row, catalog) {
    if (row.solution && valid(row,row.solution)) return row.solution;
    const entry = catalog?.[String(row.id)];
    return entry?.fingerprint === fingerprint(row) && valid(row,entry.solution) ? entry.solution : null;
  }

  function similar(source, pool, quality, preferences) {
    return quality.select(pool.filter(row => !quality.conflicts(row,[source]) &&
      !(source.passage && row.passage && normalized(row.passage)===normalized(source.passage))),1,
      {...preferences,topicMode:true});
  }

  const api = { status, fingerprint, lines, evidenceRanges, valid, fields, submitted, lookup, similar };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.AGARTUU_EXPLANATION = api;
})(typeof window === 'object' ? window : globalThis);
