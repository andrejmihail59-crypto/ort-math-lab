'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const bank=require('../managed-question-bank17-server'),format=require('../question-format1942');
const {inspect}=require('../question-audit-server');

test('A hundred authored analogies have short prompts and retain the intended target after loading',()=>{
  const targets=[
    'капкак','оюу','үнөмчүл','чочуу','аңчылык кылуу','тиштүү','жеңүү','үзүлүү','күзгү','бүркүт',
    'күрөк','кадам шилтөө','сүрөт','өрүк','кооз','курчутуу','меринос','эгин','чоң эне','секунда',
    'парусник','запись','публикация','жажда','горизонталь','напрасный','расточительность','картина','соната','звук',
    'премьера','надпись','громкость','затопление','остров','рассмотрение','письменный','радужка','ампер','граница',
    'неисправность','охлаждение','произведение','горы','медь','магнитные свойства','стихотворение','ливень','камера','затор',
    'довод','протоколирование','дистанция','опалубка','путь','скрытый','изображение','возражение','чашка','дрожь',
    'стопа','упаковка','слепок','разложение','сугроб','подняться','эстрада','кирпичи','Иссык-Куль','концовка',
    'события','штрихи','заёмщик','кристалл','сутки','тайно','голень','проверка','термин','защитники',
    'ток','брошь','порывы','сапог','повторный','раскалённый','итог','время','шестёрка','ступень',
    'сверка','имя','деление','сжатие','неоднозначность','шероховатый','барабан','зрелость','связи','учётная запись'
  ];
  const ids=new Set();
  for(const lang of ['ky','ru']){
    const all=bank.teacherRows(null,lang);
    const rows=all.filter(r=>String(r.id).startsWith('ort26-'));
    assert.equal(rows.length,lang==='ky'?20:80);
    assert.deepEqual(inspect(rows,lang).findings,[]);
    const prompts=all.filter(r=>r.sec==='C').map(r=>format.prompt(r,lang).toLowerCase().replace(/\s/g,''));
    for(const row of rows){
      const id=row.canonicalId;
      ids.add(id);
      assert.equal(row.options.length,4);
      assert.equal(new Set(row.options).size,4);
      for(const text of [row.question,...row.options])assert.match(text,/^[\p{L} -]{1,22} : [\p{L} -]{1,22}$/u,id);
      assert.equal(prompts.filter(p=>p===row.question.toLowerCase().replace(/\s/g,'')).length,1,id);
      assert.equal(row.options[row.answer].split(' : ')[1],targets[Number(id.slice(-3))-1],id);
      assert(row.explanation.length>55);
      assert(!row.practiceOnly);
    }
    const prior=all.find(r=>r.id==='ort213-'+lang+'-instrument-sample');
    assert.equal(format.prompt(prior,lang),lang==='ky'?'амперметр : ток күчү':'амперметр : сила тока');
  }
  assert.equal(ids.size,100);
  assert.equal(format.notation('√144'),String.raw`\(\sqrt{144}\)`);
});
