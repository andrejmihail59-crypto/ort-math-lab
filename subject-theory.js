(() => {
  'use strict';
  const bank = window.ORT15_SUBJECTS;
  const lessons = Object.fromEntries(Object.keys(bank).map(subject => [subject, []]));
  const normalize = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ');
  const promptKey = value => normalize(value).toLowerCase().replace(/[−–—]/g, '-').replace(/[?!.]+$/, '');
  const used = Object.fromEntries(Object.entries(bank).map(([subject, { rows }]) =>
    [subject, new Set(rows.map(row => promptKey(row[1])))]));
  const codes = new Set();

  function addQuestion(subject, topic, id, [question, answer, distractors, explanation, level = 'medium']) {
    const key = promptKey(question);
    const options = [answer, ...distractors];
    if (!question || !explanation || options.length !== 4 || new Set(options.map(normalize)).size !== 4 ||
      used[subject].has(key) || codes.has(id)) throw Error('Invalid or repeated subject question: ' + id);
    const slot = [...id].reduce((sum, char) => sum + char.codePointAt(0), 0) % 4;
    options.splice(0, 1);
    options.splice(slot, 0, answer);
    bank[subject].rows.push([topic, question, options, slot, explanation, level, id]);
    used[subject].add(key);
    codes.add(id);
  }

  function addLesson(subject, id, topic, theory, worked, questions) {
    lessons[subject].push({ id, topic, theory, worked });
    questions.forEach((question, index) => addQuestion(subject, topic, subject + '-' + id + '-' + (index + 1), question));
  }

  function addChapter(subject, id, topic, chapter, questions) {
    const existing = lessons[subject].find(lesson => lesson.id === id);
    if (existing && existing.topic !== topic) throw Error('Chapter topic mismatch: ' + id);
    if (existing) existing.chapter = chapter;
    else lessons[subject].push({ id, topic, chapter });
    questions.forEach((question, index) =>
      addQuestion(subject, topic, subject + '-chapter-' + id + '-' + (index + 1), question));
  }

  window.AGARTUU_SUBJECT_THEORY = lessons;
  window.AGARTUU_SUBJECT_CONTENT = { addLesson, addQuestion, addChapter };
})();
