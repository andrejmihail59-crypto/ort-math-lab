(function (global) {
  'use strict';

  const geometry = new Set(('cmp3 cmpgeo cmptri14 cmpcircle14 plane solid trig trigeq lines triangle pythag quadshape circle solidarea volumes coord coord3 symmetry angles14 vertical14 parallel14 parallel_same14 triang14 isosceles14 similar14 tri_area14 square14 rect14 parallelogram14 rhomb14 trap14 circlelen14 circlearea14 inscribed14 cube14 cuboid14 prism14 pyramid14 cylinder14 cone14 sphere14 spherearea14 cubearea14 cylarea14 origin_sym14 axis_sym14 translation14 vector14').split(' '));
  const normalize = value => String(value ?? '').normalize('NFC').toLowerCase().trim()
    .replace(/[−–]/gu, '-').replace(/[×·]/gu, '*').replace(/\s+/gu, ' ');
  const topicOf = row => row.topicId || row.topic || row.sec || row.section || '';
  const levelOf = row => row.difficulty || row.level || '';
  const canonical = row => String(row.canonicalId || row.id || signature(row));
  const verifiedFamilies = {
    700006:'pythagoras-hypotenuse', 700056:'pythagoras-hypotenuse',
    700011:'right-triangle-area', 700016:'numberline-absolute',
    700031:'radius-diameter', 710004:'rectangle-area'
  };
  const family = row => row.templateFamilyId || row.templateId || verifiedFamilies[row.id] || '';
  const isGeometry = row => row.domain === 'geometry' || geometry.has(topicOf(row));
  const signature = row => JSON.stringify([normalize(row.question ?? row.prompt), row.columns?.map(normalize),
    normalize(row.passage), row.figure || row.diagram?.kind || '']);

  function conflicts(row, selected) {
    return selected.some(other => canonical(row) === canonical(other) || signature(row) === signature(other) ||
      (family(row) && family(row) === family(other)));
  }

  function select(rows, count, { used = [], seen = [], topicMode = false, random = Math.random } = {}) {
    const recent = new Set(seen.map(String));
    const ids = new Set(), signatures = new Set(), families = new Set();
    const topics = new Map(), methods = new Map(), levels = new Map();
    const chosen = [];
    let geometryCount = 0;
    const limit = topicMode ? Infinity : Math.floor(count * 0.3);
    const describe = row => ({
      row, id:canonical(row), signature:signature(row), family:family(row),
      topic:topicOf(row), method:row.solutionPatternId, level:levelOf(row), geometry:isGeometry(row)
    });
    const increment = (map, key) => map.set(key, (map.get(key) || 0) + 1);
    function track(candidate) {
      ids.add(candidate.id);
      signatures.add(candidate.signature);
      if (candidate.family) families.add(candidate.family);
      increment(topics,candidate.topic);
      if (candidate.method) increment(methods,candidate.method);
    }
    used.map(describe).forEach(track);
    const pool = rows.map(row => ({ ...describe(row), tie:random() }));
    while (chosen.length < count) {
      let best;
      let bestRank = Infinity;
      for (const candidate of pool) {
        if (ids.has(candidate.id) || signatures.has(candidate.signature) || families.has(candidate.family) ||
          (candidate.geometry && geometryCount >= limit)) continue;
        const rank = Number(recent.has(candidate.id)) * 10000 + (methods.get(candidate.method) || 0) * 35 +
          (topics.get(candidate.topic) || 0) * 10 + (levels.get(candidate.level) || 0) * 2 + candidate.tie;
        if (rank < bestRank) {
          bestRank = rank;
          best = candidate;
        }
      }
      if (!best) break;
      chosen.push(best.row);
      track(best);
      increment(levels,best.level);
      geometryCount += Number(best.geometry);
    }
    return chosen;
  }

  function reading(rows, count, { full = false, seen = [], random = Math.random } = {}) {
    const groups = new Map();
    const recent = new Set(seen.map(String));
    for (const row of rows) {
      if (!row.passageId || !row.passage) continue;
      const passage = normalize(row.passage);
      const group = groups.get(passage) || [];
      if (!conflicts(row, group)) group.push(row);
      groups.set(passage, group);
    }
    const ordered = [...groups.values()].filter(group => !full || group.length >= 10)
      .map(group => ({ group, unseen: group.filter(row => !recent.has(canonical(row))).length, tie: random() }))
      .sort((a,b) => b.unseen - a.unseen || b.group.length - a.group.length || a.tie - b.tie);
    return ordered.flatMap(({ group }) => {
      const prioritized = [...group].sort((a,b) => Number(recent.has(canonical(a))) - Number(recent.has(canonical(b))));
      return full ? prioritized.slice(0,10) : prioritized;
    }).slice(0, count);
  }

  const engine = { select, reading, canonical, family, signature, conflicts, isGeometry };
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else global.AGARTUU_QUESTION_SELECTION = engine;
})(typeof window === 'undefined' ? globalThis : window);
