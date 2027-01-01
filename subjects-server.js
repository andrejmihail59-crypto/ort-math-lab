'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const context = { window: {} };
vm.createContext(context);
for (const file of ['subject15-bank.js', 'subject-theory.js', 'subject-lessons-stem.js', 'subject-lessons-humanities.js', 'subject-lessons-languages.js', 'subject-number-practice.js',
  'subject-chapters-stem.js', 'subject-chapters-humanities.js', 'subject-chapters-languages.js', 'subject-syllabus17.js', 'subject-foundations21.js', 'subject-practice213.js','subject-practice214.js','subject23.js','subject31.js','subject32.js','subject33.js','subject-additions33.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}
const archive = require('./legacy-archive17');
for (const [id, subject] of Object.entries(context.window.ORT15_SUBJECTS)) {
  const excluded = new Set(archive[id] || []);
  subject.activeRows = subject.rows.filter((_row, index) => !excluded.has(String(index)));
}
const subjects = context.window.ORT15_SUBJECTS;
Object.defineProperty(subjects, 'hasLesson', { value(subject, id) {
  const courses = context.window.AGARTUU_SUBJECT_THEORY;
  return Object.hasOwn(courses, subject) && courses[subject].some(lesson => lesson.id === id);
} });
Object.defineProperty(subjects, "translation", {value: row => context.window.AG33_TRANSLATION(row)});
Object.defineProperty(subjects, "kyEdition", {value: row => context.window.AG33_KY(row)});
module.exports = subjects;
