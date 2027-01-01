(async () => {
  'use strict';
  await window.AGARTUU16.account.catch(() => null);
  const studio=window.AG_SUBJECT_3D;
  const bank = window.ORT15_SUBJECTS;
  const setup = document.getElementById('setup');
  const quiz = document.createElement('section');
  quiz.id = 'quiz';
  quiz.hidden = true;
  const print = document.getElementById('print');
  const history = document.getElementById('subjectHistory');
  const theory = document.getElementById('subjectTheory');
  const profile = window.ORT_PROFILE12;
  const pendingKey = profile.key('agartuu16_subject_pending');
  const resultKey = profile.key('agartuu16_subject_results');
  const rotationKey = profile.key('agartuu214_subject_rotation');
  const labels = 'АБВГ';
  const practice = document.getElementById('subjectPractice');
  const mock = document.getElementById('subjectMock');
  const tablist = document.getElementById('subjectTabs');
  const t = (ky, ru) => window.AGARTUU16.t(ky, ru);
  const testFormats = { geography:[9,15], math: [40,80], physics: [40,80], chemistry: [40,80], biology: [40,60],
    history: [40,60], english: [50,60], kyrgyz: [40,60], russian: [40,60] };
  const subjectTitle = { geography:'География',
    math: 'Математика', physics: 'Физика', chemistry: 'Химия', biology: 'Биология',
    history: 'История', english: 'Английский язык', kyrgyz: 'Кыргызский язык и литература', russian: 'Русский язык и литература'
  };
  const modes = { practice: t('Машыгуу','Практика'), mock: t('Сынамык тест','Пробный тест') };
  let selectedSubject;
  let attempt;
  let syncing = false;
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  function store(key, rows) { localStorage.setItem(key, JSON.stringify(rows)); }
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (text, action) => {
    const node = el('button', text, 'ag16-btn');
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  function choices(select, rows) {
    select.replaceChildren(...rows.map(([value, text]) => new Option(text, value)));
  }
  const subjects = el('select'), topics = el('select'), count = el('select'), level = el('select');
  const courseProgress = el('section', undefined, 'lesson-course-progress');
  const lessonBadges = new Map();
  const videoTopic = lesson => 'subject:' + selectedSubject + ':' + lesson.id;
  const notice = el('p', '', 'ag16-muted');
  const status = el('p', '', 'ag16-muted');
  status.setAttribute('role', 'status');
  choices(subjects, Object.entries(bank).map(([key, value]) => [key, t(value.name,subjectTitle[key])]));
  const initial = new URLSearchParams(location.search).get('subject');
  if (Object.hasOwn(bank, initial)) subjects.value = initial;
  choices(level, [['all', t("Бардык деңгээлдер","Все уровни")], ['easy', t("Жеңил","Лёгкий")], ['medium', t("Орточо","Средний")], ['hard', t("Кыйын","Сложный")], ['advanced', t("Өтө кыйын","Повышенный")]]);
  const actions = el('div', undefined, 'ag16-actions');
  actions.append(button(t("Машыгууну баштоо","Начать практику"), () => start()), button(t("Алсыз темалар","Слабые темы"), () => start(true)), button(t("PDF тест жана жооп барагы","Тест и бланк ответов PDF"), printTest));

  const activeEntries = subjectId => bank[subjectId].rows.map((question, index) => ({ question:window.AGARTUU_I18N.language==="ru" ? window.AG33_TRANSLATION(question) || question : window.AG33_KY(question), index }))
    .filter(({ index }) => !window.AGARTUU_LEGACY_ARCHIVE(subjectId, index));
  function pool() {
    return activeEntries(subjects.value)
      .filter(({ question }) => (topics.value === 'all' || question[0] === topics.value) &&
        (level.value === 'all' || (question[5] || 'medium') === level.value));
  }
  function refreshCount() {
    const distinctCount=window.AG31_SUBJECTS.distinct(pool()).length;
    const available = Math.min(100, distinctCount);
    choices(count, Array.from({ length: available }, (_, i) => [i + 1, String(i + 1)]));
    count.value = String(Math.min(available, 20));
    notice.textContent = available ? t(`Тандоого ${distinctCount} суроо туура келет.`,`Подходящих вопросов: ${distinctCount}.`) : t("Бул тема менен деңгээлде суроо жок.","Нет вопросов для выбранной темы и уровня.");
    count.disabled = !available;
    for (const action of actions.querySelectorAll('button')) action.disabled = !available;
  }

  const topicRu={
    "Катыш жана пропорция": "Отношение и пропорция",
    "Функциялардын композициясы": "Композиция функций",
    "Көп мүчөнү ажыратуу": "Разложение многочлена на множители",
    "Теңдемелер системасы": "Система уравнений",
    "Окшош үч бурчтуктар": "Подобные треугольники",
    "Геометриялык прогрессия": "Геометрическая прогрессия",
    "Орточо сан, медиана жана мода": "Среднее, медиана и мода",
    "Логарифмдик теңдемелер": "Логарифмические уравнения",
    "Түз сызыктын теңдемеси": "Уравнение прямой",
    "Парабола жана квадраттык моделдер": "Парабола и квадратичные модели",
    "Тең ылдамданган кыймыл": "Равноускоренное движение",
    "Басым жана суюктуктун басымы": "Давление и давление жидкости",
    "Архимед күчү": "Сила Архимеда",
    "Резисторлордун туташуусу": "Соединение резисторов",
    "Заттын абалы жана фазалык өтүү": "Агрегатные состояния и фазовые переходы",
    "Жарыктын чагылышы жана жалпак күзгү": "Отражение света и плоское зеркало",
    "Термелүү мезгили жана жыштык": "Период и частота колебаний",
    "Гук мыйзамы жана серпилгичтик": "Закон Гука и упругость",
    "Рычаг жана күч моменти": "Рычаг и момент силы",
    "Кыймылдын графиктери жана орун которуу": "Графики движения и перемещение",
    "Изотоптор жана массалык сан": "Изотопы и массовое число",
    "Иондор жана заряд балансы": "Ионы и баланс зарядов",
    "Химиялык байланыштар": "Химические связи",
    "Реакцияларды теңдөө жана түрлөрү": "Типы и уравнивание реакций",
    "Оксиддердин касиеттери": "Свойства оксидов",
    "Эритмени суюлтуу": "Разбавление раствора",
    "Углеводороддор жана гомологдук катарлар": "Углеводороды и гомологические ряды",
    "pH, индикатор жана нейтралдашуу": "pH, индикаторы и нейтрализация",
    "Кычкылдануу даражасы жана электрон балансы": "Степень окисления и электронный баланс",
    "Реакциянын теңдемеси жана чектөөчү реагент": "Уравнение реакции и лимитирующий реагент",
    "Клетка мембранасы жана осмос": "Клеточная мембрана и осмос",
    "Митоз жана мейоз": "Митоз и мейоз",
    "Фотосинтез жана клеткалык дем алуу": "Фотосинтез и клеточное дыхание",
    "Менделдик белгилердин тукум куушу": "Наследование признаков по Менделю",
    "Кан айлануунун чоң жана кичине айлампасы": "Большой и малый круги кровообращения",
    "Өсүмдүктөгү зат ташуу": "Транспорт веществ у растений",
    "Табигый тандалуу": "Естественный отбор",
    "Азык тору жана энергия агымы": "Пищевая сеть и поток энергии",
    "Фермент жана тамак сиңирүү": "Ферменты и пищеварение",
    "Тукум куучулук жана ыктымалдык": "Наследственность и вероятность",
    "Тарыхый хронология жана кылымдар": "Историческая хронология и века",
    "Тарыхый булак жана далилди салыштыруу": "Сопоставление источников и свидетельств",
    "Байыркы мамлекеттер жана жазма мыйзам": "Древние государства и писаные законы",
    "Түрк жана Кыргыз каганаттары": "Тюркский и Кыргызский каганаты",
    "Карахан мамлекети жана шаар маданияты": "Караханиды и городская культура",
    "Кокон хандыгы жана XIX кылымдагы өзгөрүүлөр": "Кокандское ханство и перемены XIX века",
    "XX кылымдагы кыргыз мамлекеттүүлүгү": "Кыргызская государственность в XX веке",
    "Өнөр жай төңкөрүшү": "Промышленный переворот",
    "Согуштан кийинки эл аралык уюмдар": "Послевоенные международные организации",
    "Кербен жолдору, шаарлар жана тарыхый далил": "Караванные пути, города и исторические свидетельства",
    "Кыргызстандын XX кылымдагы мамлекеттик макамы": "Государственный статус Кыргызстана в XX веке",
    "Англис тилинде убакытты жана чакты салыштыруу": "Время действия и грамматическое время",
    "Англис тилинде шарттуу сүйлөмдөр": "Условные предложения в английском языке",
    "Үндүүлөрдүн жоон жана ичке түрлөрү": "Гласные заднего и переднего ряда",
    "Муун жана ташымал": "Слог и перенос",
    "Уңгу жана мүчөнүн кызматы": "Функции корня и аффикса",
    "Зат атоочтун жөндөмөлөрү": "Падежи существительного",
    "Этиштин чагы жана жак мүчөсү": "Время глагола и личные окончания",
    "Төл сөз жана автордун сөзү": "Прямая речь и слова автора",
    "Каратма сөз жана тыныш белгиси": "Знаки препинания при обращении",
    "Эпос жана оозеки чыгармачылык": "Эпос и устное народное творчество",
    "Көркөм сөз каражаттары": "Средства художественной выразительности",
    "Кыргыз тилинде себеп, шарт жана каршылык": "Причина, условие и противопоставление в кыргызском языке",
    "Кыргыз тилинде уңгу, сөз жасоо жана форма": "Корень, словообразование и форма слова в кыргызском языке",
    "Орус тилинде согласование жана управление": "Согласование и управление в русском языке",
    "Орус тилинде үтүр жана грамматикалык негиз": "Запятая и грамматическая основа в русском языке"
  };
  function topicLabel(topic){
    const lesson=window.AGARTUU_SUBJECT_THEORY[selectedSubject].find(l=>l.topic===topic);
    return t(topic,lesson?.translation?.topic || topicRu[topic] || topic);
  }

  function content(tag,text){
    const node=el(tag,text);
    if(text.includes('\n'))node.style.whiteSpace='pre-line';
    if(text.includes('\\('))window.AGARTUU_MATH.text(node,text);
    return node;
  }

  const picker = el('div', undefined, 'ag-subject-grid ag-subject-catalog');
  const picks = Object.entries(bank).map(([key, value], index) => {
    const pick = el('a');
    pick.href = 'subject15.html?subject=' + encodeURIComponent(key);
    pick.onclick = event => { if (attempt && !clearAttempt()) event.preventDefault(); };
    pick.className = 'ag-subject-choice';
    pick.dataset.subject = key;
    const mark = el('span', undefined, 'ag-tile-icon');
    mark.innerHTML = window.AG_UI.icon(['chart','board','subject','logic','school','users','book','exam','school'][index]);
    const topics = new Set(activeEntries(key).map(({question})=>question[0])).size;
    pick.append(mark, el('b', t(value.name, subjectTitle[key])), el('small',
      topics + t(' тема · ',' тем · ') + activeEntries(key).length + t(' суроо',' заданий')));
    const arrow=el('span',undefined,'ag-catalog-arrow');
    arrow.innerHTML=window.AG_UI.icon('chevron');
    pick.append(arrow);
    picker.append(pick);
    return [key, pick];
  });
  if (!Object.hasOwn(bank, initial)) {
    const lab=el('a',t('3D лаборатория','3D-лаборатория'),'start31');
    lab.href='lab23.html';
    lab.insertAdjacentHTML('afterbegin',window.AG_UI.icon('subject'));
    const official=el('a',t('ЦООМО · 2026 · 8 предмет','ЦООМО · 2026 · 8 предметов'),'source31');
    official.href='https://testing.kg/media/uploads/2026/06/01/brosh_rus_2026.pdf';
    official.target='_blank';official.rel='noopener noreferrer';
    const head=el('div',undefined,'links31');head.append(lab,official);
    setup.replaceChildren(head,picker);
    setup.classList.add('ag-subject-catalog-panel');
    tablist.hidden = true;
    return;
  }
  const tabs = [
    ['theory', t('Теория','Теория'), theory], ['practice', modes.practice, practice],
    ['mock', modes.mock, mock], ['statistics', t('Статистика','Статистика'), history]
  ].map(([key, title, panel]) => {
    const tab = button(title, () => selectTab(key));
    tab.id = 'subject-tab-' + key;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tablist.append(tab);
    return { key, tab, panel };
  });

  function selectTab(key, focus = false) {
    if(tabs.find(entry=>entry.key===key)?.tab.disabled)return;
    studio.close();
    for (const entry of tabs) {
      const selected = entry.key === key;
      entry.panel.hidden = !selected;
      entry.tab.setAttribute('aria-selected', String(selected));
      entry.tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) entry.tab.focus();
    }
  }

  tablist.addEventListener('keydown', event => {
    const index = tabs.findIndex(({ tab }) => tab === event.target);
    if (index < 0) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[(next + tabs.length) % tabs.length].key, true);
  });

  function duringTest(active){
    for(const {key,tab} of tabs)tab.disabled=active && ['theory','practice'].includes(key);
    mockStart.hidden=active;
  }

  function clearAttempt(confirmExit = true) {
    if (confirmExit && attempt && !confirm(t("Учурдагы тест бүтө элек. Андан чыгасыңбы?","Тест ещё не завершён. Выйти?"))) return false;
    studio.close();
    clearInterval(attempt?.timer);
    attempt?.stop?.();
    attempt = null;
    duringTest(false);
    quiz.hidden = true;
    quiz.replaceChildren();
    return true;
  }

  const mockSummary = el('p');
  const mockStart = button(t("Сынамык тестти баштоо","Начать пробный тест"), () => start(false, 'mock'));
  const officialNote = el('p', '', 'ag16-muted');
  const officialLink = el('a', t('ЦООМОнун 2026-жылкы брошюрасы','Брошюра ЦООМО за 2026 год'));
  officialLink.href = 'https://testing.kg/media/uploads/2026/06/01/brosh_rus_2026.pdf';
  mock.append(el('h2', modes.mock), mockSummary, mockStart, officialNote, officialLink);

  function refresh() {
    selectedSubject = subjects.value;
    const subject = bank[selectedSubject];
    choices(topics, [['all', t("Бардык темалар","Все темы")], ...[...new Set(activeEntries(selectedSubject).map(({question}) => question[0]))].map(topic => [topic, topicLabel(topic)])]);
    picks.forEach(([key, pick]) => pick.setAttribute('aria-pressed', String(selectedSubject === key)));
    const [officialCount, minutes] = testFormats[selectedSubject];
    const size = Math.min(officialCount, activeEntries(selectedSubject).length);
    const time = Math.ceil(size * minutes / officialCount);
    mockSummary.textContent = t(
      `${size} суроо · ${time} мүнөт. Убакыт бүткөндө жооптор текшерилип, балл AGARTUU шкаласы менен эсептелет.`,
      `${size} заданий · ${time} мин. Когда время истечёт, ответы будут проверены по шкале AGARTUU.`);
    officialNote.textContent = t(`Расмий предметтик тест: ${officialCount} суроо, ${minutes} мүнөт.`,
      `Официальный предметный тест: ${officialCount} заданий, ${minutes} минут.`);
    officialLink.hidden = selectedSubject==='geography';
    if (officialLink.hidden) officialNote.textContent=t('AGARTUU машыгуусу · мектеп географиясы','Тренировка AGARTUU по школьной географии');
    if(size<officialCount&&selectedSubject!=='geography'){
      officialNote.textContent+=t(' Толук тестке суроо жетишсиз. Кыска вариант жеткиликтүү.',' Для полного варианта недостаточно заданий. Доступна сокращённая версия.');
    }
    mockStart.disabled = !size;
    refreshCount();
    showTheory(subject);
    showHistory();
  }

  function historyTimeline(){
    const events=[
      [1924,'РСФСРдин курамында Кара-Кыргыз автономиялуу облусу түзүлгөн.','В составе РСФСР образована Кара-Киргизская автономная область.'],
      [1926,'Кыргыз автономиялуу облусу РСФСРдин курамындагы автономиялуу республикага айланган.','Киргизская автономная область преобразована в автономную республику в составе РСФСР.'],
      [1936,'Кыргыз АССРи союздук республика болуп, СССРдин курамына түздөн-түз кирген.','Киргизская АССР получила статус союзной республики и вошла непосредственно в состав СССР.'],
      [1991,'31-августта Жогорку Кеңеш мамлекеттик көз карандысыздык жөнүндө декларацияны кабыл алган.','31 августа Верховный Совет принял декларацию о государственной независимости Кыргызстана.'],
      [1992,'2-мартта Кыргызстан Бириккен Улуттар Уюмуна мүчө болгон.','2 марта Кыргызстан стал членом Организации Объединённых Наций.'],
      [1993,'5-майда көз карандысыз Кыргызстандын биринчи Конституциясы кабыл алынган.','5 мая принята первая Конституция независимого Кыргызстана.']
    ];
    const card=el('section',undefined,'ag16-theory-lesson');
    const dates=el('div',undefined,'ag16-actions'),fact=el('p');
    fact.setAttribute('aria-live','polite');
    function show(index){
      const [year,ky,ru]=events[index];
      Array.from(dates.children).forEach((b,i)=>{b.setAttribute('aria-pressed',i===index);b.textContent=(i===index?'● ':'')+events[i][0]});
      fact.textContent=year+' · '+t(ky,ru);
    }
    events.forEach(([year],i)=>dates.append(button(String(year),()=>show(i))));
    card.append(el('h3',t('Кыргызстандын мамлекеттүүлүгү','Государственность Кыргызстана')),dates,fact);
    show(0);return card;
  }

  function showTheory(subject) {
    const lessons = window.AGARTUU_SUBJECT_THEORY[selectedSubject];
    const expanded = lessons.filter(lesson => lesson.chapter).length;
    theory.replaceChildren(el('h2', t(subject.name,subjectTitle[selectedSubject]) + ' · Теория'),
      el('p', t(`${lessons.length} сабак · ${expanded} кеңейтилген бөлүм`,`${lessons.length} уроков · ${expanded} расширенных разделов`), 'ag16-muted'));
    const scope = window.AGARTUU_SUBJECT_STANDARDS[selectedSubject];
    if(scope)theory.append(el('p', t(...scope.focus)),el('small',t('ЦООМО 2026, б. ','ЦООМО 2026, с. ')+scope.pages,'ag16-muted'));
    if(selectedSubject==='history')theory.append(historyTimeline());
    theory.append(courseProgress);
    if(['math','physics','russian'].includes(selectedSubject)){
      const catalog=el('details',undefined,'ag16-theory-lesson');
      catalog.append(el('summary',t('Класстар боюнча сабактар','Уроки по классам')));
      const list=el('div',undefined,'ag16-actions');
      catalog.append(list);theory.append(catalog);
      catalog.ontoggle=async()=>{
        if(!catalog.open||list.childElementCount)return;
        try{
          const {units}=await (await fetch('/api/school22/catalog')).json();
          list.replaceChildren();
          for(const u of units.filter(row=>row.subject===selectedSubject)){
            const link=el('a',u.grade+t('-класс',' класс')+' · '+t(...u.title),'ag16-btn');
            link.href='/school22.html?unit='+encodeURIComponent(u.id);
            list.append(link);
          }
        }catch{list.textContent=t('Жүктөө катасы','Не удалось загрузить уроки')}
      };
    }
    lessonBadges.clear();
    for (const lesson of lessons) {
      const section = el('details', undefined, 'ag16-theory-lesson');
      section.dataset.topic = lesson.topic;
      const summary = el('summary');
      summary.append(el('span', t(lesson.topic,lesson.translation?.topic||lesson.topic)));
      const badge = el('small', '', 'ag16-muted');
      lessonBadges.set(lesson.topic, {section, badge});
      summary.append(badge);
      if(studio.topics[selectedSubject]?.[lesson.topic]){
        summary.prepend(el('span','3D','scene-badge'));
      }
      section.append(summary);
      section.addEventListener('toggle', () => {
        if (!section.open || section.childElementCount > 1) return;
        if (lesson.chapter) section.append(window.AGARTUU_LESSON_BOOK.render(lesson.chapter));
        else {
          lesson.theory.forEach((text,index) => section.append(el('p', t(text,lesson.translation?.theory[index]||text))));
          const [prompt, solution] = lesson.worked;
          section.append(el('h3', t('Чыгарылган мисал','Разобранный пример')),
            el('p', t(prompt,lesson.translation?.worked[0]||prompt)), el('p', t(solution,lesson.translation?.worked[1]||solution)));
          if (lesson.pitfall) section.append(el('h3', t('Типтүү ката', 'Типичная ошибка')),
            el('p', t(lesson.pitfall,lesson.translation?.pitfall || lesson.pitfall)));
        }
        const video = el('div', '', 'ag16-actions');
        studio.lesson(section,selectedSubject,lesson.topic);
        section.append(video);
        window.AGARTUU_EXAM21.exactVideo(video, videoTopic(lesson), window.AGARTUU_I18N.language);
        const actions=el("div",undefined,"ag16-actions");
        actions.append(button(t("Ушул темадан машыгуу","Практиковаться по этой теме"), () => {
          selectTab('practice', true);
          topics.value = lesson.topic;
          level.value = 'all';
          refreshCount();
        }));
        if(activeEntries(selectedSubject).some(({question})=>question[0]===lesson.topic)){
          actions.append(button(t('Тема боюнча тест','Тест по теме'),()=>start(false,'mock',lesson.topic)));
        }
        section.append(actions);
      });
      theory.append(section);
    }
  }

  const subjectHeading = document.getElementById('subjectHeading');
  if (Object.hasOwn(bank, initial)) {
    subjectHeading.querySelector('h1').textContent = t(bank[initial].name, subjectTitle[initial]);
    const catalogLink = el('a', t("Бардык предметтер","Все предметы"), 'ag16-btn ag16-plain');
    catalogLink.href = 'subject15.html';
    catalogLink.onclick = event => { if (!clearAttempt()) event.preventDefault(); };
    const review = el('p', t('Бул материалдардын расмий программага шайкештиги толук ырастала элек.',
      'Соответствие всех материалов официальной программе ещё проверяется.'), 'ag16-muted');
    setup.append(catalogLink, review, status);
  } else setup.append(el('h2', t("Предметти танда","Выберите предмет")), picker, status);
  const form = el('div', undefined, 'ag-subject-form ag16-form');
  for (const [id, label, control] of [['agTopic', t("Тема","Тема"), topics], ['agDifficulty', t("Татаалдык","Сложность"), level], ['agCount', t("Суроолордун саны","Количество вопросов"), count]]) {
    control.id = id;
    const field = el('label', label);
    field.append(control);
    form.append(field);
  }
  const quick=button(t('Кыска тест','Короткий тест'),()=>{
    topics.selectedIndex=0;level.selectedIndex=0;refreshCount();
    count.value=String(Math.min(5,count.options.length));
    if(!count.disabled)start(false,'practice');
  });
  practice.append(el('h2', t("Тема боюнча машыгуу","Практика по теме")), form, notice, actions,quick);
  topics.onchange = level.onchange = refreshCount;

  function showCourseProgress(rows) {
    const latest = new Map();
    for (const row of rows) for (const [topic, grade] of Object.entries(row.topics || {}))
      latest.set(topic, grade);
    let practiced = 0;
    let next;
    for (const [topic, {section, badge}] of lessonBadges) {
      const result = latest.get(topic);
      if (result?.total > 0) {
        practiced++;
        badge.textContent = ' · ' + result.correct + '/' + result.total;
      } else {
        next ||= section;
        badge.textContent = '';
      }
    }
    const label = t('Машыгылган темалар', 'Темы с выполненной практикой');
    const meter = el('progress');
    meter.max = Math.max(1, lessonBadges.size);
    meter.value = practiced;
    meter.setAttribute('aria-label', label);
    courseProgress.replaceChildren(el('p', label + ' · ' + practiced + '/' + lessonBadges.size), meter);
    if (next) courseProgress.append(button(t('Кийинки теманы ачуу', 'Открыть следующую тему'), () => {
      next.open = true;
      next.querySelector('summary').focus();
    }));
  }

  function showHistory() {
    const rows = read(resultKey).filter(row => row.subject === selectedSubject);
    showCourseProgress(rows);
    history.replaceChildren(el('h2', t("Предметтик жыйынтыктар","Предметные результаты")));
    if (!rows.length) {
      history.append(el('p', t("Бул предметтен сакталган тест жок.","По этому предмету пока нет сохранённых тестов."), 'ag16-empty'));
      return;
    }
    const mocks = rows.filter(row => row.mode === 'mock');
    const best = mocks.reduce((highest, row) => Math.max(highest, row.score), 0);
    history.append(el('p', t(`Аракеттер: ${rows.length} · Сынамык тест: ${mocks.length}`,`Попытки: ${rows.length} · Пробный тест: ${mocks.length}`) +
      (mocks.length ? t(` · Эң жогорку балл: ${best}/150`,` · Лучший балл: ${best}/150`) : '')));
    const list = el('ul', undefined, 'ag16-dashlist');
    for (const row of rows.slice(-12).reverse()) {
      const item = el('li');
      const graph = el('meter');
      graph.min = 0;
      graph.max = 150;
      graph.value = row.score;
      graph.setAttribute('aria-label', t("Машыгуу баллы ","Тренировочный балл ") + row.score + ' / 150');
      item.append(el('span', `${modes[row.mode] || modes.practice} · ${window.AGARTUU_I18N.date(row.date)}`), graph, el('b', `${row.score} / 150 · ${row.percent}%`));
      list.append(item);
    }
    history.append(el('h3', t("Акыркы жыйынтыктар","Последние результаты")), list);
    const totals = new Map();
    for (const row of rows) for (const [name, result] of Object.entries(row.topics || {})) {
      const topic = totals.get(name) || { correct: 0, total: 0 };
      topic.correct += result.correct;
      topic.total += result.total;
      totals.set(name, topic);
    }
    if (totals.size) {
      const topicsList = el('ul', undefined, 'ag16-dashlist');
      for (const [name, result] of [...totals].sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)) {
        topicsList.append(el('li', `${topicLabel(name)} · ${result.correct}/${result.total} ${t('туура','верных')} · ${result.total-result.correct} ${t('ката же жоопсуз','ошибок или пропусков')}`));
      }
      history.append(el('h3', t("Темалар боюнча тактык","Точность по темам")), topicsList);
    }
  }

  function inPracticeOrder(entries,subject,weakness=new Map()) {
    const enabled = Boolean(subject);
    const rounds = enabled ? read(rotationKey).filter(row=>row.subject===subject).slice(-3) : [];
    const counts = new Map();
    for (const round of rounds) for (const index of round.indices) counts.set(index,(counts.get(index)||0)+1);
    const ranked=entries.map(entry=>({ ...entry, order:Math.random(), views:counts.get(entry.index)||0,
      weight:weakness.get(entry.question[0])||0 })).sort((a,b)=>a.views-b.views || b.weight-a.weight || a.order-b.order);
    return window.AG31_SUBJECTS.distinct(ranked);
  }

  function selectQuestions(adaptive) {
    const recent = read(resultKey).filter(row => row.subject === subjects.value).slice(-5);
    const weakness = new Map();
    for (const row of recent) for (const index of row.mistakes) {
      const topic = bank[subjects.value].rows[index]?.[0];
      weakness.set(topic, (weakness.get(topic) || 0) + 1);
    }
    return inPracticeOrder(pool(),subjects.value,adaptive?weakness:undefined).slice(0,Number(count.value));
  }

  function mockQuestions(rows, maximum) {
    const groups = new Map();
    const ranked=inPracticeOrder(rows,selectedSubject);
    ranked.forEach(({ question, index, views }) => {
      if (!groups.has(question[0])) groups.set(question[0], []);
      groups.get(question[0]).push({ question, index, views });
    });
    const ordered = [...groups.values()].map(group => ({ group, order: Math.random() })).sort((a, b) => a.order - b.order);
    const selected = [];
    const limit = Math.min(maximum, ranked.length);
    while (selected.length < limit) {
      // Balance topics among equally fresh questions before taking repeats.
      const available=ordered.filter(({group})=>group.length);
      const minimum=Math.min(...available.map(({group})=>group[0].views));
      for (const { group } of available) {
        if (group[0].views!==minimum) continue;
        selected.push(group.shift());
        if (selected.length===limit) break;
      }
    }
    return selected;
  }

  let startingPractice = false;
  async function start(adaptive = false, mode = 'practice',topic=null) {
    if (startingPractice) return;
    const selected = selectedSubject;
    const timed = mode === 'mock';
    const [officialCount, minutes] = testFormats[selected];
    const entries = timed ? mockQuestions(activeEntries(selected).filter(({question})=>!topic||question[0]===topic), officialCount) : selectQuestions(adaptive);
    if (!entries.length || attempt && !confirm(t('Учурдагы тест бүтө элек. Андан чыгасыңбы?','Тест ещё не завершён. Выйти?'))) return;
    startingPractice = true;
    try { await window.AGARTUU16.reservePractice(timed?'test':'practice',entries.length); }
    catch (error) { status.textContent = error.message; return; }
    finally { startingPractice = false; }
    if (selected!==selectedSubject) return;
    clearAttempt(false);
    status.textContent = '';
    if (selected) {
      try { store(rotationKey,[...read(rotationKey),{subject:selected,indices:entries.map(row=>row.index)}].slice(-40)); }
      catch { /* The test remains playable when local storage is unavailable. */ }
    }
    print.replaceChildren();
    const started = Date.now();
    const deadline = started + Math.ceil(entries.length * minutes / officialCount) * 60000;
    const current = { timer: null,timed };
    attempt = current;
    duringTest(timed);
    (timed ? mock : practice).append(quiz);
    selectTab(mode);
    quiz.hidden = false;
    quiz.replaceChildren(el('h3', t(bank[selected].name,subjectTitle[selected]) + ' · ' + modes[mode]));
    if(topic)quiz.append(el('p',topicLabel(topic)));
    const timer = el('p', '', 'subject-deadline');
    if (timed) {
      timer.setAttribute('role', 'timer');
      quiz.append(timer);
    }
    const form = el('form');
    entries.forEach(({ question }, i) => {
      const fieldset = el('fieldset', undefined, 'b15-q');
      fieldset.append(content('legend', `${i + 1}. ${question[1]}`));
      window.AG31_SUBJECTS.illustrate(fieldset,question);
      studio.figure(fieldset,question);
      question[2].forEach((option, j) => {
        const label = el('label');
        const radio = el('input');
        radio.type = 'radio';
        radio.name = 'q' + i;
        radio.value = j;
        label.append(radio, content('span',option));
        fieldset.append(label);
      });
      form.append(fieldset);
    });
    form.append(el('button', t("Текшерүү","Проверить"), 'ag16-btn'));
    function finish(expired) {
      if (attempt !== current) return;
      const formData = new FormData(form);
      const answers = entries.map((_, i) => formData.has('q' + i) ? Number(formData.get('q' + i)) : null);
      if (!expired && answers.includes(null) && !confirm(t("Жоопсуз суроолор бар. Тестти бүтүрөсүңбү?","Есть вопросы без ответов. Завершить тест?"))) return;
      studio.close();
      clearInterval(current.timer);
      attempt = null;
      duringTest(false);
      if(timed)selectTab('mock');
      const elapsed = Math.max(0, Math.round((Math.min(Date.now(), timed ? deadline : Infinity) - started) / 1000));
      const item = { id: crypto.randomUUID(), subject: selected, mode, elapsed: Math.min(172800, elapsed),
        responses: entries.map(({ index }, i) => [index, answers[i]]) };
      showResult(item, entries, answers, expired, current.stop());
    }
    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      timer.textContent = t('Калган убакыт', 'Оставшееся время') + ' · ' + window.AGARTUU_EXAM21.clock(remaining);
      if (!remaining) finish(true);
    }
    form.onsubmit = event => {
      event.preventDefault();
      finish(timed && Date.now() >= deadline);
    };
    quiz.append(form);
    current.stop=window.AG23_REPLAY.track(form,[...form.querySelectorAll('fieldset')]);
    if (timed) {
      tick();
      current.timer = setInterval(tick, 250);
    }
    quiz.scrollIntoView({ block: 'start' });
  }

  function showResult(item, entries, answers, expired, trace) {
    let correct = 0;
    const mistakes = [];
    const byTopic = new Map();
    const review = el('div');
    entries.forEach(({ index, question }, i) => {
      const ok = answers[i] === question[3];
      if (ok) correct++;
      else mistakes.push(index);
      const topic = byTopic.get(question[0]) || { correct: 0, total: 0 };
      topic.total++;
      if (ok) topic.correct++;
      byTopic.set(question[0], topic);
      const detail = el('details');
      detail.append(content('summary', `${i + 1}. ${ok ? t("Туура","Верно") : answers[i] === null ? t("Жоопсуз","Без ответа") : t("Ката","Ошибка")}. ${question[1]}`),
        content('p', t("Туура жооп: ","Правильный ответ: ") + question[2][question[3]]), content('p', question[4]));
      window.AG31_SUBJECTS.illustrate(detail,question);
      studio.review(detail,question);
      review.append(detail);
    });
    const unanswered = answers.filter(answer => answer === null).length;
    const total = entries.length;
    const score = Math.round(150 * correct / total);
    const percent = Math.round(100 * correct / total);
    quiz.replaceChildren(el('h2', `${score} / 150 · ${percent}%`), el('p', t("AGARTUU машыгуу баллы","Тренировочный балл AGARTUU")),
      el('p', t('Туура', 'Верно') + `: ${correct} · ` + t('Ката', 'Ошибок') + `: ${total - correct - unanswered} · ` + t('Жоопсуз', 'Без ответа') + `: ${unanswered} · ` + window.AGARTUU_EXAM21.clock(item.elapsed)));
    if (expired) quiz.append(el('p', t("Убакыт бүттү. Тест автоматтык түрдө аяктады.","Время вышло. Тест завершён автоматически.")));
    for (const [topic, result] of byTopic) quiz.append(el('p', `${topicLabel(topic)} · ${result.correct}/${result.total}`));
    const weak = [...byTopic].filter(([, grade]) => grade.correct < grade.total)
      .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total).slice(0, 3);
    if (weak.length) {
      const plan = el('section', undefined, 'exam21-topics');
      plan.append(el('h3', t('Кайталоо планы', 'План повторения')));
      for (const [topic] of weak) {
        const lesson = window.AGARTUU_SUBJECT_THEORY[selectedSubject].find(item => item.topic === topic);
        const practiceTopic = button(t('Машыгуу: ', 'Практика: ') + topicLabel(topic), () => {
          topics.value = topic;
          level.value = 'all';
          refreshCount();
          selectTab('practice', true);
        });
        const row = el('div', '', 'ag16-actions');
        row.append(practiceTopic);
        plan.append(row);
        if (lesson) {
          const video = el('span');
          row.append(video);
          window.AGARTUU_EXAM21.exactVideo(video, videoTopic(lesson), window.AGARTUU_I18N.language);
        }
      }
      quiz.append(plan);
    }
    quiz.append(window.AG23_REPLAY.timeline(review,trace,entries.map(entry=>entry.question),t));
    quiz.append(review, button(t("Кайра машыгуу","Повторить практику"), () => start(true)),
      button(t("Статистиканы көрүү","Посмотреть статистику"), () => selectTab('statistics', true)));
    try {
      store(resultKey, [...read(resultKey), { id: item.id, subject: item.subject, mode: item.mode, score, percent, mistakes, topics: Object.fromEntries(byTopic), date: new Date().toISOString() }]);
      if (profile.id) store(pendingKey, [...read(pendingKey), item]);
      status.textContent = t("Жыйынтык ушул түзмөккө сакталды.","Результат сохранён на этом устройстве.");
      showHistory();
      sync();
    } catch { status.textContent = t("Браузерде жыйынтыкты сактоого орун жетишсиз.","В браузере не хватает места для сохранения результата."); }
  }

  async function sync() {
    if (syncing || !profile.id || !navigator.onLine) return;
    syncing = true;
    try {
      const accountResponse = await fetch('/api/account/me', { cache: 'no-store' });
      if (!accountResponse.ok) throw Error();
      const account = await accountResponse.json();
      if (account.profileId !== profile.id) return;
      for (const item of read(pendingKey)) {
        const response = await fetch('/api/account/subject-results', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item, profileId: profile.id })
        });
        if (!response.ok) throw Error();
        // Only acknowledge the exact attempt persisted by this account.
        const { result } = await response.json();
        if (result?.id !== item.id || result.subject !== item.subject) throw Error();
        store(pendingKey, read(pendingKey).filter(row => row.id !== item.id));
      }
      const response = await fetch('/api/account/subject-results', { cache: 'no-store' });
      if (!response.ok) throw Error();
      const { results } = await response.json();
      const rows = new Map(read(resultKey).map(row => [row.id, row]));
      results.forEach(row => rows.set(row.id, row));
      store(resultKey, [...rows.values()].sort((a, b) => a.date.localeCompare(b.date)));
      showHistory();
      status.textContent = '';
    } catch { status.textContent = t("Байланыш калыбына келгенде жыйынтык кайра жөнөтүлөт.","Результат отправится после восстановления связи."); }
    finally { syncing = false; }
  }

  function printTest() {
    const entries = selectQuestions(false);
    if (!entries.length) return;
    const name = t(bank[subjects.value].name,subjectTitle[subjects.value]);
    print.replaceChildren(el('h1', 'AGARTUU · ' + name), el('p', t("Машыгуу варианты: ","Тренировочный вариант: ") + Date.now().toString(36)));
    entries.forEach(({ question }, i) => {
      const block = el('div', undefined, 'b15-q');
      block.append(content('b', `${i + 1}. ${question[1]}`));
      window.AG31_SUBJECTS.illustrate(block,question);
      question[2].forEach((option, j) => block.append(content('div', labels[j] + ') ' + option)));
      print.append(block);
    });
    const answerSheet = el('section'), key = el('section');
    answerSheet.style.breakBefore = key.style.breakBefore = 'page';
    answerSheet.append(el('h2', t("Жооп баракчасы","Бланк ответов")));
    entries.forEach((_, i) => answerSheet.append(el('p', `${i + 1}.  ○ А     ○ Б     ○ В     ○ Г`)));
    key.append(el('h2', t("Мугалим үчүн жооп ачкычы","Ключ ответов для учителя")), el('p', entries.map(({ question }, i) => `${i + 1}. ${labels[question[3]]}`).join('   ')));
    print.append(answerSheet, key);
    window.print();
  }

  refresh();
  selectTab('theory');
  try {
    const topic = decodeURIComponent(location.hash.slice(1));
    const current = [...theory.querySelectorAll('details')].find(lesson => lesson.dataset.topic === topic);
    if (current) { current.open = true; current.scrollIntoView(); }
  } catch { /* Ignore an invalid URL fragment. */ }
  window.addEventListener('online', sync);
  sync();
})();
