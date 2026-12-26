(() => {
  'use strict';

  const sections = Object.freeze({
    A: { ky: 'Сандык салыштыруу', ru: 'Количественные сравнения', max: 34 },
    B: { ky: 'Математика', ru: 'Математика', max: 33 },
    C: { ky: 'Аналогия жана сүйлөм толуктоо', ru: 'Аналогии и дополнение предложений', max: 63 },
    D: { ky: 'Окуп түшүнүү', ru: 'Чтение и понимание', max: 58 },
    E: { ky: 'Грамматика', ru: 'Грамматика', max: 57 }
  });
  const subjectVersion = 'agartuu-subject-practice-150-v1';
  const mainVersion = 'agartuu-main-practice-245-v1';
  const source = '/study-guide.html#official';
  const practiceCounts = Object.freeze({ A: 30, B: 30, C: 30, D: 30, E: 30, subject: 30 });

  function calculate(kind, answers) {
    if (!['main', 'subject'].includes(kind) || !answers || typeof answers !== 'object') return null;
    const limits = kind === 'main' ? Object.entries(sections).map(([key, section]) => [key, section.max]) : [['subject', 150]];
    const rows = [];
    for (const [key, maximum] of limits) {
      const entry = answers[key];
      if (!entry || ![entry.total, entry.correct, entry.incorrect].every(Number.isInteger) ||
          entry.total < 1 || entry.total > 200 || entry.correct < 0 || entry.incorrect < 0 ||
          entry.correct + entry.incorrect > entry.total) return null;
      const { total, correct, incorrect } = entry;
      rows.push({ key, total, correct, incorrect, unanswered: total - correct - incorrect,
        percent: Math.round(100 * correct / total), raw: maximum * correct / total, maximum });
    }
    const sum = field => rows.reduce((acc, row) => acc + row[field], 0);
    return {
      kind, rows, total: sum('total'), correct: sum('correct'), incorrect: sum('incorrect'),
      unanswered: sum('unanswered'), percent: Math.round(sum('correct') / sum('total') * 100),
      score: Math.round(sum('raw')), maximum: sum('maximum'), source,
      version: kind === 'main' ? mainVersion : subjectVersion
    };
  }

  function calculatePractice(kind, correct) {
    if (!correct || !['main', 'subject'].includes(kind)) return null;
    const keys = kind === 'main' ? Object.keys(sections) : ['subject'];
    const answers = Object.fromEntries(keys.map(key => [key, { total: practiceCounts[key], correct: correct[key], incorrect: 0 }]));
    return calculate(kind, answers);
  }

  function reportGroups(items, select) {
    const groups = new Map();
    for (const item of items) {
      const key = select(item);
      if (!key) continue;
      const count = groups.get(key) || { key, total: 0, answered: 0, correct: 0, seconds: 0 };
      count.total++;
      count.answered += Number(item.chosen !== null);
      count.correct += Number(item.correct);
      count.seconds += item.seconds;
      groups.set(key, count);
    }
    return [...groups.values()].map(group => ({
      ...group, percent: group.answered >= 3 ? Math.round(100 * group.correct / group.answered) : null
    }));
  }

  function makePlan(sections, days) {
    if (![7, 14, 30].includes(days)) return [];
    const measured = sections.filter(section => section.percent !== null);
    if (!measured.length) return [];
    const ordered = [...measured].sort((a, b) => a.percent - b.percent);
    // Reserve one extra place for the weakest section in each rotation.
    const rotation = [...ordered, ordered[0]];
    return Array.from({ length: days }, (_, index) => ({
      day: index + 1, section: rotation[index % rotation.length].key,
      activity: (index + 1) % 7 === 0 ? 'review' : 'practice'
    }));
  }
  const api = { sections, practiceCounts, calculate, calculatePractice, reportGroups, makePlan };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.AGARTUU_SMART_CORE = api;
})();
