/* Item classifications only. Source prompts, diagrams, choices and keys are not included. */
(function (global) {
  'use strict';
  // Each token is the primary topic/solution family and estimated reasoning level.
  // A colon separates level 1 (direct), 2 (linked steps), 3 (case or proof). Estimates are not CEATM calibration.
  const a1 = 'signed:1 fractions:1 ratio:2 fractions:2 roots:2 triangleArea:2 powers:1 inequalities:2 coordinates:1 roots:2 mean:2 fractions:2 inequalities:2 angles:2 perimeter:2 graphs:1 fractions:1 inequalities:2 signed:2 graphs:2 inequalities:2 identities:2 circles:2 ratio:2 trapezoid:2 factorial:2 logarithms:2 trigonometry:2 operations:2 powers:2';
  const a2 = 'decimals:1 decimals:1 powers:1 fractions:2 equations:1 arithmetic:1 fractions:1 angles:2 fractions:2 roots:1 angles:2 coordinates:2 inequalities:2 signed:1 graphs:2 percent:1 sequences:2 operations:2 powers:2 absolute:2 ratio:2 angles:2 polygons:2 powers:2 range:1 trapezoid:3 powers:2 perimeter:3 inequalities:2 space:3';
  const b1 = 'signed:1 percent:1 charts:1 fractions:2 angles:1 identities:2 parity:2 powers:1 segments:2 graphs:1 graphs:2 algebra:1 angles:3 identities:3 work:2 triangles:2 probability:2 remainder:2 mode:1 space:3 absolute:2 systems:3 circles:2 powers:2 parity:3 sequences:2 coordinates:2 perimeter:3 operations:2 triangles:3';
  const b2 = 'equations:1 arithmetic:1 algebra:2 table:2 algebra:2 decimals:1 equations:1 median:2 powers:2 coordinates:1 powers:2 charts:2 charts:2 angles:2 remainder:2 ratio:2 coordinates:2 triangles:3 ratio:2 algebra:2 parallelogram:2 roots:2 parity:3 trapezoid:3 powers:2 probability:2 sequences:2 space:3 algebra:3 digits:2';
  const forms = [
    ['A','ru',19,a1],['A','ky',20,a1],['A','ru',58,a2],['A','ky',59,a2],
    ['B','ru',21,b1],['B','ky',22,b1],['B','ru',61,b2],['B','ky',62,b2,[56,57]]
  ];
  const byLanguage = { ky:{ A:{},B:{} }, ru:{ A:{},B:{} } };
  const domains = {
    arithmetic:'signed fractions ratio roots powers factorial decimals arithmetic percent parity remainder work digits',
    algebra:'inequalities graphs algebra identities logarithms equations sequences absolute systems',
    geometry:'triangleArea coordinates angles perimeter circles trapezoid polygons space segments triangles parallelogram',
    trigonometry:'trigonometry',
    reasoning:'mean operations range charts probability mode table median'
  };
  const group = Object.fromEntries(Object.entries(domains).flatMap(([domain,topics])=>topics.split(' ').map(topic=>[topic,domain])));
  const items = forms.flatMap(([section,language,variant,tokens,missing=[]])=>tokens.split(' ').flatMap((token,index)=>{
    const number=index+(section==='A'?1:31);
    if (missing.includes(number)) return [];
    const [topic,difficulty]=token.split(':');
    const domain=group[topic];
    const counts=byLanguage[language][section];
    counts[domain]=(counts[domain] || 0)+1;
    return [{ section,language,variant,number,topic,domain,difficulty:Number(difficulty) }];
  }));
  const verbal = {
    ky:{ C:[{variant:28,analogy:20,completion:10},{variant:66,analogy:20,completion:10}], D:[57,64], E:[44,68] },
    ru:{ C:[{variant:27,analogy:20,completion:10},{variant:65,analogy:20,completion:10}], D:[55,63], E:[43,67] }
  };
  // Descriptive coding of visible verbal material. Subtopic samples do not set production quotas.
  const verbalTopics = {
    analogy2: {
      ru:'part contrast peer result setting result unit specialist sequence material contrast peer sequence contrast property type synonym type type type',
      ky:'result property sequence synonym result part property source type contrast sequence result type synonym setting container instrument type synonym instrument'
    },
    reading: {
      55:['unclassified','language','unclassified'], 57:['unclassified','unclassified','culture'],
      63:['animal-learning','snow-and-avalanches','life-on-planets'],
      64:['historical-language','literary-biography','reader-identification']
    },
    grammarExamples: {
      67:{ punctuation:[11,16,23,28], spelling:[18,27,29], expression:[2,3,10,13,14,24,30], syntax:[9,12,20,22] },
      68:{ punctuation:[13,28], morphology:[14,15,18], expression:[10,19], register:[4], spelling:[12] }
    }
  };
  const evidence = { byLanguage, items, verbal, verbalTopics };
  if (typeof module === 'object' && module.exports) module.exports = evidence;
  else global.AGARTUU_CEATM_EVIDENCE = evidence;
})(typeof window === 'undefined' ? globalThis : window);
