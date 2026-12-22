'use strict';
// QR-only practice. Each recipe is one skill family, irrespective of language,
// distractor permutation, parameter values or the number of matching topics.
const selection=require('./question-selection19');
const levels=['Жеңил','Орто','Кыйын'];
function tier(row){
  const k=row.level;
  return ({easy:1,medium:2,hard:3,advanced:3,'Орточо':2,'Татаал':3,'Өтө кыйын':3})[k]||levels.indexOf(k)+1;
}
const cache=new Map();
function recipes(lang){
  if(cache.has(lang))return cache.get(lang);
  const rows=[],ru=lang==='ru',t=(ky,rus)=>ru?rus:ky;
  const seen=new Set();
  for(let n=3;n<=14;n++){
    const b=2+n%4,c=n+b,k=2*n+1,m=n*b;
    function task(ids,d,question,value,proof,model,figure){
      if(!Number.isSafeInteger(value)||!proof)throw Error(question);
      const tags=ids.split(' '),family='qr25-'+tags[0],id=family+'-'+n;
      if(seen.has(question))throw Error('Duplicate '+question);
      seen.add(question);
      const step=Math.max(1,Math.floor(Math.abs(value)/9));
      const wrong=[value+step,value-step,value+2*step,value-2*step,value+1,value-1,0]
        .filter(x=>x!==value&&(value<0||x>=0));
      const options=[...new Set([value,...wrong])].slice(0,4).map(String);
      rows.push({id,canonicalId:id,tags,topicId:tags[0],sec:'B',level:levels[d-1],language:lang,
        templateFamilyId:family,question,answer:0,options,shuffleOptions:true,
        explanation:proof+' ⇒ '+value+'.',model,diagram:figure||'',source:'AGARTUU 25 · QR'});
    }

    task('signed int14',1,`−${k} + ${b} − (−${n}) = ?`,b-n-1,`−${k} + ${b} + ${n} = ${c} − ${k}`);
    task('int14 signed',2,t(`Сан огунда −${k} менен ${n} чекиттеринин аралыгы канча?`,`Каково расстояние между −${k} и ${n} на прямой?`),k+n,`|${n} − (−${k})| = ${n} + ${k}`);
    task('round',1,t(`${100*n+10*b+7} санын ондукка чейин тегеректегиле.`,`Округлите ${100*n+10*b+7} до десятков.`),100*n+10*b+10,`7 ≥ 5 → (${10*n+b} + 1) × 10`);
    task('decimal',2,`(${n},${b} − 0,${b}) : 0,2 = ?`,5*n,`${n} : (1/5) = ${n} × 5`);
    task('divis even14',2,t(`${n} санынан ${3*n} санына чейин эки четин кошкондо канча жуп сан бар?`,`Сколько чётных чисел от ${n} до ${3*n} включительно?`),n+1-n%2,`⌊${3*n}/2⌋ − ⌊${n-1}/2⌋ = ${Math.floor(3*n/2)} − ${Math.floor((n-1)/2)}`);
    task('prime divis',2,t(`12 × 5^${n} санынын канча оң бөлүүчүсү бар?`,`Сколько положительных делителей у 12 × 5^${n}?`),6*(n+1),`12 × 5^${n} = 2² × 3 × 5^${n} → (2+1)(1+1)(${n}+1)`);
    task('gcd14 divis',1,t(`ЭУБ(${n*3}, ${n*5}) = ?`,`НОД(${n*3}, ${n*5}) = ?`),n,`3 × ${n}, 5 × ${n} → gcd(3, 5) = 1 → ${n} × 1`);
    task('lcm14 divis',2,t(`ЭКЖБ(${2*n}, ${3*n}) = ?`,`НОК(${2*n}, ${3*n}) = ?`),6*n,`2 × ${n}, 3 × ${n} → 2 × 3 × ${n}`);
    task('rem14 factorial',2,t(`${k}² санын ${c} санына бөлгөндөгү калдыкты тапкыла.`,`Найдите остаток от деления ${k}² на ${c}.`),k*k%c,`${k*k} − ${c} × ⌊${k*k}/${c}⌋ = ${k*k} − ${c} × ${Math.floor(k*k/c)}`);
    task('fact14 factorial',2,`${n+2}! / (${n}! × 2!) = ?`,(n+2)*(n+1)/2,`(${n+2} × ${n+1} × ${n}!) / (2 × ${n}!) = ${n+2} × ${n+1} / 2`);
    task('mixed14 frac',1,`${n} 1/3 + ${b} 2/3 = ?`,c+1,`${n} + ${b} + (1+2)/3 = ${c} + 1`);
    task('fracadd14 frac',2,`1/${n} + ${b}/${2*n} = x/${4*n}. x = ?`,2*(b+2),`(2+${b})/${2*n} = ${2+b} × 2 / ${4*n}`);
    task('fracmul14 frac',1,`(${n}/${c}) × ${c*b} = ?`,m,`(${n}/${c}) × ${c} × ${b} = ${n} × ${b}`);
    task('ratio',2,t(`${c*7} сомду ${n} : ${b} катышында бөлүштү. Биринчи үлүш канча сом?`,`${c*7} сомов разделили в отношении ${n} : ${b}. Сколько сомов в первой доле?`),7*n,`${c*7} / (${n} + ${b}) × ${n} = 7 × ${n}`);
    task('discount14 percent',2,t(`Баасы 20% арзандагандан кийин ${80*n} сом болду. Баштапкы баасы канча сом?`,`После скидки 20% товар стоит ${80*n} сомов. Сколько он стоил до скидки?`),100*n,`100% − 20% = 80% → ${80*n} / 0,8`);
    task('percentup14 percent',1,t(`${n*50} санын ${b*10}% көбөйткүлө.`,`Увеличьте ${n*50} на ${b*10}%.`),n*(50+5*b),`${n*50} + ${n*50} × ${b*10}/100 = ${n*50} + ${m*5}`);
    task('percent',3,t(`Баасы ${n*100} сом эле. 10% кымбаттап, анан 10% арзандады. Акыркы баасы канча сом?`,`Товар стоил ${n*100} сомов. Цену подняли на 10%, затем снизили на 10%. Сколько сомов он стоит теперь?`),99*n,`${100*n} × 1,1 × 0,9 = ${110*n} × 0,9`);
    task('scale14 ratio units',2,t(`Масштабы 1 : ${10000*b} болгон картада жол ${n} см. Анын узундугу канча метр?`,`Дорога занимает ${n} см на карте масштаба 1 : ${10000*b}. Сколько метров в действительности?`),m*100,`${n} × ${10000*b} / 100 = ${m} × 100`);
    task('mix14 word',3,t(`${n} кг ${3*n}% туз эритмесине ${2*n} кг суу кошулду. Туз канча пайыз болду?`,`В ${n} кг ${3*n}%-го раствора соли добавили ${n*2} кг воды. Сколько процентов соли стало в растворе?`),n,`${3*n} × ${n} / (${n} + ${2*n}) = ${3*n}/3`);
    task('age14 word',2,t(`Эже сиңдисинен ${b} жаш улуу. Экөөнүн жаштарынын суммасы ${2*n+b}. Сиңдиси канча жашта?`,`Сестра старше другой на ${b} г. В сумме им ${2*n+b} лет. Сколько лет младшей?`),n,`2x + ${b} = ${2*n+b} → x = ${2*n}/2`);
    task('time14 units',1,t(`${n} саат ${b*10} мүнөттө канча секунд бар?`,`Сколько секунд в промежутке ${n} ч ${b*10} мин?`),n*3600+b*600,`(${n} × 60 + ${b*10}) × 60`);
    task('speed word',2,t(`Эки унаа бири-бирине каршы 45 жана 55 км/саат ылдамдыкта жүрөт. ${n*50} км аралыкты канча мүнөттө жабышат?`,`Две машины одновременно выехали навстречу друг другу со скоростями 45 и 55 км/ч. Через сколько минут они встретятся, если между ними ${n*50} км?`),30*n,`t = S/(v₁ + v₂) → ${50*n} × 60 / (45 + 55)`);
    task('work word',3,t(`Бир кран бакты ${3*n} мүнөттө, экинчиси ${6*n} мүнөттө толтурат. Экөө бирге бош бакты канча мүнөттө толтурат?`,`Краны наполняют бак за ${3*n} и ${6*n} минут по отдельности. За сколько минут они вместе наполнят пустой бак?`),2*n,`1/t = 1/${3*n} + 1/${6*n} = 3/${6*n} → t = ${6*n}/3`);
    task('pow14 powers',2,`2^${n+b} / 2^${n} = ?`,2**b,`2^(${n+b} − ${n}) = 2^${b}`);
    task('root14 powers',1,`√${n*n} + √${k*k} = ?`,n+k,`√(${n}²) + √(${k}²) = ${n} + ${k}`);
    task('formulas poly',2,`${10*n+1}² − ${10*n-1}² = ?`,40*n,`(a−b)(a+b) = 2 × ${n*20}`);
    task('poly',2,t(`(x + ${n})(x − ${b}) көп мүчөсүндөгү x тин коэффициентин тапкыла.`,`Найдите коэффициент при x в разложении (x + ${n})(x − ${b}).`),n-b,`x² + (${n} − ${b})x − ${m} → ${n} − ${b}`);
    task('algebrafrac formulas',2,`x = ${k}. (x² − ${n*n})/(x − ${n}) = ?`,k+n,`x ≠ ${n} → (x − ${n})(x + ${n})/(x − ${n}) = x + ${n} = ${k} + ${n}`);
    task('linear',1,`${b}(x − ${n}) = ${b*c}. x = ?`,n+c,`x − ${n} = ${b*c}/${b} = ${c} → x = ${n} + ${c}`);
    task('systems',2,`x + y = ${2*n+b}, x − y = ${b}. x = ?`,c,`2x = ${2*n+b} + ${b} → x = ${2*c}/2`);
    task('quad',3,t(`x² − ${2*n+b}x + ${n*c} = 0. Чоң тамырын тапкыла.`,`Найдите больший корень x² − ${2*n+b}x + ${n*c} = 0.`),c,`(x − ${n})(x − ${c}) = 0 → max(${n}, ${c})`);
    task('log exponential',2,`log₂(${2**n}) = ?`,n,`${2**n} = 2^${n} → log₂(2^${n})`);
    task('exponential powers',2,`3^(x − ${n}) = ${3**b}. x = ?`,c,`${3**b} = 3^${b} → x − ${n} = ${b}`);
    task('radialeq14',2,`√(x + ${b}) = ${n}. x = ?`,n*n-b,`x + ${b} = ${n}² → x = ${n*n} − ${b}`);
    task('fractioneq14 algebrafrac',2,`${m}/(x − ${b}) = ${n}. x = ?`,2*b,`x ≠ ${b} → x − ${b} = ${m}/${n} = ${b} → x = 2 × ${b}`);
    const count=t('Бүтүн чечимдердин санын тапкыла','Сколько целых решений'),low=t('Эң кичине бүтүн чечимди тапкыла','Найдите наименьшее целое решение');
    task('abs14',1,`|−${n}| − |${b} − ${k}| = ?`,n-k+b,`${n} − (${k} − ${b}) = ${n} − ${k-b}`);
    task('abseq14 abs14',2,t(`|x − ${n}| = ${b}. Тамырларынын суммасын тапкыла.`,`Найдите сумму корней |x − ${n}| = ${b}.`),2*n,`(${n} − ${b}) + (${n} + ${b}) = 2 × ${n}`);
    task('linineq14 numineq14',2,`${low}. −${b}x < −${m}.`,n+1,`−${b} < 0 → x > ${n} → min x = ${n} + 1`);
    task('quadineq14',3,`${count}? x² − ${3*n}x + ${2*n*n} < 0`,n-1,`(x − ${n})(x − ${2*n}) < 0 → ${n} < x < ${2*n} → ${2*n} − ${n} − 1`);
    task('ineqsys14 numineq14',2,`${count}? 2x ≥ ${2*n}, x + 1 < ${k+1}`,k-n,`${n} ≤ x < ${k} → ${k} − ${n}`);
    task('absineq14',2,`${count}? |x − ${b}| < ${n}`,2*n-1,`${b-n} < x < ${b+n} → 2 × ${n} − 1`);
    task('rationalineq14',3,`${count}? (x − ${k})/(x − ${n}) ≤ 0`,k-n,`x ≠ ${n} → ${n} < x ≤ ${k} → ${k} − ${n}`);
    task('domain func',2,t(`y = √(${b}x − ${m}). x тин эң кичине маанисин тапкыла.`,`При каком наименьшем x определена y = √(${b}x − ${m})?`),n,`${b}x − ${m} ≥ 0 → x ≥ ${m}/${b}`);
    task('funvalue14 func',2,`f(x) = x² − ${b}x. f(−${n}) = ?`,n*n+m,`(−${n})² + ${b} × ${n} = ${n*n} + ${m}`);
    task('slope14 func coord',2,`A(0; ${n}), B(2; ${n+2*b}). ℓ: y = kx + p. A, B ∈ ℓ. k = ?`,b,`k = Δy/Δx = (${n+2*b} − ${n})/2`,null,graph(n,b));
    task('arithprog14 prog',2,`a₁ = ${n}, d = ${b}. ${t('Арифметикалык прогрессия','Арифметическая прогрессия')}. a₁₀ = ?`,n+b*9,`a₁₀ = a₁ + 9d = ${n} + 9 × ${b}`);
    task('geomprog14 prog',2,`b₁ = ${n}, q = ${b}. ${t('Геометриялык прогрессия','Геометрическая прогрессия')}. b₄ = ?`,n*b**3,`b₄ = b₁q³ = ${n} × ${b}³`);
    task('trig',2,`${n}sin²(37°) + ${n}cos²(37°) = ?`,n,`${n} × (sin²α + cos²α) = ${n} × 1`);
    task('trigeq',3,`${count}? sin(x°) = 0, 0 ≤ x < ${180*n}`,n,`x = 180k, k ∈ ℤ → 0 ≤ k < ${n}`);
    task('mean14 stats',1,t(`${n}, ${k}, ${2*k-n} сандарынын орточо арифметикалык маанисин тапкыла.`,`Найдите среднее арифметическое чисел ${n}, ${k}, ${2*k-n}.`),k,`(${n} + ${k} + ${2*k-n})/3 = ${3*k}/3`);
    task('median14 stats',2,`Медиана: ${k}, ${n-1}, ${n+1}, ${n}, 0 → ?`,n,`0 < ${n-1} < ${n} < ${n+1} < ${k} → x₃`);
    task('mode14 stats',1,`1, ${k}, ${n}, ${n}, ${k+1}, 2. ${t('Модасы канча?','Чему равна мода?')}`,n,`f(${n}) = 2 > f(1) = f(2) = f(${k}) = f(${k+1}) = 1`);
    task('comb14 prob',2,t(`${n} окуучудан башчыны жана анын орун басарын канча жол менен тандаса болот?`,`Сколькими способами из группы в ${n} чел. можно выбрать старосту и его заместителя?`),n*(n-1),`A(${n}, 2) = ${n} × (${n} − 1)`);
    task('prob14 prob',2,t(`Баштыкта ${n} ак жана ${20-n} кара шар бар. Туш келди алынган бир шардын ак болуу ыктымалдыгы канча пайыз?`,`В мешке ${n} белых и ${20-n} чёрных шаров. Какова вероятность в процентах наугад вынуть белый шар?`),5*n,`100 × ${n}/(${n} + ${20-n}) = 100 × ${n}/20`);
    task('set',2,`|A| = ${k}, |B| = ${c}, |A ∩ B| = ${b}. |A ∪ B| = ?`,k+n,`|A| + |B| − |A ∩ B| = ${k} + ${c} − ${b}`);
    const a=5*n+6;
    for(const [tag,ky,rus,op] of [
      ['angles14','Жандаш бурчтар','Смежные углы',1],['vertical14','Вертикалдык бурчтар','Вертикальные углы',0],
      ['parallel14','Параллель түз сызыктардагы ички кайчылаш бурчтар','Накрест лежащие углы при параллельных прямых',0],
      ['parallel_same14','Параллель түз сызыктардагы ички бир жактуу бурчтар','Внутренние односторонние углы при параллельных прямых',1]]){
      task(tag+' lines',1,`${t(ky,rus)}: α = ${a}°, β = ?°`,op?180-a:a,op?`α+β = 180° → β = 180° − ${a}°`:`β = α = ${a}°`);
    }
    task('triang14 triangle',1,`△ABC: ∠A = ${a}°, ∠B = 48°, ∠C = ?°`,132-a,`∠C = 180° − (${a}° + 48°)`);
    task('isosceles14 triangle',2,`△ABC: AB = AC, ∠A = ${2*a}°. ∠B = ?°`,90-a,`∠B = ∠C → (180° − ${2*a}°)/2`);
    task('similar14 triangle ratio',2,`△ABC ∼ △DEF, AB = ${n}, DE = ${3*n}, BC = ${c}. EF = ?`,3*c,`EF = BC × DE/AB = ${c} × 3`);
    task('tri_area14 triangle plane',1,`△ABC: BC = ${2*n}, AH ⟂ BC, H ∈ BC, AH = ${b}. S(ABC) = ?`,m,`S = BC × AH / 2 = ${2*n} × ${b} / 2`);
    task('pythag triangle plane',2,`△ABC: ∠C = 90°, AC = ${3*n}, BC = ${4*n}. AB = ?`,5*n,`AB = √(${3*n}² + ${4*n}²) = √${25*n*n}`,null,triangle(n));
    task('incircle193 triangle',3,t(`Тик бурчтуу үч бурчтуктун катеттери ${3*n} жана ${4*n}. Ичтен сызылган айлананын радиусу канча?`,`Катеты прямоугольного треугольника равны ${3*n} и ${4*n}. Найдите радиус вписанной окружности.`),n,`c = √(${3*n}² + ${4*n}²) = ${5*n} → r = (a+b−c)/2 = ${2*n}/2`);
    task('circumcircle193 triangle',2,t(`Гипотенузасы ${2*k} болгон тик бурчтуу үч бурчтукка сырттан сызылган айлананын радиусу канча?`,`Найдите радиус окружности, описанной около прямоугольного треугольника с гипотенузой ${2*k}.`),k,`2R = c → R = ${2*k}/2`);
    const shapes=[
      ['square14 quadshape plane',1,'Квадрат','Квадрат',`P = ${4*n}. S`,n*n,`a = P/4 = ${n} → S = a²`],
      ['rect14 quadshape plane',2,'Тик бурчтук','Прямоугольник',`P = ${2*(n+c)}, a = ${n}. S`,n*c,`b = P/2 − a = ${c} → S = ${n} × ${c}`],
      ['parallelogram14 quadshape',1,'Параллелограмм','Параллелограмм',`a = ${k}, hₐ = ${b}. S`,k*b,`S = a × hₐ = ${k} × ${b}`],
      ['rhomb14 quadshape',2,'Ромб','Ромб',`d₁ = ${2*n}, d₂ = ${k}. S`,k*n,`S = d₁d₂/2 = ${2*n} × ${k}/2`],
      ['trap14 quadshape',2,'Трапециянын негиздери','Основания трапеции',`a = ${n}, b = ${n+2}, h = ${b}. S`,(n+1)*b,`S = (a+b)h/2 = ${n+1} × ${b}`],
      ['circlelen14 circle',1,'Айлана','Окружность',`r = ${k}. L/π`,2*k,`L = 2πr → L/π = 2 × ${k}`],
      ['circlearea14 circle',2,'Тегерек','Круг',`d = ${2*n}. S/π`,n*n,`r = d/2 = ${n} → S/π = r²`],
      ['inscribed14 circle',2,'Кичине жаага таянган ичтен сызылган бурч','Вписанный угол с опорой на малую дугу',`⌒AB = ${2*a}°. ∠ACB (°)`,a,`∠ACB = ⌒AB / 2 = ${2*a}°/2`],
      ['cube14 volumes solid',2,'Куб','Куб',`S = ${6*n*n}. V`,n**3,`a = √(S/6) = ${n} → V = a³`,'cube'],
      ['cuboid14 volumes solid',1,'Тик бурчтуу параллелепипед','Прямоугольный параллелепипед',`a = ${n}, b = ${b}, c = ${c}. V`,m*c,`V = abc = ${m} × ${c}`,'box'],
      ['prism14 volumes solid',1,'Призма','Призма',`S₀ = ${k}, h = ${b}. V`,k*b,`V = S₀h = ${k} × ${b}`],
      ['pyramid14 volumes solid',2,'Пирамида','Пирамида',`S₀ = ${3*n}, h = ${c}. V`,n*c,`V = S₀h/3 = ${3*n} × ${c}/3`,'pyramid'],
      ['cylinder14 volumes solid',2,'Тик тегерек цилиндр','Прямой круговой цилиндр',`r = ${n}, h = ${c}. V/π`,n*n*c,`V = πr²h → V/π = ${n}² × ${c}`,'cylinder'],
      ['cone14 volumes solid',2,'Тик тегерек конус','Прямой круговой конус',`r = ${n}, h = ${3*b}. V/π`,n*n*b,`V = πr²h/3 → V/π = ${n}² × ${3*b}/3`,'cone'],
      ['sphere14 volumes solid',3,'Шар','Шар',`d = ${6*n}. V/π`,36*n**3,`r = d/2 = ${3*n} → V/π = 4 × ${3*n}³/3`,'sphere'],
      ['spherearea14 solidarea',2,'Сфера','Сфера',`d = ${k}. S/π`,k*k,`4r² = d² → S/π = ${k}²`,'sphere'],
      ['cubearea14 solidarea',1,'Куб','Куб',`a = ${k}. S`,6*k*k,`S = 6a² = 6 × ${k}²`,'cube'],
      ['cylarea14 solidarea',2,'Тик цилиндрдин каптал бети','Боковая поверхность прямого кругового цилиндра',`d = ${k}, h = ${b}. S/π`,k*b,`S = πdh → S/π = ${k} × ${b}`,'cylinder']
    ];
    for(const [id,d,ky,rus,given,value,proof,model] of shapes)
      task(id,d,`${t(ky,rus)}: ${given.replace('S₀',t('негизинин аянты S₀','площадь основания S₀'))} = ?`,value,proof,model);
    task('origin_sym14 symmetry coord',2,t(`A(${n}; ${k}) чекити O(0; 0) борборуна карата чагылдырылды. Жаңы координаталардын суммасы канча?`,`Точку A(${n}; ${k}) отразили относительно начала координат. Найдите сумму новых координат.`),-n-k,`(x; y) → (−x; −y) → −${n} − ${k}`);
    task('axis_sym14 symmetry coord',1,t(`A(${n}; −${k}) чекитин Ox огуна карата чагылдырганда ординатасы канча болот?`,`Какова ордината образа A(${n}; −${k}) при отражении относительно Ox?`),k,`(x; y) → (x; −y) → −(−${k})`);
    task('translation14 coord',1,`A(${n}; −${k}) + v(${b}; ${n}) = B(x; y). x = ?`,c,`x = xₐ + vₓ = ${n} + ${b}`);
    task('vector14 coord3',2,`v = (${2*n}; −${2*n}; ${n}). |v| = ?`,3*n,`√(${2*n}² + (−${2*n})² + ${n}²) = √${9*n*n}`);
    const pairs=[
      ['cmp1',`${n}/${k}`,n/k,`${b}/${b+5}`,b/(b+5),`${n} × ${b+5} : ${b} × ${k}`],
      ['cmp2',`√${n*n+b}`,Math.sqrt(n*n+b),String(c-2),c-2,`${n*n+b} : ${(c-2)**2}`],
      ['cmp3',`(${n}+1)²`,(n+1)**2,`${n}² + ${5*b}`,n*n+5*b,`2 × ${n} + 1 : ${5*b}`],
      ['cmpgeo',`P (${t("квадрат","квадрат")}, a=${n})`,4*n,`L (${t("айлана","окружность")}, r=${b})`,2*Math.PI*b,`4 × ${n} : 2π × ${b}`],
      ['cmprem',`${k} mod ${b}`,k%b,`${n} mod 3`,n%3,`${k%b} : ${n%3}`],
      ['cmpfunc',`f(${n})`,n*n-5*n,`f(−${b})`,b*b+5*b,`${n*n}−${5*n} : ${b*b}+${5*b}`,'f(x) = x² − 5x. '],
      ['cmpstat',`P(X ≤ ${n})`,n/20,`P(X > ${c})`,(20-c)/20,`${n}/20 : ${20-c}/20`,t('1ден 20га чейинки бүтүн сандар тең ыктымалдык менен тандалат. ','X равновероятно выбирают из целых чисел от 1 до 20. ')],
      ['cmpabs14',`|−${k} + ${b}|`,k-b,String(n+4),n+4,`${k-b} : ${n+4}`],
      ['cmpineq14',`−${n}²`,-n*n,`−${4*k}`,-4*k,`−${n*n} : −${4*k}`],
      ['cmppercent14',`${n}% × 80`,n*.8,`20% × ${b*10}`,2*b,`80 × ${n} : 20 × ${10*b}`],
      ['cmpfrac14',`${k}/${n}`,k/n,`${b+5}/${b}`,(b+5)/b,`${k} × ${b} : ${b+5} × ${n}`],
      ['cmppower14',`2^${n}`,2**n,`4^${b}`,4**b,`2^${n} : 2^${2*b}`],
      ['cmptri14',`∠C (△ABC: ∠A=${a}°, ∠B=50°)`,130-a,'75°',75,`180°−${a}°−50° : 75°`],
      ['cmpmean14',`(${n}+${b}+${k})/3`,(n+b+k)/3,'9',9,`${n+b+k} : 27`],
      ['cmpcircle14',`π × ${n}²`,Math.PI*n*n,`${k}²`,k*k,`π < 4 → π × ${n}² < (2 × ${n})² < ${k}²`]
    ];
    for(const [topicId,left,x,right,y,proof,prefix=''] of pairs){
      const answer=Math.abs(x-y)<1e-10?2:x>y?0:1,id='qr25-'+topicId+'-'+n;
      rows.push({id,topicId,tags:[topicId],templateFamilyId:'qr25-'+topicId,language:lang,sec:'A',level:levels[topicId==='cmp1'?0:1],
        question:prefix+t('А жана Б мамычаларын салыштыргыла.','Сравните колонки А и Б.'),columns:[left,right],
        options:['А > Б','А < Б','А = Б',t('Маалымат жетишсиз','Недостаточно данных')],answer,
        explanation:t('Салыштыруу','Сравнение')+' → '+proof.replace(' : ',[' > ',' < ',' = '][answer])+' → '+['А > Б','А < Б','А = Б'][answer]+'.'});
    }
  }
  cache.set(lang,rows);
  return rows;
}
function graph(n,b){
  return `<svg viewBox="0 0 200 130" width="200" aria-label="AB"><path stroke="currentColor" fill="none" d="M24 8V110H192"/><path stroke="#149cb1" stroke-width="3" d="M24 ${110-4*n}L164 ${110-4*(n+2*b)}"/><g fill="currentColor" font-size="12"><text x="5" y="${112-4*n}">A</text><text x="170" y="${114-4*(n+2*b)}">B</text><text x="174" y="124">x</text><text x="9" y="15">y</text></g></svg>`;
}
function triangle(n){
  return `<svg viewBox="0 0 200 130" width="200" aria-label="ABC"><path stroke="currentColor" fill="none" stroke-width="2" d="M30 15V105H150Z M30 96H39V105"/><g font-size="12" fill="currentColor"><text x="13" y="15">A</text><text x="157" y="114">B</text><text x="15" y="117">C</text><text x="3" y="66">${3*n}</text><text x="78" y="122">${4*n}</text></g></svg>`;
}

