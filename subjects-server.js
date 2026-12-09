'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'subject15-bank.js'), 'utf8'), context);
module.exports = context.window.ORT15_SUBJECTS;
