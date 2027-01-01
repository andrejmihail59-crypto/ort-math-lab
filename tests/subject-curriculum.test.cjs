'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const subjects = require('../subjects-server');

const legacyContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../subject15-bank.js'), 'utf8'), legacyContext);
const legacy = legacyContext.window.ORT15_SUBJECTS;
const normal = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ');
const number = value => Number(value.replaceAll('−', '-').replace(',', '.'));
const extract = question => (question.replace(/−\s+(?=\d)/g, '−').match(/[−-]?\d+(?:,\d+)?/g) || []).map(number);

const exact = {
  ratio: ([total, a, b]) => total * b / (a + b),
  system: question => {
    const [a, , b] = extract(question);
    return (a + b) / 3;
  },
  composition: ([a, minusB, t]) => a * (t ** 2 + minusB),
  mean: values => values.reduce((a, b) => a + b, 0) / values.length,
  slope: ([x1, y1, x2, y2]) => (y2 - y1) / (x2 - x1),
  similarity: ([, ratio, small]) => small * ratio ** 2,
  geometric: question => {
    const [a, ratio, index] = question.match(/b₁=(\d+), q=(\d+)\. (\d+)-/).slice(1).map(Number);
    return Array.from({ length: index - 1 }).reduce(value => value * ratio, a);
  },
  remainder: ([negativeA, b, negativeX]) => negativeX ** 2 - negativeA * negativeX + b,
  accelerated: question => {
    const [velocity, acceleration, time] = question.match(/v₀=(\d+) м\/с, a=(\d+) м\/с², t=(\d+) с/).slice(1).map(Number);
    return (velocity + (velocity + acceleration * time)) * time / 2;
  },
  pressure: ([force, area]) => force / area,
  buoyancy: ([litres, density, gravity]) => (litres / 1000) * density * gravity,
  parallel: ([a, b]) => 1 / (1 / a + 1 / b),
  melting: ([mass, heat]) => mass * heat,
  spring: ([k, cm]) => cm / 100 * k,
  moment: ([force, arm]) => force * arm,
  frequency: ([time, repetitions]) => repetitions / time,
  neutrons: ([mass, atomic]) => mass - atomic,
  ions: ([protons, charge]) => protons - charge,
  dilution: ([before, concentration, after]) => concentration * before / after,
  hydrogen: (values, question) => {
    const baseline = 2 * values[0] + 2;
    return baseline - (question.includes('кадимки алкан') ? 0 : question.includes('кадимки алкен') ? 2 : 4);
  },
  'mass-mixture': ([co, oxygen, massCO, massO]) => co * massCO + oxygen * massO,
  'mixture-percent': ([massA, a, massB, b]) => (massA * a + massB * b) / (massA + massB)
};

test('all nine expanded banks retain legacy indexes and contain unique, valid author questions', () => {
  const ids = new Set();
  let generated = 0;
  for (const [key, { rows }] of Object.entries(subjects)) {
    const before = legacy[key]?.rows || [];
    assert.deepEqual(JSON.parse(JSON.stringify(rows.slice(0, before.length))), JSON.parse(JSON.stringify(before)));
    assert(rows.length > before.length);
    assert(new Set(rows.map(row => row[0])).size > new Set(before.map(row => row[0])).size);
    assert.equal(new Set(rows.map(row => normal(row[1]))).size, rows.length, key);
    for (const [topic, question, options, answer, explanation, level, id] of rows) {
      assert(topic && question && explanation, question);
      assert.equal(options.length, 4, question);
      assert.equal(new Set(options.map(normal)).size, 4, question);
      assert(Number.isInteger(answer) && answer >= 0 && answer < 4, question);
      assert(!level || ['easy', 'medium', 'hard','advanced'].includes(level), question);
      if (!id) continue;
      assert(!ids.has(id), id);
      ids.add(id);
      const match = id.match(/-number-(.+)-\d+$/);
      if (!match) continue;
      const rule = exact[match[1]];
      assert.equal(typeof rule, 'function', id);
      const expected = ['system', 'geometric', 'accelerated'].includes(match[1])
        ? rule(question) : rule(extract(question), question);
      assert(Math.abs(number(options[answer]) - expected) < .000001,
        `${id}: ${question} -> ${options[answer]}, recomputed ${expected}`);
      generated++;
    }
  }
  assert.equal(generated, 528);
  assert.equal([...ids].filter(id => !id.includes('-chapter-')).length, 744 + 48 + 24 + 14 + 64 + 29 + require('../subject32').length + require('../subject-additions33').length);
});

