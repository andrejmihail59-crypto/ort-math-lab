// Сервер тарапта суроо банкын жүктөйт (браузердик файлдарды vm аркылуу окуйт).
const fs=require('fs'),path=require('path'),vm=require('vm');
const FILES=['bank7.js','topics.js','topics14.js','curriculum16.js','curriculum193.js','ru-bank72.js','ort191-math.js','ort192-math.js','ort193-questions.js','ort194-questions.js','ort194-rotation.js','ort1942-ky.js','ort213-practice.js','ort214-math.js','ort214-kyrgyz.js','ort215-math.js','ort215-kyrgyz.js','ort216-math.js','ort216-kyrgyz.js','ort217-math.js','ort217-kyrgyz.js','ort217b-math.js','ort217b-verbal.js','ort217c-math.js','ort217c-verbal.js','ort217d-math.js','ort217d-verbal.js','ort217e-reading.js','ort217f-math.js','ort217f-verbal.js','ort23.js','ort25.js','ort25-reading.js','ort26.js'];
const sandbox={window:{}};vm.createContext(sandbox);
for(const f of FILES){const p=path.join(__dirname,f);if(fs.existsSync(p))vm.runInContext(fs.readFileSync(p,'utf8'),sandbox,{filename:f})}
const build = require('./bank_core.js');
const primary = build(sandbox.window);
const ruEdition = build({ ORT_BANK_V7: sandbox.window.ORT_RU72, ORT_TOPICS: primary.topics });
module.exports = { ...primary, russian:ruEdition.all, withheld:{ky:primary.withheld,ru:ruEdition.withheld}, rawCounts: { ky: sandbox.window.ORT_BANK_V7.length, ru: sandbox.window.ORT_RU72.length } };
