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
      // Pin the extra selection metadata before checking the unchanged content digest.
      const number=Number(row.canonicalId.match(/^ort26-quant-(\d+)$/)?.[1]);
      if(number>=265&&number<=294){
        assert.equal(row.skillFamilyId,'ort33-compare-'+(number-264));
        row={...row};
        delete row.skillFamilyId;
      }
      const grammar=Number(row.canonicalId.match(/^ort26-grammar-(\d+)$/)?.[1]);
      if(grammar>=81&&grammar<=110){
        assert.equal(row.skillFamilyId,'ort33-sabak-'+(grammar-80));
        row={...row};
        delete row.skillFamilyId;
      }
      if(row.canonicalId==='ort26-quant-140'){
        assert.equal(row.columns[0],'\\(\\frac{a+b+c+d+e}{5}\\)');
        row={...row,columns:['\\((a+b+c+d+e)/5\\)',row.columns[1]]};
      }
      if(row.canonicalId==='ort26-quant-136'&&!edition){
        const revised="Сол жакта −2 · 4ⁿ, оң жакта −4ⁿ болот. Эки сан тең терс. Модулу чоң болгон сан кичине, демек, сол жактагы сан кичине.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Сол жактагы даража −2 · 4ⁿ ге барабар. Оң жакта −4ⁿ. Эки терс сандын модулу чоңураагы кичине.")};
      }
      if(row.canonicalId==='ort26-quant-139'&&!edition){
        const revised="Эки туюнтма тең оң. Алардын квадраттарынын айырмасы (x + 2)² − (x² + 4) = 4x > 0. Демек, оң жактагы туюнтма чоң.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Эки туюнтма тең оң. Оң жактын квадраты x² + 4x + 4. Ал сол жактын квадратынан 4x ке чоң.")};
      }
      if(['ort26-quant-157','ort26-quant-158'].includes(row.canonicalId)&&!edition){
        const revised="Кайык басып өткөн жол, км. Убакыт, саат";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"Кайыктын жээктен алыстыгы, км. Убакыт, саат")};
      }
      if(['ort26-quant-157','ort26-quant-158'].includes(row.canonicalId)&&edition){
        const revised="Пройденный лодкой путь, км. Время, ч";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"Расстояние от берега, км. Время, ч")};
      }
      if(row.canonicalId==='ort26-quant-157'&&!edition){
        const revised="Графиктин горизонталдуу бөлүгү эки саат өткөндө башталат. Ошол учурда кайык 6 км жол жүргөн.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Графикте горизонталдуу бөлүк экинчи саатта башталат. Баштапкы чекиттен аралык ошол учурда 6 км болгон.")};
      }
      if(row.canonicalId==='ort26-quant-158'&&!edition){
        const revised="Алгачкы үч саатта кайык 6 км, төрт саатта 10 км жол жүргөн. Төртүнчү саатта 10 − 6 = 4 км жол жүргөн.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Төртүнчү саат 3төн 4кө чейинки аралык. Кайык жээктен 6 км алыстыкта болчу, анан 10 кмге жетти. 10 − 6 = 4.")};
      }
      if(row.canonicalId==='ort26-quant-202'){
        const revised="M90.95 74.01L99.05 79.88M170.95 79.88L179.05 74.01";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"M124 88L116 82M146 88L154 82")};
      }
      if(row.canonicalId==='ort26-quant-204'){
        const label='<text x="129" y="68">B</text>';
        assert(row.figure.includes(label));
        row={...row,figure:row.figure.replace(label,'<text x="135" y="66">B</text>')};
        if(!edition){
          assert.equal(row.columns[0],'Эки кичине айлананын жалпы узундугу');
          row={...row,columns:['Кичине айланалардын узундуктарынын суммасы',row.columns[1]]};
        }
      }
      if(row.canonicalId==='ort26-quant-234'&&!edition){
        const revised="Белгилери ар башка эки сандын суммасынын модулу алардын модулдарынын айырмасынын модулуна барабар.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Эки санды кошкондо алардын модулдарынын айырмасынын модулун алабыз.")};
      }
      if(row.canonicalId==='ort26-quant-237'){
        const revised="<text x=\"83\" y=\"94\">B</text>";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"<text x=\"99\" y=\"103\">B</text>")};
      }
      if(row.canonicalId==='ort26-quant-237'){
        const revised="<text x=\"162\" y=\"65\">D₁</text>";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"<text x=\"155\" y=\"59\">D₁</text>")};
      }
      if(row.canonicalId==='ort26-quant-245'&&!edition){
        const revised="Өрүк кургатылганга чейин 6 кг, кургатылгандан кийин 1,5 кг болду. Массасы канча пайызга азайды?";
        assert(row.question.includes(revised));
        row={...row,question:row.question.replace(revised,"Кургатканда өрүктүн массасы 6 кг дан 1,5 кг га чейин азайды. Массасы канча пайызга азайды?")};
      }
      if(row.canonicalId==='ort26-quant-245'&&!edition){
        const revised="Аны баштапкы массага бөлөбүз.";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Аны баштапкы 6 кг га бөлөбүз.")};
      }
      if(row.canonicalId==='ort26-quant-247'&&!edition){
        const revised="Теңдеменин эки жагын тең бөлүмгө көбөйтсөк,";
        assert(row.explanation.includes(revised));
        row={...row,explanation:row.explanation.replace(revised,"Теңдеменин эки жагын x − 3 кө көбөйтсөк,")};
      }
      if(row.canonicalId==='ort26-quant-260'){
        const revised="\\(f(x)=2x-3,\\ g(x)=x^2+1\\)\n\\(g(f(-1))=?\\)";
        assert(row.question.includes(revised));
        row={...row,question:row.question.replace(revised,"\\(f(x)=2x-3,\\quad g(x)=x^2+1,\\quad g(f(-1))=?\\)")};
      }
      if(row.canonicalId==='ort26-quant-300'){
        const revised="\\right)^2\\equiv 4x^2-kxy+\\frac{y^2}{9}\\)\n\\(k=?\\)";
        assert(row.question.includes(revised));
        row={...row,question:row.question.replace(revised,"\\right)^2=4x^2-kxy+\\frac{y^2}{9},\\quad k=?\\)")};
      }
      if(row.canonicalId==='ort26-quant-449'){
        const revised="\\max(2x-1,7-x)\\)\n\\(\\min_";
        assert(row.question.includes(revised));
        row={...row,question:row.question.replace(revised,"\\max(2x-1,7-x),\\quad \\min_")};
      }
      if(row.canonicalId==='ort26-quant-322'){
        const revised="M30 135L86 19.9H166L222 135ZM86 19.9L142 135";
        assert(row.figure.includes(revised));
        row={...row,figure:row.figure.replace(revised,"M30 135L86 20H166L222 135ZM86 20L142 135")};
      }
      if(row.canonicalId==='ort26-quant-297'&&!edition){
        const revised="Төрт ырдын ичинен эки башка ырды тандап, биринин артынан бирин аткарышат. Аткаруу иретин эске алганда канча вариант бар?";
        assert(row.question.includes(revised));
        row={...row,question:row.question.replace(revised,"Төрт ырдын экөөсүн удаа аткарышат. Бир ыр кайталанбайт. Аткаруу ирети канча түрдүү болот?")};
      }
      if(row.canonicalId==='ort26-quant-004'){
        const hand='M135 79L157.50 105.81M119.41 88A18 18 0 0 0 146.57 92.79';
        assert(row.figure.includes(hand));
        return {...row,figure:row.figure.replace(hand,'M135 79L161.8 101.5M119 88A18 18 0 0 0 149 90')};
      }
      if(row.canonicalId==='ort26-quant-011'&&!edition){
        assert.equal(row.explanation,'ABC тик бурчтуу үч бурчтугунда ∠BAC = 45° болгондуктан, AB = BC. ABE үч бурчтугунда BE гипотенузасы AB катетинен узун. Демек, BE > BC.');
        return {...row,explanation:'ABC тик бурчтуу үч бурчтугунда AB = BC. ABE үч бурчтугунун гипотенузасы BE катети AB дан узун.'};
      }
      if(row.canonicalId==='ort26-quant-056'){
        const sides='M26 126H240.059L169.837 36.121ZM126 126L169.837 36.121';
        assert(row.figure.includes(sides));
        row={...row,figure:row.figure.replace(sides,'M26 126H239.91L169.84 36.12ZM126 126L169.84 36.12')};
      }
      if(row.canonicalId==='ort26-quant-056'&&!edition){
        assert.equal(row.question,'A, B, C чекиттери бир түз сызыкта ушул тартипте жайгашкан. AB = BD, BC = CD, ∠ADB = 32°. ∠BDC = ?');
        return {...row,question:'A, B, C бир түз сызыкта. AB = BD, BC = CD, ∠ADB = 32°. ∠BDC = ?'};
      }
      if(row.canonicalId==='ort26-quant-065'&&!edition){
        assert.equal(row.explanation,'Бөлчөктөрдү жалпы бөлүмгө келтиребиз. 3/(6a) = 1/(2a) = 2 · 1/(4a). Оң жактагы сан терс. Аны 2ге көбөйткөндө андан кичине сан чыгат.');
        return {...row,explanation:'Сол жактагы сумманы жалпы бөлүмгө келтиребиз. 3/(6a) = 1/(2a). Бул оң жактагы терс сандан эки эсе алыс, демек кичине.'};
      }
      if(row.canonicalId==='ort26-quant-100'){
        const secant='M110 8L155.814 149';
        assert(row.figure.includes(secant));
        return {...row,figure:row.figure.replace(secant,'M110 8L156 149')};
      }
      if(row.canonicalId==='ort26-quant-114'&&!edition){
        assert.equal(row.question,'−3төн 4кө чейинки бүтүн сандардын ар бири бирдей ыктымалдык менен тандалат. Эки чек тең кирет. Тандалган n саны үчүн n² < 5 болуу ыктымалдыгы канча?');
        return {...row,question:'−3 ≤ n ≤ 4 аралыгындагы бүтүн сандардын бирин туш келди тандашты. n² < 5 болуу ыктымалдыгы?'};
      }
      if(row.canonicalId==='ort26-quant-115'&&!edition){
        assert.equal(row.question,'ABC үч бурчтугунда AB = 9, AC = 14. BC жагынын узундугунун эң кичине бүтүн мааниси канча?');
        return {...row,question:'AB = 9, AC = 14. BC эң аз дегенде канча бүтүн бирдикке барабар болушу мүмкүн?'};
      }
      if(row.canonicalId==='ort26-math-028'){
        const cleared=labels([[178,72,'F']]);
        assert(row.figure.includes(cleared));
        return {...row,figure:row.figure.replace(cleared,labels([[166,72,'F']]))};
      }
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
