(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const sections = window.AGARTUU_SMART_CORE.sections;
  const words = {
    ky: {
      map:'Билим картасы', next:'Кийинки сунуш', diagnostic:'Диагностика', filter:'Бөлүм', status:'Абалы', all:'Баары',
      mastered:'Өздөштүрүлгөн',learning:'Үйрөнүп жатасыз',review:'Кайталоо керек',unmeasured:'Азырынча текшериле элек',
      last:'Акыркы машыгуу', prerequisites:'Адегенде', following:'Кийинки байланышкан тема', links:'Темалардын байланышы',
      evidence:'Текшерилген жооп', empty:'Бул тандоодо тема жок.', signin:'Аккаунтка кирүү',
      error:'Маалыматты жүктөө мүмкүн болгон жок.', loading:'Жүктөлүп жатат…',
      practice:'Адаптивдүү машыгуу', start:'Машыгууну баштоо', nextQuestion:'Жоопту бекитүү', skip:'Өткөрүү',
      shortage:'Бул тема боюнча текшерилген суроо жетишсиз.', locked:'Машыгуу сынактан кийин ачылат.',
      reviewAnswers:'Жоопторду талдоо', again:'Жаңы машыгуу', easy:'Жеңил', medium:'Орто', hard:'Татаал',
      practiceIntro:'Мурунку жоопторуңузга жараша тандалган тапшырмаларды аткарыңыз.',
      daily:'Бүгүнкү машыгуу', dailyIntro:'Убакытты болжол менен тандаңыз. Өз ыргагыңызда машыксаңыз болот.',
      minutes:'Мүнөт', calendar:'Апталык календарь', month:'Ушул ай', rest:'Эс алуу күндөрү', save:'Сактоо',
      done:'Аяктады', days:'Күндөр', correct:'Туура', saved:'Сакталды', time:'Машыгуу убактысы', seconds:'сек.',
      weekday:['Дүйшөмбү','Шейшемби','Шаршемби','Бейшемби','Жума','Ишемби','Жекшемби'],
    },
    ru: {
      map:'Карта знаний', next:'Следующая рекомендация', diagnostic:'Диагностика', filter:'Раздел', status:'Статус', all:'Все',
      mastered:'Освоено',learning:'В процессе изучения',review:'Нужно повторить',unmeasured:'Пока не проверено',
      last:'Последняя практика', prerequisites:'Сначала', following:'Связанная следующая тема', links:'Связь между темами',
      evidence:'Проверенные ответы', empty:'По выбранным условиям тем нет.', signin:'Войти в аккаунт',
      error:'Не удалось загрузить данные.', loading:'Загрузка…',
      practice:'Адаптивная практика', start:'Начать практику', nextQuestion:'Подтвердить ответ', skip:'Пропустить',
      shortage:'По этой теме недостаточно проверенных вопросов.', locked:'Практика откроется после экзамена.',
      reviewAnswers:'Разбор ответов', again:'Новая практика', easy:'Легко', medium:'Средне', hard:'Сложно',
      practiceIntro:'Решайте задания, подобранные с учётом ваших предыдущих ответов.',
      daily:'Тренировка на сегодня', dailyIntro:'Выберите ориентир по времени. Занимайтесь в своём темпе.',
      minutes:'Минуты', calendar:'Календарь недели', month:'В этом месяце', rest:'Дни отдыха', save:'Сохранить',
      done:'Выполнено', days:'Дни', correct:'Верно', saved:'Сохранено', time:'Время практики', seconds:'сек.',
      weekday:['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'],
    }
  };
  let user;
  let locale;
  let generation = 0;
  let sectionFilter = '';
  let stateFilter = '';
  const t = key=>words[locale][key];
  const name = row=>(locale==='ru' && window.AGARTUU_TOPIC_TITLES_RU?.[row.id]) || row.title;
  const node = (tag,text,css) => {
    const element = document.createElement(tag);
    if (text != null) element.textContent=text;
    if (css) element.className=css;
    return element;
  };
  const anchor = (text,url,button=false) => {
    const element = node('a',text,button?'ag16-btn':null);
    element.href=url;
    return element;
  };
  const topicLink = row=>anchor(name(row),'/topics.html#'+encodeURIComponent(row.id));
  const date = value => new Intl.DateTimeFormat(locale==='ru'?'ru-RU':'ky-KG',
    {day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bishkek'}).format(new Date(value));
  const duration = seconds=>seconds<60 ? seconds+' '+t('seconds') : Math.floor(seconds/60)+' '+t('minutes').toLowerCase();
  function labeledSelect(text,choices,selected,onchange) {
    const label = node('label',text,'learning20-label');
    const select = node('select');
    for (const [value,label] of choices) select.add(new Option(label,value));
    select.value=selected;
    select.onchange=()=>onchange(select.value);
    label.append(select);
    return label;
  }
  function renderMap(map) {
    const body = $('learningMain');
    body.replaceChildren();
    const index = new Map(map.topics.map(row=>[row.id,row]));
    const next = index.get(map.next);
    if (next) {
      const panel = node('section',null,'ag16-panel learning20-panel');
      panel.append(node('h2',t('next')),topicLink(next));
      panel.append(anchor(t('practice'),'/learning20.html?topic='+encodeURIComponent(next.id)+'#practice',true));
      const chain = node('div',null,'learning20-path');
      const before = map.links.filter(([,to])=>to===next.id).map(([from])=>index.get(from));
      const after = map.links.filter(([from])=>from===next.id).map(([,to])=>index.get(to));
      if (before.length) chain.append(node('b',t('prerequisites')),...before.map(topicLink));
      if (after.length) chain.append(node('b',t('following')),...after.map(topicLink));
      if (chain.childElementCount) panel.append(chain);
      body.append(panel);
    }
    const list = node('ul',null,'learning20-topic-list');
    const empty = node('p',t('empty'));
    const states = ['mastered','learning','review','unmeasured'];
    const redraw = () => {
      const shown = map.topics.filter(row=>(!sectionFilter || row.section===sectionFilter) &&
        (!stateFilter || row.status===stateFilter));
      list.replaceChildren(...shown.map(row=>{
        const li = node('li',null,'learning20-topic');
        li.dataset.state=row.status;
        const title = node('h3');
        title.append(topicLink(row));
        li.append(title,node('p',t(row.status)),node('small',t('evidence')+' · '+row.evidence));
        if (row.percent!==null) {
          const progress = node('progress');
          progress.max=100;
          progress.value=row.percent;
          progress.setAttribute('aria-label',name(row)+' · '+row.percent+'%');
          li.append(progress,node('span',row.percent+'%'));
        }
        if (row.last) li.append(node('small',t('last')+' · '+date(row.last)));
        const related = map.links.filter(link=>link.includes(row.id)).map(link=>index.get(link.find(id=>id!==row.id)));
        if (related.length) {
          const edges = node('details');
          edges.append(node('summary',t('links')));
          const links = node('div',null,'learning20-path');
          links.append(...related.map(topicLink));
          edges.append(links);
          li.append(edges);
        }
        return li;
      }));
      empty.hidden=shown.length>0;
    };
    const filters = node('div',null,'learning20-filters');
    filters.append(labeledSelect(t('filter'),[['',t('all')],...Object.entries(sections).map(([id,section])=>[id,section[locale]])],
      sectionFilter,value=>{sectionFilter=value;redraw();}));
    filters.append(labeledSelect(t('status'),[['',t('all')],...states.map(state=>[state,t(state)])],
      stateFilter,value=>{stateFilter=value;redraw();}));
    body.append(filters,list,empty);
    redraw();
  }
  async function request(resource,body) {
    const response = await fetch('/api/account/learning20/'+resource,{cache:'no-store',
      ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,profileId:user.profileId})} : {})});
    if (!response.ok) {
      const data = await response.json().catch(()=>null);
      throw Error(data?.code || String(response.status));
    }
    return response.json();
  }
  function renderTraining(data) {
    const panel = node('section',null,'ag16-panel learning20-panel');
    const pageGeneration = generation;
    const topic = new URLSearchParams(location.search).get('topic') || '';
    $('learningMain').replaceChildren(panel);
    const button = (title,type='button')=>{
      const control = node('button',title,'ag16-btn');
      control.type=type;
      return control;
    };
    let busy = false;
    async function submit(body) {
      if (busy) return;
      busy = true;
      panel.querySelectorAll('button').forEach(control=>{control.disabled=true;});
      try {
        const next = await request('training',{...body,mode:data.mode});
        if (pageGeneration===generation) {
          $('learningStatus').textContent=body.action==='settings'?t('saved'):'';
          renderTraining(next);
        }
      } catch(error) {
        if (pageGeneration===generation)
          $('learningStatus').textContent=t(error.message==='BANK_SHORTAGE'?'shortage':error.message==='409'?'locked':'error');
      } finally {
        busy=false;
        panel.querySelectorAll('button').forEach(control=>{control.disabled=false;});
      }
    }
    if (!data.attempt) {
      if (data.result) {
        panel.append(node('h2',data.result.correct+' / '+data.result.total),
          node('p',t('time')+' · '+duration(data.result.seconds)),
          anchor(t('next'),'/learning20.html#map',true));
        const review = node('section');
        panel.append(review);
        window.AGARTUU_ANSWER_REVIEW.mount(review,data.result.review,{language:locale});
      } else panel.append(node('p',t(data.mode==='daily'?'dailyIntro':'practiceIntro')));
      if (!data.calendar || data.result?.day!==data.calendar.today) {
        let minutes = 10;
        const group = node('div',null,'learning20-filters');
        if (data.calendar) group.append(labeledSelect(t('minutes'),[5,10,15,30].map(value=>[value,value]),
          minutes,value=>{minutes=Number(value);}));
        const start = button(t(data.result?'again':'start'));
        start.onclick=()=>submit({action:'start',language:locale,topic,minutes});
        group.append(start);
        panel.append(group);
      }
      if (data.calendar) {
        const {week,month,restDays} = data.calendar;
        const stats = node('section',null,'ag16-panel learning20-panel');
        stats.append(node('h2',t('calendar')));
        const weekList = node('ol',null,'learning20-week');
        weekList.append(...week.map((item,index)=>{
          const dateLabel = date(item.date);
          const status = item.done?t('done'):item.rest?t('rest'):'';
          const day = node('li',null,'learning20-week-day');
          day.dataset.current=String(item.current);
          day.setAttribute('aria-label',[t('weekday')[index],dateLabel,status].join(' '));
          day.append(node('b',t('weekday')[index].slice(0,2)),node('span',Number(item.date.slice(-2))),
            node('small',item.done?'✓':item.rest?'·':''));
          return day;
        }));
        stats.append(weekList,node('h2',t('month')),node('p',t('days')+' · '+month.days),
          node('p',t('correct')+' · '+month.correct+' / '+month.questions),
          node('p',t('time')+' · '+duration(month.seconds)));
        const settings = node('details');
        settings.append(node('summary',t('rest')));
        const form = node('form',null,'learning20-rest');
        for (const [index,weekday] of t('weekday').entries()) {
          const label = node('label');
          const input = node('input');
          Object.assign(input,{type:'checkbox',name:'day',value:index+1,checked:restDays.includes(index+1)});
          label.append(input,node('span',weekday));
          form.append(label);
        }
        const save = button(t('save'),'submit');
        form.append(save);
        form.onsubmit=event=>{
          event.preventDefault();
          submit({action:'settings',restDays:new FormData(form).getAll('day').map(Number)});
        };
        settings.append(form);
        stats.append(settings);
        $('learningMain').append(stats);
      }
      return;
    }
    const {attempt} = data;
    const row = attempt.question;
    const form = node('form',null,'learning20-question');
    const question = node('h2');
    const math = (target,content)=>window.AGARTUU_MATH.text(target,content);
    const format=window.AGARTUU_QUESTION_FORMAT;
    math(question,format.prompt(row,attempt.language));
    question.hidden=!question.textContent.trim();
    panel.append(node('p',attempt.number+' / '+attempt.total+' · '+t(row.level)),question,form);
    if (row.passage) form.append(node('p',row.passage,'learning20-passage'));
    if (row.columns) {
      const columns = node('div',null,'ag-compare');
      for (const [index,value] of row.columns.entries()) {
        const column = node('div');
        const expression = node('span');
        math(expression,format.notation(value));
        column.append(node('b',['А','Б'][index]),expression);
        columns.append(column);
      }
      form.append(columns);
    }
    if (row.figure?.startsWith('<svg')) {
      const image = node('img',null,'learning20-figure');
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(row.figure);
      image.alt=locale==='ru'?'Чертёж':'Чийме';
      form.append(image);
    }
    const group = node('fieldset');
    group.append(node('legend',t('nextQuestion')));
    row.options.forEach((option,index)=>{
      const label = node('label');
      const input = node('input');
      Object.assign(input,{type:'radio',name:'choice',value:index,required:true});
      const content = node('span');
      format.renderText(content,option);
      label.append(input,content);
      group.append(label);
    });
    const action = choice=>submit({action:'answer',id:attempt.id,key:row.key,choice});
    form.onsubmit=event=>{event.preventDefault();action(Number(new FormData(form).get('choice')));};
    const skip=button(t('skip'));
    skip.onclick=()=>action(null);
    const controls = node('div',null,'learning20-path');
    controls.append(button(t('nextQuestion'),'submit'),skip);
    form.append(group,controls);
  }
  async function draw() {
    locale = window.AGARTUU_I18N.language === 'ru' ? 'ru' : 'ky';
    const current = ++generation;
    const page = ['#practice','#daily'].includes(location.hash)?location.hash.slice(1):'map';
    $('learningTitle').textContent=t(page);
    document.title='AGARTUU 31.0 · '+t(page);
    if ($('ag16Crumb')) $('ag16Crumb').textContent=document.title;
    const map = anchor(t('map'),'#map',true);
    const practice = anchor(t('practice'),'#practice',true);
    const daily = anchor(t('daily'),'#daily',true);
    ({map,practice,daily})[page].setAttribute('aria-current','page');
    $('learningNav').replaceChildren(map,practice,daily,anchor(t('diagnostic'),'/smart-study.html#diagnostic',true),
      anchor('AGARTUU AI','/ai20.html',true));
    $('learningMain').replaceChildren();
    $('learningStatus').textContent=t('loading');
    try {
      user = await window.AGARTUU16.account;
      if (current!==generation) return;
      if (!user?.profileId) {
        $('learningMain').append(anchor(t('signin'),'/login14.html?next=%2Flearning20.html',true));
      } else {
        const data = await request(page==='map'?'map?language='+locale:'training?mode='+page);
        if (current!==generation) return;
        if (page==='map') renderMap(data);
        else renderTraining(data);
      }
      $('learningStatus').textContent='';
    } catch(error) {
      if (current===generation) $('learningStatus').textContent=t(error.message==='409'?'locked':'error');
    }
  }
  window.addEventListener('ag:language',draw);
  window.addEventListener('hashchange',draw);
  draw();
})();
