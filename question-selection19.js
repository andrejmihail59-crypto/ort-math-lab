(function (global) {
  'use strict';

  const evidence = typeof module === 'object' && module.exports ? require('./ceatm192') : global.AGARTUU_CEATM_EVIDENCE;
  const geometry = new Set(('cmp3 cmpgeo cmptri14 cmpcircle14 plane solid lines triangle pythag quadshape circle solidarea volumes coord coord3 symmetry angles14 vertical14 parallel14 parallel_same14 triang14 isosceles14 similar14 tri_area14 square14 rect14 parallelogram14 rhomb14 trap14 circlelen14 circlearea14 inscribed14 cube14 cuboid14 prism14 pyramid14 cylinder14 cone14 sphere14 spherearea14 cubearea14 cylarea14 origin_sym14 axis_sym14 translation14 vector14').split(' '));
  const normalize = value => String(value ?? '').normalize('NFC').toLowerCase().trim()
    .replace(/[−–]/gu, '-').replace(/[×·]/gu, '*').replace(/\s+/gu, ' ');
  const sectionOf = row => row.sec || row.section || '';
  const topicOf = row => row.topicId || row.topic || row.kind || '';
  const trig = new Set(['trig','trigeq']);
  const reasoning = new Set('cmpstat cmpmean14 logic word stats prob units mean14 median14 mode14 comb14 prob14'.split(' '));
  const arithmetic = new Set('cmp1 cmprem cmppercent14 cmpfrac14 cmppower14 divis frac percent ratio powers signed round decimal prime factorial speed work gcd14 lcm14 rem14 even14 int14 mixed14 fracadd14 fracmul14 pow14 root14 fact14 discount14 percentup14 scale14 mix14 time14'.split(' '));
  function domainOf(row) {
    if (!['A','B'].includes(sectionOf(row))) return '';
    const topic = topicOf(row);
    if (['arithmetic','algebra','trigonometry','geometry','reasoning'].includes(row.domain)) return row.domain;
    if (row.domain==='applied') return topic==='systems'?'algebra':'reasoning';
    if (trig.has(topic)) return 'trigonometry';
    if (geometry.has(topic)) return 'geometry';
    if (reasoning.has(topic)) return 'reasoning';
    if (arithmetic.has(topic)) return 'arithmetic';
    return topic && topic!=='fixture' ? 'algebra' : 'unclassified';
  }
  const levelOf = row => row.difficulty || row.level || '';
  const tier = row => ({'Жеңил':1,easy:1,'Орто':2,'Орточо':2,medium:2,
    'Кыйын':3,'Татаал':3,hard:3,'Өтө кыйын':4,advanced:4})[levelOf(row)] || 0;

  function mathReadiness(results) {
    const samples = (results || []).filter(row=>['quick','short-exam','exam','practice'].includes(row.mode))
      .map(row=>{
        const math=(row.breakdown || []).filter(part=>['A','B'].includes(part.id ?? part.section));
        return {n:math.reduce((sum,part)=>sum+part.total,0),correct:math.reduce((sum,part)=>sum+part.correct,0),
          at:Date.parse(row.completedAt || row.day)};
      }).filter(row=>row.n>=4 && row.correct>=0 && row.correct<=row.n && Number.isFinite(row.at))
      .sort((a,b)=>b.at-a.at).slice(0,5);
    const total=samples.reduce((sum,row)=>sum+row.n,0);
    const correct=samples.reduce((sum,row)=>sum+row.correct,0);
    if (samples.length<3 || total<15) return 2;
    if (total>=30 && samples.length>=4 && samples.slice(0,3).every(row=>row.correct/row.n>=.8) && correct/total>=.9) return 4;
    if (correct/total>=.75) return 3;
    return correct/total<.47 ? 1 : 2;
  }

  const recentPractice = batches => [...new Set(batches.slice(-3).flat())];
  const canonical = row => String(row.canonicalId || row.id || signature(row));
  const verifiedFamilies = {
    700006:'pythagoras-hypotenuse', 700056:'pythagoras-hypotenuse',
    700011:'right-triangle-area', 700016:'numberline-absolute',
    700031:'radius-diameter', 710004:'rectangle-area'
  };
  function derivedFamily(row) {
    if (!['A','B'].includes(sectionOf(row)) || row.figure || row.diagram?.kind || row.passage) return '';
    const fragments = [row.question ?? row.prompt, ...(row.columns || [])].map(normalize);
    if (!fragments.some(text=>/\d|[+*=<>]|[a-z]²/u.test(text))) return '';
    const variables = new Map();
    const expression = text => text.replace(/\d+(?:[.,]\d+)?/gu,'#')
      .replace(/\s*([+*=/<>&−-])\s*/gu,'$1')
      .replace(/(?<![a-z])[a-z](?![a-z])/gu,letter=>{
        if (!variables.has(letter)) variables.set(letter,variables.size);
        return '$'+variables.get(letter);
      });
    return JSON.stringify([sectionOf(row),...fragments.map(expression)]);
  }
  const family = row => row.templateFamilyId || row.templateId || verifiedFamilies[row.id] || derivedFamily(row);
  // Editorially related methods are rotated together without discarding valid problems.
  const rotationGroups = [
    ['700006','700056','ort193-circumcenter-hypotenuse'],
    ['ort192-absolute-threshold','ort193-opposite-neighbours','ort194r-interval-midpoint-distance'],
    ['ort192-clock-remainder','ort193-lcm-multiple','ort214-circular-chimes'],
    ['ort192-reverse-rate','ort194r-length-with-shared-rate'],
    ['ort194-variable-area','ort213-variable-area'],
    ['ort192-inequality-reversal','ort214-reciprocal-gap'],
    ['ort192-unbalanced-mean','ort194-one-value-above-mean','ort194r-mean-deviation-shift','ort214-table-unknown-median'],
    ['700089','710295','1211235','1211237'],
    ['700087','710299','1211244'],
    ['700086','700099','710289','1211238','1211239','1211240'],
    ['700106','1211251'],
    ['700112','710306','1211250']
  ];
  const reviewedRotation = new Map(rotationGroups.flatMap(([first,...rest])=>[first,...rest].map(id=>[id,first])));
  const rotationFamily = row => row.skillFamilyId || reviewedRotation.get(canonical(row)) || family(row) || canonical(row);
  const appearances = (counts, id) => counts && Object.hasOwn(counts,id) ? counts[id] : 0;
  const isGeometry = row => row.domain === 'geometry' || domainOf(row) === 'geometry' || geometry.has(topicOf(row));
  const signature = row => JSON.stringify([normalize(row.question ?? row.prompt), row.columns?.map(normalize),
    normalize(row.passage), row.figure || row.diagram?.kind || '',
    sectionOf(row)==='E' ? row.options?.map(normalize).sort() : undefined]);

  // A prompt may also occur among a different item's distractors, in reverse order.
  // Only compare complete word pairs. Ratios and times in sentence tasks are unrelated.
  function analogyPairs(row) {
    if(sectionOf(row)!=='C'||row.kind==='completion')return null;
    const key=value=>{
      const text=normalize(value).replace(/ё/g,'е');
      return /^[\p{L} -]+:[\p{L} -]+$/u.test(text) ? text.split(/\s*:\s*/).sort().join(':') : '';
    };
    // Older prompts append "= ?" or a full sentence after the pair.
    // Retain their option pairs too, even when a prose stem cannot be parsed.
    const prompt=String(row.question??row.prompt??'');
    const legacy=/^analogy(?:_|$)/u.test(topicOf(row));
    const stem=key(legacy?prompt.split(/\s*=\s*\?|\.\s+/u,1)[0]:prompt);
    const choices=(row.options||[]).map(key).filter(Boolean);
    if(!stem&&!legacy)return null;
    return {stem:stem||'legacy:'+canonical(row),choices};
  }

  function conflicts(row, selected) {
    const shape = derivedFamily(row);
    return selected.some(other => canonical(row) === canonical(other) || signature(row) === signature(other) ||
      (family(row) && family(row) === family(other)) || (shape && shape===derivedFamily(other)));
  }

  function testConflicts(row, selected) {
    const pairs=analogyPairs(row);
    if(pairs&&selected.some(other=>{
      const used=analogyPairs(other);
      return used&&(pairs.stem===used.stem||used.choices.includes(pairs.stem)||pairs.choices.includes(used.stem));
    }))return true;
    return conflicts(row,selected) || Boolean(row.skillFamilyId &&
      selected.some(other=>other.skillFamilyId===row.skillFamilyId));
  }

  function shuffleOptions(row, random=Math.random) {
    if (row.shuffleOptions!==true || row.preserveOptionOrder || row.columns || !Array.isArray(row.options)) return row;
    const order = row.options.map((_,i)=>i);
    for (let i=order.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    const solution=row.solution?.options?.length===order.length
      ? {...row.solution,options:order.map(index=>row.solution.options[index])} : row.solution;
    return {...row,options:order.map(index=>row.options[index]),answer:order.indexOf(row.answer),solution};
  }

  function quotas(weights, count) {
    const total = Object.values(weights).reduce((sum,n)=>sum+n,0);
    const shares = Object.entries(weights).map(([key,value])=>[key,count*value/total]);
    const whole = Object.fromEntries(shares.map(([key,value])=>[key,Math.floor(value)]));
    const remainder = count-Object.values(whole).reduce((sum,n)=>sum+n,0);
    shares.sort((a,b)=>(b[1]%1)-(a[1]%1));
    for (const [key] of shares.slice(0,remainder)) whole[key]++;
    return whole;
  }

  function verbalRelationship(row) {
    if (sectionOf(row)!=='C') return '';
    const reason = normalize(row.explanation);
    const categories = [
      ['part-whole', /бөлүк|мүчөсү|часть|целое/u],
      ['cause-effect', /себеп|натыйжа|причин|следств/u],
      ['instrument', /курал|функция|инструмент|орудие/u],
      ['type-class', /категория|түр жана|вид и|род и/u],
      ['contrast', /карама-каршы|противополож/u],
      ['synonym', /маанилеш|синони/u],
      ['sequence', /удаалаш|артынан|последовательн/u]
    ];
    return categories.find(([, pattern])=>pattern.test(reason))?.[0] || '';
  }

  // Per draw only. Reading ranks many candidate passages against the same
  // history and earlier sections. Never share learner state between requests.
  function selectionCache(seen, rotationHistory, exposures) {
    const recent=new Set(seen.map(String)), history=[];
    const counted=new Set();
    for (const row of rotationHistory || []) {
      const id=canonical(row), views=appearances(exposures,id), match=recent.has(id);
      if (!match && !views) continue;
      if (!match && counted.has(id)) continue;
      counted.add(id);
      history.push({id,rotation:rotationFamily(row),views,
        signature:match?signature(row):null,passage:match && row.passage?normalize(row.passage):''});
    }
    return {recent,history,descriptions:new Map()};
  }

  function select(rows, count, options) {
    return Array.from(selectStream(rows,count,options));
  }

  // Interactive practice only needs the next ranked question. Keep the
  // original pool, tie breaks, exposures and exclusion sets across clicks.
  function* selectStream(rows, count, { cache, used = [], seen = [], exposures, topicMode = false, random = Math.random,
    language = 'ky', section = sectionOf(rows[0] || {}), geometryLimit, hardGeometry = false, distribution, rotationHistory, targetLevel, languageMix, visualTarget, visualLimit = Infinity } = {}) {
    const {recent,history,descriptions}=cache || selectionCache(seen,rotationHistory,exposures);
    const ids = new Set(), signatures = new Set(), families = new Set(), skills = new Set(), shapes = new Set();
    const pairStems=new Set(), pairChoices=new Set();
    const topics = new Map(), methods = new Map(), rotations = new Map(), levels = new Map(), domains = new Map(), pastTopics = new Map();
    let selected = 0;
    const recentFamilies=new Set(), recentPassages=new Set(), recentSignatures=new Set();
    let geometryCount = 0, figures=0;
    const weights = distribution?.weights || (!topicMode && evidence?.byLanguage[language]?.[section]);
    const targets = weights ? quotas(weights,count) : null;
    const languageTargets = languageMix && language==='ky' && ['C','E'].includes(section)
      ? quotas({1:10,2:25,3:35,4:30},count) : null;
    const limit = geometryLimit ?? (weights?.geometry ? Math.round(count * weights.geometry / Object.values(weights).reduce((a,b)=>a+b,0)) : Infinity);
    const describe = row => {
      if (descriptions.has(row)) return descriptions.get(row);
      const info={
      pairs:analogyPairs(row),
      row, id:canonical(row), signature:signature(row), family:family(row), shape:derivedFamily(row), rotation:rotationFamily(row),
      topic:topicOf(row), method:row.solutionPatternId || verbalRelationship(row),
      passage:row.passage ? normalize(row.passage) : '', geometry:isGeometry(row), domain:distribution ? distribution.classify(row) : domainOf(row)
      };
      descriptions.set(row,info);
      return info;
    };
    const increment = (map, key, amount=1) => map.set(key, (map.get(key) || 0) + amount);
    function track(candidate) {
      if(candidate.pairs){
        pairStems.add(candidate.pairs.stem);
        for(const key of candidate.pairs.choices)pairChoices.add(key);
      }
      ids.add(candidate.id);
      signatures.add(candidate.signature);
      if (candidate.family) families.add(candidate.family);
      if (candidate.row.skillFamilyId) skills.add(candidate.row.skillFamilyId);
      if (candidate.shape) shapes.add(candidate.shape);
      increment(topics,candidate.topic);
      if (candidate.method) increment(methods,candidate.method);
      increment(rotations,candidate.rotation);
    }
    used.map(describe).forEach(track);
    const pool = rows.map(row => ({ ...describe(row), views:appearances(exposures,canonical(row)), tie:random() }));
    const familyViews = new Map(), shapeViews = new Map(), rotationViews=new Map(), counted = new Set();
    for (const candidate of pool) {
      if (recent.has(candidate.id)) increment(pastTopics,candidate.topic);
      if (!candidate.views || counted.has(candidate.id)) continue;
      counted.add(candidate.id);
      if (candidate.family) increment(familyViews,candidate.family,candidate.views);
      if (candidate.shape) increment(shapeViews,candidate.shape,candidate.views);
    }
    const recorded=new Set();
    if (rotationHistory) {
      function record({id,rotation,signature,passage,views}) {
        if (recent.has(id)) {
          recentFamilies.add(rotation);
          recentSignatures.add(signature);
          if (passage) recentPassages.add(passage);
        }
        if (!views || recorded.has(id)) return;
        recorded.add(id);
        increment(rotationViews,rotation,views);
      }
      pool.forEach(record);
      history.forEach(record);
    }
    while (selected < count) {
      let best;
      let bestRank;
      for (const candidate of pool) {
        const overGeometry = candidate.geometry && geometryCount >= limit;
        if (ids.has(candidate.id) || signatures.has(candidate.signature) || families.has(candidate.family) || skills.has(candidate.row.skillFamilyId) ||
            shapes.has(candidate.shape) || ((!exposures || hardGeometry) && overGeometry)) continue;
        const pair=candidate.pairs;
        if(pair&&(pairStems.has(pair.stem)||pairChoices.has(pair.stem)||pair.choices.some(key=>pairStems.has(key))))continue;
        const usedTopic = topics.get(candidate.topic) || 0;
        const usedDomain = domains.get(candidate.domain) || 0;
        const overTarget = targets && candidate.domain!=='unclassified' &&
          usedDomain >= (targets[candidate.domain] || 0);
        const balance = usedTopic * (topicMode ? 10 : 780) + Number(Boolean(overTarget)) * (distribution ? 3000 : 280) +
          (methods.get(candidate.method) || 0) * 30 + (pastTopics.get(candidate.topic) || 0) * 3 + (levels.get(tier(candidate.row)) || 0) * 2;
        const familyCount = Math.max(familyViews.get(candidate.family) || 0,shapeViews.get(candidate.shape) || 0);
        const recentMatch=recent.has(candidate.id) || recentFamilies.has(candidate.rotation) ||
          recentSignatures.has(candidate.signature) || recentPassages.has(candidate.passage);
        const distance=targetLevel && ['A','B'].includes(section) ? Math.abs((tier(candidate.row) || 2)-targetLevel) : 0;
        const band=tier(candidate.row);
        const overBand=languageTargets ? Number((levels.get(band)||0)>=(languageTargets[band]||0)) : 0;
        const alreadySeen=Number(candidate.views>0 || recent.has(candidate.id));
        const rank = rotationHistory ?
          [alreadySeen,Number(recentMatch),candidate.views,rotationViews.get(candidate.rotation)||0,Number(overGeometry),rotations.get(candidate.rotation)||0,overBand,distance,balance,candidate.tie] : exposures ? [alreadySeen,candidate.views,Number(recent.has(candidate.id)),Number(overGeometry),familyCount,balance,candidate.tie] :
          [Number(recent.has(candidate.id)),balance,candidate.tie];
        // Soft targets are only for a full public training run. Prefer unseen
        // questions first, and never bypass a duplicate or a domain constraint.
        if(visualTarget != null){
          const picture=!!(candidate.row.figure||candidate.row.image);
          // Once the combined budget is exhausted prefer text among equally
          // fresh candidates. Never exclude the last available question.
          rank.splice(rotationHistory?2:1,0,Number(picture && figures>=visualLimit),
            Number(!!overTarget),Number(picture!==(figures<visualTarget)));
        }
        if (!bestRank || compareRank(rank,bestRank)<0) {
          bestRank = rank;
          best = candidate;
        }
      }
      if (!best) break;
      selected++;
      track(best);
      increment(levels,tier(best.row));
      if (best.domain) increment(domains,best.domain);
      geometryCount += Number(best.geometry);
      if(best.row.figure||best.row.image)figures++;
      yield best.row;
    }
  }

  function compareRank(left,right) {
    return left.reduce((order,value,index)=>order || value-right[index],0);
  }

  function reading(rows, count, { full = false, seen = [], exposures, random = Math.random, used = [],
    officialReading = false, rotationHistory } = {}) {
    const groups = new Map(), texts=new Map();
    const recent = new Set(seen.map(String));
    for (const row of rows) {
      if (!row.passageId || !row.passage || (full && row.practiceOnly)) continue;
      if (!texts.has(row.passage)) texts.set(row.passage,normalize(row.passage));
      const passage=texts.get(row.passage);
      if (!groups.has(passage)) groups.set(passage,{items:[],ids:new Set(),signatures:new Set(),families:new Set()});
      // Every row in this group has the same normalized text. Compare only
      // question-specific fields instead of rescanning whole passages in pairs.
      const group=groups.get(passage), id=canonical(row), key=signature({...row,passage:''}), template=family(row);
      if (group.ids.has(id) || group.signatures.has(key) || (template && group.families.has(template))) continue;
      group.items.push(row);
      group.ids.add(id);
      group.signatures.add(key);
      group.families.add(template);
    }
    if (exposures || officialReading) {
      const cache=selectionCache(seen,rotationHistory,exposures);
      const recentTexts=new Set(cache.history.map(row=>row.passage).filter(Boolean));
      const passages = [...groups.values()].map(group=>group.items).filter(group=>!full || group.length>=10);
      const chosen = [];
      let blocks = 0;
      while (passages.length && chosen.length<count) {
        const role = officialReading ? (blocks < 2 ? 'standalone' : 'paired') : null;
        const ranked = passages.flatMap((group,index)=>{
          if (role && !group.every(row=>row.readingRole===role && !row.practiceOnly)) return [];
          const items=select(group,Math.min(count-chosen.length,full?10:group.length),{cache,exposures,seen,random,rotationHistory,used:[...used,...chosen]});
          if (!items.length || (role && items.length!==10)) return [];
          const counts=items.map(row=>appearances(exposures,canonical(row)) || Number(recent.has(canonical(row))));
          return [{index,items,rank:[counts.filter(Boolean).length/items.length,Number(recentTexts.has(texts.get(group[0].passage))),
            counts.reduce((sum,value)=>sum+value,0)/Math.max(1,items.length),
            items.filter(row=>recent.has(canonical(row))).length/Math.max(1,items.length),-items.length,random()]}];
        }).sort((a,b)=>compareRank(a.rank,b.rank));
        const best=ranked[0];
        if (!best) break;
        // Preserve the author's sequence inside a complete reading unit.
        const source=passages[best.index];
        if(officialReading)best.items.sort((a,b)=>source.indexOf(a)-source.indexOf(b));
        chosen.push(...best.items);
        passages.splice(best.index,1);
        blocks++;
      }
      return chosen;
    }
    const ordered = [...groups.values()].map(group=>group.items).filter(group => !full || group.length >= 10)
      .map(group => ({ group, unseen: group.filter(row => !recent.has(canonical(row))).length, tie: random() }))
      .sort((a,b) => b.unseen - a.unseen || b.group.length - a.group.length || a.tie - b.tie);
    const chosen=[];
    for (const {group} of ordered) {
      if (chosen.length>=count) break;
      chosen.push(...select(group,Math.min(full?10:group.length,count-chosen.length),{seen,random,used:[...used,...chosen]}));
    }
    return chosen;
  }

  function verbal(rows,count,options={}) {
    const completion = row=>row.kind==='completion' || /^(complete|contrast|cause)/u.test(topicOf(row));
    const weights = options.full && count===30 ? {analogy:20,completion:10} : evidence?.verbal[options.language || 'ky']?.C?.reduce((total,form)=>({
      analogy:total.analogy+form.analogy, completion:total.completion+form.completion
    }),{analogy:0,completion:0});
    if (!weights) return select(rows,count,options);
    if (options.exposures && !options.full) return select(rows,count,{...options,distribution:{weights,classify:row=>completion(row)?'completion':'analogy'}});
    const target = quotas(weights,count);
    const analogies = rows.filter(row=>!completion(row));
    const completions = rows.filter(completion);
    const first = select(analogies,target.analogy,options);
    const second = select(completions,target.completion,{...options,used:[...(options.used||[]),...first]});
    const selected = [...first,...second];
    if (options.full || selected.length===count) return selected;
    return [...selected,...select(rows,count-selected.length,{...options,used:[...(options.used||[]),...selected]})];
  }

  function math(rows,count,options={}) {
    const left = rows.filter(row=>sectionOf(row)==='A');
    const right = rows.filter(row=>sectionOf(row)==='B');
    const seen = new Set(options.seen || []);
    const totalViews = pool=>pool.reduce((sum,row)=>sum+(options.exposures ? appearances(options.exposures,canonical(row)) : Number(seen.has(canonical(row)))),0);
    const aCount = Math.floor(count/2) + (count%2 && totalViews(left)<=totalViews(right)?1:0);
    const source = evidence?.byLanguage[options.language || 'ky'];
    const expectation = (section,size) => {
      const weights = source?.[section];
      return weights ? size * weights.geometry / Object.values(weights).reduce((sum,n)=>sum+n,0) : 0;
    };
    const expected = { A:expectation('A',aCount), B:expectation('B',count-aCount) };
    const size = Math.round(expected.A+expected.B);
    const limits = size ? quotas(expected,size) : { A:0,B:0 };
    const first = select(left,aCount,{...options,section:'A',geometryLimit:source ? limits.A : undefined});
    const second = select(right,count-aCount,{...options,used:first,section:'B',geometryLimit:source ? limits.B : undefined});
    return [...first,...second];
  }

  // Internal AGARTUU targets, not official quotas.
  const blueprint={
    A:{arithmetic:10,algebra:9,geometry:8,trigonometry:2,reasoning:1},
    B:{arithmetic:8,algebra:9,geometry:10,trigonometry:1,reasoning:2}
  };
  function mock(rows,count,{level='all', full=false, ...preferences}={}) {
    const selected=[], available=[];
    for (const section of 'ABCDE') {
      const pool=rows.filter(row=>(!full || !row.practiceOnly) && sectionOf(row)===section && (level==='all' || tier(row)===tier({level}) && tier(row)>0));
      const assemble=section==='D'?reading:section==='C'?verbal:select;
      const plan=full&&count===30&&blueprint[section];
      // Budget diagrams across both maths sections. Aim for the lower end
      // of the 15–20 training range so later attempts retain unseen figures.
      const illustrated=plan?selected.filter(x=>x.figure||x.image).length:0;
      const visualTarget=section==='A'?7:Math.max(0,15-illustrated);
      const part=assemble(pool,count,{...preferences,full,section,
        ...(plan?{distribution:{weights:plan,classify:domainOf},visualTarget,visualLimit:20-illustrated}:{}),used:selected,languageMix:!full && level==='all',
        officialReading:section==='D' && full && count===30});
      selected.push(...part);
      available.push(part.length);
    }
    return {selected,available};
  }

  function scoped(rows,count,{section,topic,level='all',...preferences}={}) {
    const pool=rows.filter(row=>(!section || sectionOf(row)===section) && (!topic || topicOf(row)===topic) &&
      (level==='all' || tier(row)===tier({level}) && tier(row)>0));
    const assemble=section==='D'?reading:section==='C'&&!topic?verbal:select;
    return assemble(pool,count,{...preferences,section,topicMode:Boolean(topic),languageMix:level==='all'});
  }

  const engine = { blueprint, select, selectStream, reading, verbal, math, mock, scoped, quotas, canonical, family, signature, conflicts, testConflicts,
    shuffleOptions, isGeometry, domainOf, topicOf, rotationFamily, recentPractice, mathReadiness };
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else global.AGARTUU_QUESTION_SELECTION = engine;
})(typeof window === 'undefined' ? globalThis : window);