const oldMath = {
  'Сызыктуу теңдемелер': ([a, b, total]) => (total - b) / a,
  'Квадраттык теңдемелер': ([b, c], option) => {
    const [x, y] = option.split(';').map(number);
    return x + y === -b && x * y === c;
  },
  'Сызыктуу барабарсыздыктар': ([a, b], option) => option === 'x < ' + b / a,
  'Модулдуу теңдемелер': ([negativeC, d], option) => {
    const roots = option.split(';').map(number);
    return roots.length === 2 && roots[0] !== roots[1] && roots.every(x => Math.abs(x + negativeC) === d);
  },
  'Туунду': ([a, b, t]) => 2 * a * t + b,
  'Прогрессия': ([a, d]) => a + 7 * d,
  'Векторлор': ([a, b, c, d]) => a * c + b * d,
  'Стереометрия': ([a, b, c]) => a * b * c,
  'Пифагор теоремасы': ([a, b]) => Math.hypot(a, b),
  'Комбинаторика': ([n]) => n * (n - 1) / 2,
  'Интеграл': ([a, b]) => a + b / 2
};
const product = ([a, b]) => a * b;
const oldPhysics = {
  'Кинематика': product, 'Динамика': product, 'Импульс': product,
  'Механикалык жумуш': product, 'Потенциалдык энергия': ([a, b, g]) => a * b * g,
  'Ом закону': product, 'Электр кубаттуулугу': product, 'Толкундар': product,
  'Жылуулук саны': ([mass, delta, specific]) => mass * delta * specific
};
const oldChemistry = {
  'Моль жана масса': product,
  'Заттын саны': ([mass, molar]) => mass / molar,
  'Эритмелер': ([salt, water]) => salt / (salt + water) * 100,
  'Атом түзүлүшү': ([protons]) => protons,
  'Стехиометрия': ([, , hydrogen]) => hydrogen / 2,
  'Эритменин концентрациясы': ([moles, volume]) => moles / volume
};

test('independent rules recalculate the 520 original STEM generator answers', () => {
  let count = 0;
  for (const [name, rules] of Object.entries({ math: oldMath, physics: oldPhysics, chemistry: oldChemistry })) {
    for (const [topic, prompt, options, answer, , level] of legacy[name].rows) {
      if (!level) continue;
      const expected = rules[topic](extract(prompt), options[answer]);
      if (typeof expected === 'boolean') assert(expected, prompt + ' -> ' + options[answer]);
      else assert(Math.abs(number(options[answer]) - expected) < .000001, prompt + ' -> ' + options[answer] + ' expected ' + expected);
      count++;
    }
  }
  assert.equal(count, 520);
});


test('Beta 3 chapters add 15 worked cases each and preserve the complete Beta 2 bank prefix', () => {
  const context = { window: {} };
  vm.createContext(context);
  const base = [
    'subject15-bank.js', 'subject-theory.js', 'subject-lessons-stem.js',
    'subject-lessons-humanities.js', 'subject-lessons-languages.js', 'subject-number-practice.js'
  ];
  const expanded = ['subject-chapters-stem.js', 'subject-chapters-humanities.js', 'subject-chapters-languages.js','subject-syllabus17.js','subject-foundations21.js','subject-practice213.js','subject-practice214.js','subject23.js','subject31.js','subject32.js','subject33.js','subject-additions33.js'];
  const load = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
  base.forEach(load);
  const before = Object.fromEntries(Object.entries(context.window.ORT15_SUBJECTS).map(([subject, { rows }]) =>
    [subject, JSON.stringify(rows)]));
  expanded.forEach(load);
  const browserBank = context.window.ORT15_SUBJECTS;
  const chapters = context.window.AGARTUU_SUBJECT_THEORY;
  let count = 0;
  for (const [subject, { rows }] of Object.entries(browserBank)) {
    const oldRows = JSON.parse(before[subject] || '[]');
    assert.equal(JSON.stringify(rows.slice(0, oldRows.length)), before[subject] || '[]');
    assert.equal(JSON.stringify(rows), JSON.stringify(subjects[subject].rows));
    const activeTopics = new Set(subjects[subject].activeRows.map(row => row[0]));
    assert.deepEqual([...activeTopics].filter(topic => !chapters[subject].some(lesson => lesson.topic === topic)), [], subject);
    for (const lesson of chapters[subject].filter(row => row.id.startsWith('foundation-'))) {
      assert(activeTopics.has(lesson.topic), lesson.topic);
      assert(lesson.theory[0] && lesson.worked[1] && lesson.pitfall && lesson.translation.pitfall, lesson.topic);
    }
    const lessons = chapters[subject].filter(lesson => lesson.chapter);
    if (subject==='geography') assert.equal(chapters.geography.length,3);
    else assert(lessons.length >= 1, subject);
    count += lessons.length;
    for (const { id, topic, chapter } of lessons) {
      assert(chapter.sections.length >= 3 && chapter.rules.length && chapter.mistakes.length, topic);
      assert(chapter.visual?.chart?.length || chapter.visual?.flow?.length, topic);
      assert(chapter.exercises.length >= 2, topic);
      assert(chapter.examples.length >= 15 && chapter.examples.length <= 30, topic);
      assert.equal(new Set(chapter.examples.map(([prompt]) => normal(prompt))).size, chapter.examples.length);
      assert(chapter.examples.every(([prompt, steps]) => prompt && steps.length >= 2 && steps.every(Boolean)), topic);
      assert(rows.some(row => row[0] === topic && row[6]?.startsWith(subject + '-chapter-' + id + '-')), topic);
    }
  }
  assert.equal(count, 13);
});
