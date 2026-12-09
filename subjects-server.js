'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const context = { window: {} };
vm.createContext(context);
for (const file of ['subject15-bank.js', 'subject-theory.js', 'subject-lessons-stem.js', 'subject-lessons-humanities.js', 'subject-lessons-languages.js', 'subject-number-practice.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}
module.exports = context.window.ORT15_SUBJECTS;