// Group parameters before drawing. A cross-listed recipe enters the pool only once.
function prepare(bank,language,ids,difficulty,extra=true,seen=[]){
  const topics=new Set(ids),known=new Set(seen),groups=new Map(),signatures=new Set(),keys=new Set();
  const level=levels.indexOf(difficulty)+1;
  function add(q,generated){
    if(level&&tier(q)!==level)return;
    const key=selection.canonical(q),sig=selection.signature(q);
    if(keys.has(key)||signatures.has(sig))return;
    signatures.add(sig);keys.add(key);
    const name=selection.family(q)||q.skillFamilyId||key;
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push({q,generated,old:known.has(key)});
  }
  for(const id of topics)for(const q of bank.forTopic(id))add(q,false);
  for(const q of recipes(language))if(q.tags.some(tag=>topics.has(tag)))add(q,true);
  const families=groups.size;
  const count=[...groups.values()].reduce((total,rows)=>total+(extra&&rows[0].generated?rows.length:1),0);
  function pick(limit){
    const shuffled=bank.shuffle([...groups.values()]).map(group=>{
      const sorted=bank.shuffle(group).sort((a,b)=>Number(a.old)-Number(b.old));
      return extra&&sorted[0].generated?sorted:sorted.slice(0,1);
    });
    const output=[];
    for(const old of [false,true])for(let i=0;i<12;i++)for(const g of shuffled){
      const entry=g.filter(item=>item.old===old)[i];
      if(!entry)continue;
      const item=selection.shuffleOptions(entry.q);
      if(item.columns&&entry.generated){
        const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
        item.diagram='<div class="ort-columns">'+item.columns.map((v,index)=>'<div><b>'+['А','Б'][index]+'</b><div>'+esc(v)+'</div></div>').join('')+'</div>';
      }
      output.push(item);
      if(output.length===limit)return output;
    }
    return output;
  }
  return {count,families,pick};
}
module.exports={recipes,prepare,tier};
