(() => {
  'use strict';

  const math = [
    ['numbers', 'Сандар жана арифметика', 'Числа и арифметика', 'cmprem cmp1', 'int14 signed even14 prime divis gcd14 lcm14 rem14 round units time14 factorial fact14'],
    ['fractions', 'Бөлчөктөр', 'Дроби', 'cmpfrac14', 'frac decimal mixed14 fracadd14 fracmul14'],
    ['percent', 'Пайыз жана пропорция', 'Проценты и пропорции', 'cmppercent14', 'ratio percent discount14 percentup14 scale14 mix14'],
    ['powers', 'Даражалар жана тамырлар', 'Степени и корни', 'cmppower14 cmp2', 'pow14 root14 powers log'],
    ['algebra', 'Алгебра', 'Алгебра', 'cmpabs14 cmp3', 'abs14 formulas poly algebrafrac set'],
    ['equations', 'Теңдемелер жана барабарсыздыктар', 'Уравнения и неравенства', 'cmpineq14', 'linear numineq14 linineq14 systems quad abseq14 quadineq14 ineqsys14 absineq14 rationalineq14 radialeq14 fractioneq14 exponential'],
    ['functions', 'Функциялар жана графиктер', 'Функции и графики', 'cmpfunc', 'func funvalue14 slope14 domain arithprog14 geomprog14 prog'],
    ['geometry', 'Геометрия', 'Геометрия', 'cmptri14 cmpcircle14 cmpgeo', 'angles14 vertical14 lines parallel14 parallel_same14 triangle triang14 isosceles14 pythag similar14 tri_area14 quadshape square14 rect14 parallelogram14 rhomb14 trap14 circle circlelen14 circlearea14 inscribed14 incircle193 circumcircle193 plane coord symmetry origin_sym14 axis_sym14 translation14 vector14 solid coord3 cube14 cuboid14 prism14 pyramid14 cylinder14 cone14 sphere14 cubearea14 cylarea14 spherearea14 solidarea volumes'],
    ['trigonometry', 'Тригонометрия', 'Тригонометрия', '', 'trig trigeq'],
    ['statistics', 'Статистика жана ыктымалдуулук', 'Статистика и вероятность', 'cmpmean14 cmpstat', 'mean14 median14 mode14 stats prob14 comb14 prob'],
    ['applications', 'Колдонмо маселелер', 'Прикладные задачи', '', 'word speed age14 work logic']
  ];
  const definitions = {
    A: math.map(([id, ky, ru, ids]) => [id, ky, ru, ids]),
    B: math.map(([id, ky, ru, ,ids]) => [id, ky, ru, ids]),
    C: [
      ['relations', 'Сөздөрдүн байланышы', 'Связи между словами', 'analogy analogy_syn analogy_part analogy_whole14 analogy_cause analogy_tool analogy_func14 analogy_order'],
      ['completion', 'Сүйлөмдүн логикасы', 'Логика предложения', 'complete cause14 contrast14 complete_logic']
    ],
    D: [
      ['evidence', 'Тексттеги маалымат', 'Информация в тексте', 'read_fact14 read_order14 read1 read2 read_context'],
      ['argument', 'Тыянак жана автордун ою', 'Выводы и позиция автора', 'read_cause read_infer read_argument read3 read_style']
    ],
    E: [
      ['orthography', 'Орфография жана сөз жасоо', 'Орфография и словообразование', 'spell syllable harmony suffix compound'],
      ['morphology', 'Сөз түркүмдөрү жана мааниси', 'Части речи и значение слов', 'morph noun case adjective numeral pronoun verb adverb lexic idiom speech'],
      ['syntax', 'Синтаксис жана тыныш белгилер', 'Синтаксис и пунктуация', 'syntax subject14 predicate14 sentence question14 punct uniform comma_uniform14 address comma_address14 intro14 dash colon14 dash_subject14 direct14']
    ]
  };

  const categories = Object.fromEntries(Object.entries(definitions).map(([section, rows]) => [
    section, rows.filter(row => row[3]).map(([id, ky, ru, ids]) => ({ id, label: [ky, ru], ids: ids.split(' ') }))
  ]));
  const location = new Map(Object.values(categories).flatMap(rows => rows.flatMap(category =>
    category.ids.map(id => [id, category]))));
  const api = { categories, location };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.AGARTUU_TOPIC_CATALOG = api;
})();
