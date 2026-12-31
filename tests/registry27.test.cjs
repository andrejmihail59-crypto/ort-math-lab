'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),{createHash}=require('node:crypto');
const window={ORT_BANK_V7:[],ORT_RU72:[]};
vm.runInNewContext(fs.readFileSync(require.resolve('../ort26'),'utf8'),{window});
const rows=fs.readFileSync(require.resolve('../docs/registry27.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
const originals=fs.readFileSync(require.resolve('../docs/originals27.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
originals.push(...fs.readFileSync(require.resolve('../docs/originals28.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(',')));
const continued=fs.readFileSync(require.resolve('../docs/registry28.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
test('27 · every new KY/RU practice pair has one distinct worksheet position and legacy edits are limited to approved bilingual corrections',()=>{
  const ids=rows.map(r=>r[3]);
  assert.equal(new Set(ids).size,rows.length);
  assert.equal(new Set(rows.map(([pdf,page,num,,sec])=>[pdf,page,num,sec].join('/'))).size,rows.length);
  for(const [edition,bank] of [window.ORT_BANK_V7,window.ORT_RU72].entries()){
    const map=new Map(bank.map(r=>[r.canonicalId,r]));
    assert.equal(map.size,bank.length);
    assert.equal(bank.length,850+rows.length+originals.length+continued.length);
    for(const [pdf,page,num,id,sec,topic,match,review,pub] of rows){
      const row=map.get(id);
      assert(row && pdf && +page>0 && +num>0 && match,id);
      assert.deepEqual([row.sec,row.topic,review,pub],[sec,topic,'bilingual-reviewed','practice'],id);
      assert.equal(row.id,id+(edition?'-ru':'-ky'));
      map.delete(id);
    }
    for(const [id,sec,topic,source,edition,pub] of originals){
      const row=map.get(id);
      assert(row&&row.origin==='original',id);
      assert.deepEqual([row.sec,row.topic,source,edition,pub],[sec,topic,'original','paired','practice']);
      assert.equal(row.id,id+(bank===window.ORT_BANK_V7?'-ky':'-ru'));
      assert.equal(row.answer,(bank===window.ORT_BANK_V7?window.ORT_RU72:window.ORT_BANK_V7).find(x=>x.canonicalId===id).answer);
      map.delete(id);
    }
    for(const [pdf,page,num,sec,id,skill,level,status] of continued){
      const row=map.get(id);
      assert(row&&pdf&&+page>0&&+num>0&&skill&&status==='skill',id);
      assert.equal(row.id,id+(edition?'-ru':'-ky'));
      assert.equal(row.origin,'original');
      assert.equal(row.sec,sec);
      assert.equal(row.level,['Жеңил','Орто','Кыйын','Өтө кыйын'][level-1]);
      map.delete(id);
    }
    assert.equal(map.size,850);
    // 30M: preserve the original digest and pin the three edited distractors
    // separately. No other field, including the position of the key, may change.
    const edited=map.get('ort26-pair-199');
    const approved=edition
      ? ['флейта : футляр','барабан : барабанщик','альт : виолончель']
      : ['чоор : кап','добулбас : добулбасчы','кыл кыяк : комуз'];
    const original=edition
      ? ['скрипка : альт','скрипка : музыкант','скрипка : футляр']
      : ['скрипка : кыл кыяк','скрипка : музыкант','скрипка : кап'];
    assert.equal(edited.answer,0);
    assert.deepEqual(Array.from(edited.options).slice(1),approved);
    // 30N: only text positions on the graph changed. Keep the original
    // point coordinates, axes and all other SVG content covered by the digest.
    const labels=points=>points.map(([x,y,s])=>`<text x="${x}" y="${y}">${s}</text>`).join('');
    const moved=labels([[93,107,'−1'],[181,86,3],[125,108,0],[125,33,3],[104,123,'−1']]);
    const previous=labels([[93,110,'−1'],[181,110,3],[104,108,0],[105,31,3],[104,121,'−1']]);
    const graph=map.get('ort26-math-070');
    assert(graph.figure.includes(moved));
    // 30P: validate the exact correction before comparing against the old text.
    const digits=map.get('ort26-quant-099');
    const approvedText=[
      "37нин даражаларынын акыркы цифралары 7, 9, 3, 1 болуп кайталанат. 22 = 4 · 5 + 2 болгондуктан, акыркы цифра 9 болот. 46 · 13 = 598. Акыркы цифраларды кошобуз. 9 + 8 = 17, демек, сумманын акыркы цифрасы 7.",
      "Последние цифры степеней числа 37 повторяются в порядке 7, 9, 3, 1. Поскольку 22 = 4 · 5 + 2, последняя цифра равна 9. Получаем 46 · 13 = 598. Складываем последние цифры. 9 + 8 = 17, значит, сумма оканчивается на 7."
    ][edition];
    const priorText=[
      "7нин даражаларынын акыркы цифралары 7, 9, 3, 1 болуп кайталанат. 22 = 4 · 5 + 2. Демек, 9 менен 8ди кошуп, 7ни алабыз.",
      "Цикл последних цифр степеней семёрки равен 7, 9, 3, 1. Остаток 22 при делении на 4 равен 2. Последняя цифра произведения равна 8. Складываем 9 и 8. Сумма оканчивается на 7."
    ][edition];
    assert.equal(digits.explanation,approvedText);
    assert.equal(digits.options[digits.answer],String((37n**22n+46n*13n)%10n));
    const sequence=map.get('ort26-quant-052');
    assert.equal(sequence.question,"\\(a_{n+2}=a_{n+1}-2a_n\\)\n\\(a_4=-1,\\ a_5=7,\\ a_3=?\\)");
    assert.equal(sequence.options[sequence.answer],'−4');
    assert.equal(-1-2*(-4),7);
    const wrapped=new Map([
      ['ort26-quant-156',["AB = 24, AP = PQ, QR = RB, AQ = 10. PR = ?", "\\(AB=24,\\ AQ=10\\)\n\\(AP=PQ,\\ QR=RB\\)\n\\(PR=?\\)"]],
      ['ort26-quant-168',["\\(\\lvert x-3\\rvert=5,\\ \\lvert y+1\\rvert=4,\\ x<0<y,\\quad xy=?\\)", "\\(\\lvert x-3\\rvert=5,\\ \\lvert y+1\\rvert=4\\)\n\\(x<0<y,\\quad xy=?\\)"]]
    ]);
    const legacy=[...map.values()].map(row=>{
      if(wrapped.has(row.canonicalId)){
        const [before,after]=wrapped.get(row.canonicalId);
        assert.equal(row.question,after);
        return {...row,question:before};
      }
      if(row===sequence)return {...row,question:"\\(a_{n+2}=a_{n+1}-2a_n,\\quad a_4=-1,\\ a_5=7,\\ a_3=?\\)"};
      if(row===digits)return {...row,explanation:priorText};
      if(row===graph)return {...row,figure:graph.figure.replace(moved,previous)};
      if(row===edited)return {...row,options:[row.options[0],...original]};
      return row;
    });
    const digest=createHash('sha256').update(JSON.stringify(legacy)).digest('hex');
    assert.equal(digest,['e201920eaded286d255966144f02f5a1b4b9af9ccab0924aa0a30a606eb14ae3','78867c7835ecc892f94c98fbb6203f053d2ab9ea06895fc6433f9f1854e7bec9'][edition]);
  }
});

test('27 · second scans point to the primary worksheet without generating another question',()=>{
  const position=(doc,page,num,section)=>[doc,page,num,section].join('/');
  const primary=new Map(rows.map(([doc,page,num,id,section])=>[position(doc,page,num,section),id]));
  const aliases=fs.readFileSync(require.resolve('../docs/aliases27.csv'),'utf8').trim().split(/\r?\n/).slice(1);
  const seen=new Set();
  assert.equal(aliases.length,30);
  for(const line of aliases){
    const [doc,page,num,section,ref,p,n,id]=line.split(',');
    const key=position(doc,page,num,section);
    assert(!primary.has(key)&&!seen.has(key),key);
    assert.equal(primary.get(position(ref,p,n,section)),id);
    assert.equal(+page+8,+p);
    assert.equal(num,n);
    assert.equal(id,'ort26-quant-'+(384+Number(num)));
    seen.add(key);
  }
});
