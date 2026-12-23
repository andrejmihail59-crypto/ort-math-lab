'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const bank=require('../managed-question-bank17-server'),format=require('../question-format1942');
const {inspect}=require('../question-audit-server');

test('A hundred authored analogies have short prompts and retain the intended target after loading',()=>{
  const targetKy=[
    'капкак','оюу','үнөмчүл','чочуу','аңчылык кылуу','тиштүү','жеңүү','үзүлүү','күзгү','бүркүт',
    'күрөк','кадам шилтөө','сүрөт','өрүк','кооз','курчутуу','меринос','эгин','чоң эне','секунда',
    ...'желкендүү кеме|жазуу|жарыялоо|суусоо|туурасынан түз багыт|майнапсыз|ысырапкорлук|сүрөт|соната|үн|алгачкы спектакль|жазуу|үндүн катуулугу|суу каптоо|арал|кароо|жазуу жүзүндө|түстүү чел|ампер|чек ара|бузук жер|муздоо|көбөйтүндү|тоо|жез|магниттик касиет|ыр|нөшөр|дөңгөлөк камерасы|жолдун бүтөлүшү|жүйө|каттоо|жарыш жолу|бетон калыбы|жүргөн жол|жашыруун|сүрөт|каршы пикир|чыны|калтыроо|таман|таңгактоо|калыптанган көчүрмө|спектрге ажыратуу|кар күрткүсү|көтөрүлүү|эстрада|кыштар|Ысык-Көл|жомок аягы|окуялар|карандаштын изи|карыз алуучу|кристалл|күн|жашыруун|балтыр|текшерүү|термин|коргоочулар|ток|төөнөгүч|шамалдын эпкини|өтүк|кайталанган|кайнаган|жыйынтык|убакыт|алтоо|баскыч|салыштыруу|ысым|бөлүк|кысылуу|эки ача маани|одуракай|барабан|жетилүү|байланыштар|жеке кабинет'.split('|')
  ];
  const targetRu=[
    ...'крышка|резьба|экономный|вздрогнуть|охотиться|зубчатая|победить|порваться|зеркало|беркут|пила|первые шаги|картина|абрикос|прекрасный|заточить|меринос|колосья|бабушка по отцу|секунда'.split('|'),
    'парусник','запись','публикация','жажда','горизонталь','напрасный','расточительность','картина','соната','звук',
    'премьера','надпись','громкость','затопление','остров','рассмотрение','письменный','радужка','ампер','граница',
    'неисправность','охлаждение','произведение','горы','медь','магнитные свойства','стихотворение','ливень','камера','затор',
    'довод','протоколирование','дистанция','опалубка','путь','скрытый','изображение','возражение','чашка','дрожь',
    'стопа','упаковка','слепок','разложение','сугроб','подняться','эстрада','кирпичи','Иссык-Куль','концовка',
    'события','штрихи','заёмщик','кристалл','день','тайно','голень','проверка','термин','защитники',
    'ток','брошь','порывы','сапог','повторный','раскалённый','итог','время','шестёрка','ступень',
    'сверка','имя','деление','сжатие','неоднозначность','шероховатый','барабан','зрелость','связи','учётная запись'
  ];
  const ids=new Map();
  const {canonical}=require('../question-selection19');
  for(const lang of ['ky','ru']){
    const all=bank.teacherRows(null,lang);
    const rows=all.filter(r=>String(r.id).startsWith('ort26-pair-'));
    assert.equal(rows.length,100);
    const targets=lang==='ky'?targetKy:targetRu;
    assert.deepEqual(inspect(rows,lang).findings,[]);
    const prompts=all.filter(r=>r.sec==='C').map(r=>format.prompt(r,lang).toLowerCase().replace(/\s/g,''));
    for(const row of rows){
      const id=row.canonicalId;
      assert.equal(canonical(row),id);
      const meta=[row.answer,row.topic,row.level,row.sec];
      if(lang==='ky')ids.set(id,meta);
      else assert.deepEqual(ids.get(id),meta,id);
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
