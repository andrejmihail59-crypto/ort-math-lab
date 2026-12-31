(function (global) {
  'use strict';
  const aliases = { analogy_whole14:'analogy_part', analogy_func14:'analogy_tool',
    comma_address14:'address', comma_uniform14:'uniform' };
  const review = new Set(['set','vector14','prog','arithprog14','geomprog14']);
  const corrected = { trig:'trigonometry', trigeq:'trigonometry', coord:'geometry' };
  const added = [
    { id:'incircle193', sec:'B', title:'Үч бурчтукка ичтен сызылган айлана',
      summary:'Биссектрисалар жана жактарга чейинки тең аралыктар.', icon:'○' },
    { id:'circumcircle193', sec:'B', title:'Үч бурчтукка сырттан сызылган айлана',
      summary:'Орто перпендикулярлар жана чокуларга чейинки тең аралыктар.', icon:'○' }
  ];
  const titleRu = { incircle193:'Окружность, вписанная в треугольник',
    circumcircle193:'Окружность, описанная около треугольника' };
  const canonical = id => Object.hasOwn(aliases,id) ? aliases[id] : id;
  const related = id => [canonical(id),...Object.keys(aliases).filter(key=>aliases[key]===canonical(id))];
  function status(id) {
    if (Object.hasOwn(aliases,id)) return 'merged';
    if (review.has(id)) return 'review';
    if (added.some(row=>row.id===id)) return 'added';
    return 'retained';
  }
  const reference = {
    A:'2026 RU pp. 10–13; open sample A forms 19,20,58,59',
    B:'2026 RU pp. 10–13; open sample B forms 21,22,61,62',
    C:'2026 RU pp. 14–15; open sample C forms 27,28,65,66',
    D:'2026 RU pp. 15–16; open sample D forms 55,57,63,64',
    E:'2026 RU pp. 16–17; 2021 KG pp. 15–16; open samples 43,44,67,68'
  };
  const info = { aliases, review, corrected, added, titleRu, canonical, related, status, reference };
  if (typeof module==='object' && module.exports) module.exports = info;
  else {
    global.AGARTUU_CURRICULUM193 = info;
    if (global.ORT_TOPICS) global.ORT_TOPICS.push(...added.map(row=>({...row,explain:[],examples:[]})));
  }
})(typeof window==='undefined'?globalThis:window);
