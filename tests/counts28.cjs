'use strict';
// The 27.0 checkpoint has 1,210 paired IDs. The two catalogues are
// independent of the learner-facing code which imports the questions.
const fs=require('node:fs'),path=require('node:path');
const rows=(name,index)=>fs.readFileSync(path.join(__dirname,'../docs/'+name+'.csv'),'utf8')
  .trim().split(/\r?\n/).slice(1).map(line=>line.split(',')[index]);
const ids=rows('registry28',4).concat(rows('originals28',0));
exports.ids=ids;
exports.size=language=>({ky:3029,ru:1641})[language]+new Set(ids).size-require('../bank-server').withheld[language].length;
