// Сервер тарапта суроо банкын жүктөйт (браузердик файлдарды vm аркылуу окуйт).
const fs=require('fs'),path=require('path'),vm=require('vm');
const FILES=['bank7.js','topics.js','topics14.js'];
const sandbox={window:{}};vm.createContext(sandbox);
for(const f of FILES){const p=path.join(__dirname,f);if(fs.existsSync(p))vm.runInContext(fs.readFileSync(p,'utf8'),sandbox,{filename:f})}
module.exports=require('./bank_core.js')(sandbox.window);
