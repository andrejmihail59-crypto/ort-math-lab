(() => {
  'use strict';

  const labels = {
    A: ['Колонкалар','Сравнения'], B: ['Математика','Математика'], C: ['Аналогия','Аналогии'],
    D: ['Окуп түшүнүү','Чтение'], E: ['Грамматика','Грамматика']
  };
  const monthsKy = ['янв.','фев.','мар.','апр.','май','июнь','июль','авг.','сент.','окт.','нояб.','дек.'];
  const achievements = {
    'first-test': ['Биринчи тест','Первый тест'],
    'three-days': ['Үч активдүү күн','Три активных дня'],
    'score-200': ['200 баллдык чекти өттүңүз','Рубеж 200 баллов'],
    'first-daily': ['Биринчи күндүк тапшырма','Первое задание дня']
  };
  const quickIcons = {
    exam: '<rect x="7" y="6" width="18" height="22" rx="4" fill="#1857a8"/><rect x="6" y="4" width="18" height="22" rx="4" fill="#3984dd"/><rect x="9" y="8" width="12" height="15" rx="2" fill="#f1f8ff"/><rect x="11" y="3" width="8" height="6" rx="2" fill="#9accff"/><path d="m11 16 2.5 2.5L19 13" fill="none" stroke="#2265ba" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    book: '<path d="M4 7q6-4 12 1 6-5 12-1v19q-6-3-12 1-6-4-12-1Z" fill="#4b3792"/><path d="M4 5q6-3 12 2v18q-6-4-12-2Z" fill="#ae95ed"/><path d="M28 5q-6-3-12 2v18q6-4 12-2Z" fill="#f3edff"/><path d="M16 7v17M7 10q3-1 6 1m-6 3q3-1 6 1m6-4q3-2 6-1m-6 5q3-2 6-1" stroke="#6650aa" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
    board: '<path d="M12 28h8m-4-5v5" stroke="#156854" stroke-width="2.4" stroke-linecap="round"/><rect x="3" y="6" width="26" height="19" rx="4" fill="#156854"/><rect x="3" y="4" width="25" height="19" rx="4" fill="#32a88a"/><rect x="6" y="7" width="19" height="13" rx="2" fill="#dff9ef"/><path d="M13 10.5v6l6-3Z" fill="#126c55"/>',
    flag: '<circle cx="16" cy="17" r="12" fill="#ac6416"/><circle cx="16" cy="15" r="12" fill="#eb9b38"/><circle cx="16" cy="15" r="9" fill="#ffda92"/><circle cx="16" cy="15" r="6" fill="#d77a23"/><circle cx="16" cy="15" r="3" fill="#fff2c5"/><path d="m16 15 10-10" stroke="#703e1c" stroke-width="2" stroke-linecap="round"/><path d="m25 5 .5-3 3 1 .5 3-4 1Z" fill="#9c4d25"/>'
  };

  function render(root, me, model, ui, draft) {
    const { t, icon, escape:esc, numeral:num, greeting, button } = ui;
    const sectionName = code => labels[code] ? t(...labels[code]) : '';
    const dateLabel = day => {
      if (window.AGARTUU_I18N) return window.AGARTUU_I18N.date(day && day + 'T00:00:00Z', { year:false });
      if (!day) return '—';
      const time = new Date(day + 'T00:00:00Z');
      if (!Number.isFinite(time.getTime())) return '—';
      return t(time.getUTCDate() + ' ' + monthsKy[time.getUTCMonth()],
        new Intl.DateTimeFormat('ru-RU', { day:'numeric', month:'short', timeZone:'UTC' }).format(time));
    };
    const number = value => Number.isSafeInteger(value) ? '<strong data-ag-count="'+value+'" aria-label="'+num(value)+'">'+num(value)+'</strong>' : '<strong>—</strong>';
    const card = (id, symbol, title, action, content) => `<section class="ag18-card ag18-${id}" id="${id==='ranking'?'ranking':'ag18-'+id}" data-ag-reveal>
      <header><span class="ag18-icon" aria-hidden="true">${icon(symbol)}</span><h2>${title}</h2>${action||''}</header>${content}</section>`;
    const link = (text, url) => `<a class="ag18-inline" href="${url}">${text} ${icon('chevron')}</a>`;
    const empty = text => `<p class="ag18-muted">${text}</p>`;
    const actionButton = (text, attr, glyph) => `<button class="ed-btn" type="button" ${attr}>${text} ${icon(glyph)}</button>`;
    if (!model) {
      root.innerHTML = `<section class="ag-hero ag18-hero"><div><h1>${greeting(me)}</h1>
        ${empty(t('Жеке статистиканы жүктөө мүмкүн болгон жок.', 'Не удалось загрузить личную статистику.'))}
        <div class="ag-home-actions">${draft ? button(t('Тестти улантуу','Продолжить тест'),'ort-platform.html#resume') :
          button(t('Даярданууну баштоо','Начать подготовку'),'ort-platform.html#setup')}</div></div></section>`;
      root.setAttribute('aria-busy','false');
      return;
    }
    const detailed = typeof location !== 'undefined' && ['#results','#ranking'].includes(location.hash);
    const latest = model.last;
    const recentPath = latest?.source === 'assessment'
      ? 'assessment17.html?history=1&result=' + encodeURIComponent(latest.id) : 'ort-platform.html#home';
    const resumePath = model.assessmentActive ? 'assessment17.html' : draft ? 'ort-platform.html#resume' : null;
    const offerDiagnostic = model.diagnostic && model.diagnosticOffered !== false;
    const startLink = offerDiagnostic ? 'smart-study.html#diagnostic' : 'ort-platform.html#setup';
    const startLabel = offerDiagnostic ? t('Диагностиканы баштоо','Начать диагностику')
      : t('Даярданууну баштоо','Начать подготовку');

    function metric(symbol, title, value, foot, href) {
      const entry = `<span class="ag18-icon" aria-hidden="true">${icon(symbol)}</span><span class="ag18-metric-pill">${foot}</span>
        <p>${title}</p>${number(value)}`;
      return href ? `<a class="ag18-metric" data-ag-reveal href="${href}">${entry}</a>` :
        `<article class="ag18-metric" data-ag-reveal>${entry}</article>`;
    }
    function chart(rows) {
      if (!rows.length) return `<div class="ag18-chart-empty"><span aria-hidden="true">${icon('chart')}</span>
        ${empty(t('Баллдар биринчи тесттен кийин көрүнөт.','Баллы появятся после первого теста.'))}</div>`;
      const x = i => rows.length === 1 ? 270 : 39 + 485*i/(rows.length-1);
      const y = score => 151 - score/245*119;
      const line = rows.map((row,i) => x(i)+','+y(row.score)).join(' ');
      const graph = `<svg class="ag18-chart" viewBox="0 0 550 176" role="img"
          aria-label="${t('Акыркы машыгуу жана сынак баллдары','Последние баллы практики и экзаменов')}">
        <defs><linearGradient id="ag18ChartTint" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0%" stop-color="currentColor" stop-opacity=".19"/><stop offset="100%" stop-color="currentColor" stop-opacity=".015"/>
        </linearGradient></defs>
        ${[0,60,120,180,245].map(value => `<line x1="38" x2="525" y1="${y(value)}" y2="${y(value)}"/>
          <text x="28" y="${y(value)+4}" text-anchor="end">${value}</text>`).join('')}
        ${rows.length>1 ? `<polygon class="ag18-chart-area" points="${x(0)},151 ${line} ${x(rows.length-1)},151" fill="url(#ag18ChartTint)"/>` : ''}
        <polyline class="ag18-chart-line" pathLength="1" points="${line}" fill="none" stroke-width="3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
        ${rows.map((row,i)=>`<circle cx="${x(i)}" cy="${y(row.score)}" r="4"><title>${esc(dateLabel(row.day))} · ${row.score}/245</title></circle>`).join('')}
        ${rows.map((row,i)=>i===0||i===rows.length-1?`<text x="${x(i)}" y="173" text-anchor="${rows.length===1?'middle':i===0?'start':'end'}">${esc(dateLabel(row.day))}</text>`:'').join('')}
      </svg>`;
      return graph+`<p class="ag18-chart-last">${t('Акыркы көрсөтүлгөн балл','Последний балл на графике')} <b>${rows.at(-1).score} / 245</b></p>`;
    }
    function goal() {
      if (!model.target) return empty(t('Жеке максатты аккаунттан белгилеңиз.','Установите личную цель в настройках аккаунта.')) +
        link(t('Максат коюу','Поставить цель'),'account.html#settings');
      const progress = model.best === null ? 0 : Math.min(100, Math.round(100*model.best/model.target));
      const detail = model.best === null ? t('Алгач тест тапшырыңыз.','Сначала пройдите тест.') :
        model.best >= model.target ? t('Максатка жеттиңиз.','Цель достигнута.') :
          t('Максатка чейин','До цели') + ' ' + (model.target-model.best) + ' ' + t('балл','баллов');
      return `<div class="ag18-goal-display"><svg viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r="31" class="ag18-goal-track"/><circle cx="38" cy="38" r="31" pathLength="100"
          class="ag18-goal-ring" style="--goal-progress:${progress}" transform="rotate(-90 38 38)"/></svg><div>
        <strong>${model.best??'—'} <small>/ ${model.target}</small></strong><p>${detail}</p></div></div>`;
    }
    const weekMax = Math.max(1,...model.weekly.map(row=>row.count));
    const weekCount = model.weekly.reduce((sum,row)=>sum+row.count,0);
    const weekly = `<div class="ag18-week" aria-label="${t('Акыркы жети күндөгү аракеттер','Активность за последние семь дней')}">
      ${model.weekly.map(row => `<div title="${row.day} · ${row.count}">
        <span class="ag18-week-track" aria-hidden="true"><i style="--week-scale:${row.count/weekMax}"></i></span>
        <small>${row.day.slice(-2)}</small><span class="ag18-sr">${row.day}, ${row.count}</span></div>`).join('')}</div>
      <p class="ag18-chart-last">${t('Аяктаган аракеттер','Завершённые попытки')} <b>${weekCount}</b></p>`;
    const bySection = model.sections.some(row=>row.total) ? `<ul class="ag18-section-bars">
      ${model.sections.map(row => {
        const percent = row.total ? Math.round(100*row.correct/row.total) : 0;
        return `<li><span>${sectionName(row.section)}</span><b>${row.total ? percent+'%' : '—'}</b>
          <progress aria-label="${sectionName(row.section)}" value="${percent}" max="100"></progress></li>`;
      }).join('')}</ul>` : empty(t('Бөлүм боюнча маалымат тесттен кийин көрүнөт.','Данные по разделам появятся после теста.'));
    const topicLink = row => 'topics.html#' + encodeURIComponent(row.id) + (row.id.startsWith('section-') ? '' : '/practice');
    const mainWeakness = model.mistakes[0] || model.weaknesses[0] ||
      model.sections.filter(row=>row.total>=3).sort((a,b)=>a.correct/a.total-b.correct/b.total)[0];
    const plan = `<ol class="ag18-plan-list"><li>${link(t('Күндүн тапшырмасы','Задание дня'),'#ag18Daily')}${model.daily ? '<small>'+t('Аяктады','Выполнено')+'</small>' : ''}</li>
      <li>${link(t('Билим картасы','Карта знаний'),'learning20.html#map')}</li>
      <li>${mainWeakness ? link(t('Кайталоо','Повторить') + ' · ' + esc(mainWeakness.name || sectionName(mainWeakness.section)),
        mainWeakness.id ? topicLink(mainWeakness) : 'topics.html#section-'+mainWeakness.section) :
        link(model.diagnostic?t('Диагностикалык тест','Диагностический тест'):t('Кыска пробный тест','Короткий пробный тест'),startLink)}</li>
      <li>${link(t('Жыйынтыктарды караңыз','Просмотрите результаты'),'ort-platform.html#home')}</li></ol>`;
    const details = `<div class="ag18-focus-list">${model.mistakes.length ? `<ul>${model.mistakes.map(row=>`<li>
      ${link(esc(row.name || sectionName(row.section)),topicLink(row))}<small>${row.count} ${t('ката','ошибок')}</small></li>`).join('')}</ul>` :
      empty(t('Кайталоого сакталган каталар жок.','Нет сохранённых ошибок для повторения.'))}
      ${model.strengths.length ? `<p class="ag18-muted">${t('Күчтүү темалар','Сильные темы')}</p>
        <ul>${model.strengths.map(row=>`<li>${esc(row.name)} <b>${row.correct}/${row.total}</b></li>`).join('')}</ul>` : ''}
      ${model.weaknesses.length ? `<p class="ag18-muted">${t('Көбүрөөк кайталоо керек','Темы для повторения')}</p>
        <ul>${model.weaknesses.map(row=>`<li>${link(esc(row.name),'topics.html#section-'+row.section)} <b>${row.correct}/${row.total}</b></li>`).join('')}</ul>` : ''}</div>`;
    const rankings = model.groups.length ? model.groups.map(group=>`<div class="ag18-group"><h3>${esc(group.name)}</h3>
      ${group.leaders.length ? `<ol class="ag18-leaders">${group.leaders.map(row=>`<li${row.mine?' class="ag18-mine"':''}>
        <span>${row.place}. ${esc(row.alias)}${row.mine?' · '+t('Сиз','Вы'):''}</span><b>${row.xp} XP</b></li>`).join('')}</ol>` :
        empty(t('Бул аптада азырынча XP жок.','За текущую неделю XP пока нет.'))}
      ${group.own?.place>5 ? `<p>${t('Өз ордуңуз','Ваше место')} · ${group.own.place}</p>` : ''}</div>`).join('') :
      empty(model.rankingEnabled ? t('Рейтинг үчүн активдүү группага кошулуңуз.','Вступите в активную группу для рейтинга.') :
        t('Рейтингге кошулуу ыктыярдуу. Ага псевдоним менен гана катышасыз.','Участие добровольное. В рейтинге отображается псевдоним.'));
    const rankingSettings = `<details class="ag18-ranking-settings"><summary>${t('Рейтингге катышуу','Участие в рейтинге')}</summary>
      <form><label>${t('Псевдоним','Псевдоним')} <input name="alias" maxlength="40" value="${esc(model.rankingAlias)}" autocomplete="off"></label>
        <label><input type="checkbox" name="enabled"${model.rankingEnabled ? ' checked' : ''}>
          ${t('Группама псевдонимим менен XP упайымды көрсөтүүгө макулмун.','Показывать мой псевдоним и XP участникам группы.')}</label>
        <button type="submit" class="ed-btn">${t('Сактоо','Сохранить')}</button><p class="ag18-muted" role="status"></p></form></details>`;
    const trophies = model.achievements.length ? `<ul class="ag18-trophies">
      ${model.achievements.slice(0,4).map(item=>achievements[item.id] ? `<li data-ag-achievement="${esc(item.id)}"><span aria-hidden="true">${icon('cup')}</span>
        <span><b>${t(...achievements[item.id])}</b><small>${dateLabel(item.day)}</small></span></li>`:'').join('')}</ul>` :
      empty(t('Жетишкендиктер окуу аракеттеринен кийин ачылат.','Достижения открываются после учебных действий.'));
    function daily() {
      if (!model.dailyAvailable) return empty(t('Күндүн тапшырмасы азыр жеткиликсиз.','Задание дня сейчас недоступно.'));
      if (model.assessmentActive) return empty(t('Тапшырма сынактан кийин ачылат.','Задание откроется после экзамена.'));
      return `<p>${model.daily ? t('Бүгүнкү жыйынтык','Сегодняшний результат')+' · '+model.daily.correct+'/'+model.daily.total :
        t('Беш бөлүмдөн бирден суроо.','По одному заданию из пяти разделов.')}</p>
        ${actionButton(model.daily?t('Жоопторду көрүү','Посмотреть ответы'):t('Тапшырманы ачуу','Открыть задание'),'data-ag-daily','arrow')}`;
    }
    const quick = [
      ['exam',t('Сынамык ОРТ','Пробный ОРТ'),'ort-platform.html#setup'],
      ['book',t('Предметтер','Предметы'),'subject15.html'],
      ['board',t('Видеосабактар','Видеоуроки'),'study-guide.html#videos'],
      ['flag',t('Менин максатым','Моя цель')+(model.target==null?'':' · '+num(model.target)),'account.html#settings']
    ];
    const targetGap = model.target!=null && model.recent.length ? Math.max(0,model.target-model.recent.at(-1).score) : null;
    const title = t('Менин жыйынтыктарым','Мои результаты');
    const more = link(title,'index.html#results');
    const scorePercent = latest && Number.isFinite(latest.score) && Number.isFinite(latest.maximum) &&
      latest.maximum > 0 && latest.score >= 0 && latest.score <= latest.maximum ? 100 * latest.score / latest.maximum : null;
    const scoreRing = scorePercent === null ? '' : `<div class="winter21-score-ring" role="img"
      aria-label="${t('Акыркы тест','Последний тест')} · ${num(latest.score)} / ${num(latest.maximum)}">
      <svg viewBox="0 0 84 84" aria-hidden="true"><circle class="winter21-score-track" cx="42" cy="42" r="36"/>
        <circle class="winter21-score-arc" cx="42" cy="42" r="36" pathLength="100" transform="rotate(-90 42 42)"
          stroke-dasharray="${scorePercent} 100"${scorePercent === 0 ? ' hidden' : ''}/></svg>
      <strong aria-hidden="true">${num(Math.round(scorePercent))}%</strong></div>`;
    const openTools=root.querySelector('.extra31')?.open;
    const compact = `<section class="ag-hero ag18-hero winter21-hero" data-ag-reveal><div class="ag18-hero-copy">
        <span class="winter21-edition" lang="en">Winter Edition</span>
        <h1>${greeting(me)}</h1>
        <p class="winter21-motto winter21-quote">${t('Жаңы жылга жаңы билим, жаңы максаттар менен!','В новый год — с новыми знаниями и новыми целями!')}</p>
        <div class="ag-home-actions">${button(resumePath?t('Тестти улантуу','Продолжить тест'):
          t('Даярданууну баштоо','Начать подготовку'),resumePath || 'ort-platform.html#setup')}
          ${offerDiagnostic && !resumePath ? link(startLabel,startLink) : ''}</div>
      </div></section>
      <nav class="winter21-quick" aria-label="${t('Ыкчам өтүү','Быстрый доступ')}">
        ${quick.map(([symbol,text,href])=>`<a href="${href}"><span class="winter21-icon-${symbol}" aria-hidden="true"><svg viewBox="0 0 32 32">${quickIcons[symbol]}</svg></span><b>${text}</b></a>`).join('')}
      </nav>
      <div class="winter21-summary">
        ${card('progress21','chart',t('Менин прогрессим','Мой прогресс'),more,
          (scorePercent !== null ? `<div class="winter21-score">${scoreRing}<div><p><strong>${num(latest.score)} / ${num(latest.maximum)}</strong> <span>${t('акыркы тест','последний тест')}</span></p>
            ${link(t('Жыйынтыкты көрүү','Открыть результат'),recentPath)}
            ${targetGap===null?'':`<p>${targetGap===0?t('Максатка жеттиңиз','Цель достигнута'):
              t('Максатка чейин','До цели')+' · '+num(targetGap)+' '+t('балл','баллов')}</p>`}</div></div>`
            : empty(t('Биринчи тесттен кийин прогресс көрүнөт.','Прогресс появится после первого теста.'))) +
          `<details class="ag24-progress"><summary>${t('Жетишкендиктер','Достижения')} · ${num(model.achievements.length)}</summary>
           ${trophies}${link(t('Менин жолум','Мой путь'),'journey23.html')}</details>`)}
        <section class="ag18-card ag18-daily" id="ag18Daily" data-ag-reveal><header><span class="ag18-icon" aria-hidden="true">${icon('exam')}</span>
          <h2>${t('Бүгүнкү машыгуу','Тренировка на сегодня')}</h2></header>
          ${model.assessmentActive?'':link(t('Убакытты тандаңыз','Выбрать время'),'learning20.html#daily')}${daily()}</section>
        ${card('continue21','book',t('Окууну улантуу','Продолжить обучение'),'',
          model.resume ? `<p>${esc(model.resume.kind==='topic'&&document.documentElement.lang==='ru' ? window.AGARTUU_TOPIC_TITLES_RU?.[model.resume.id] || model.resume.title : model.resume.title)}</p>${link(t('Улантуу','Продолжить'),esc(model.resume.href))}`
             : empty(t('Бул жерде акыркы ачкан тема же видеосабак көрүнөт.','Здесь появится последняя открытая тема или видеоурок.')))}
      </div>
      <nav class="winter21-study-links" aria-label="${t('Окуу куралдары','Учебные инструменты')}">
        ${link(t('Билим картасы','Карта знаний'),'learning20.html#map')}
        ${link(t('Адаптивдүү машыгуу','Адаптивная практика'),'learning20.html#practice')}
        ${model.diagnostic ? link(t('Диагностика','Диагностика'),'smart-study.html#diagnostic') : ''}
      </nav>`;
    const intro = detailed ? `<header class="winter21-result-heading"><h1>${title}</h1>
      ${link(t('Башкы бетке кайтуу','На главную'),'index.html')}</header>` : window.AG31?.learner({me,model,resumePath,chart,t,icon,esc,
        tools:compact.slice(compact.indexOf('<nav class="winter21-quick"'))+
          `<section class="season31 ag-hero winter21-hero">
            <span class="winter21-edition" lang="en">Winter Edition</span>
            <p class="winter21-quote">${t('Жаңы жылга жаңы билим, жаңы максаттар менен!','В новый год — с новыми знаниями и новыми целями!')}</p>
          </section>`}) ?? compact;
    root.innerHTML = `<div class="ag18-layout">${intro}${detailed?`
      <div class="ag18-metrics">
        ${metric('chart',t('Орточо балл','Средний балл'),model.average,'/ 245')}
        ${metric('cup',t('Жеке рекорд','Личный рекорд'),model.best,'/ 245')}
        ${metric('exam',t('Акыркы тест','Последний тест'),latest?.score,latest?' / '+num(latest.maximum):'—',latest ? recentPath : '')}
        ${metric('book',t('Тапшырылган тесттер','Завершённые тесты'),model.count,t('жалпы','всего'),'ort-platform.html#home')}
      </div>
      <div class="ag18-bento">
        ${card('trend','chart',t('Баллдардын динамикасы','Динамика баллов'),link(t('Тарых','История'),'ort-platform.html#home'),chart(model.recent))}
        <div class="ag18-side">
          ${card('goal','flag',t('Менин максатым','Моя цель'),link(t('Жөндөө','Настроить'),'account.html#settings'),goal())}
          ${card('activity','calendar',t('Апталык даярдануу','Подготовка за неделю'),'',
            weekly+`<p class="ag18-muted">${t('Активдүү күндөрдүн катары','Серия активных дней')} · ${num(model.streak)}</p>`)}
        </div>
        ${card('plan','book',t('Бүгүнкү план','План на сегодня'),'',plan)}
        ${card('skills','board',t('ОРТ бөлүмдөрү','Разделы ОРТ'),'',bySection)}
        ${card('focus','edit',t('Кайталоо керек','Что повторить'),link(t('Каталар','Ошибки'),'ort-platform.html#mistakes'),details)}
        ${card('ranking','users',t('Группанын апталык рейтинги','Рейтинг группы за неделю'),link(t('Группалар','Группы'),'classroom13.html'),rankings+rankingSettings)}
        ${card('achievements','cup',t('Жетишкендиктер','Достижения'),'',trophies)}
        ${card('level','chart',t('Тажрыйба','Опыт'),'',
          `<p class="ag18-level-count">${t('Деңгээл','Уровень')} ${model.level} <b>${model.xp} XP</b></p>
          <progress aria-label="${t('Кийинки деңгээл','Следующий уровень')}" value="${model.xp%100}" max="100"></progress>
          <p class="ag18-muted">${t('XP күндүк тапшырма жана сервердик сынактан берилет.','XP начисляется за задания дня и серверные экзамены.')}</p>`)}
      </div>
      ` : ''}
      <details class="ag-home-offline" id="offline"><summary>${t('Оффлайн машыгуу','Офлайн-практика')}</summary>
        <p>${t('Интернетсиз окуу үчүн керектүү теманы алдын ала онлайн ачыңыз.','Откройте нужные темы заранее для работы без интернета.')}</p></details>
    </div>`;
    const extra=root.querySelector('.extra31');
    if(extra&&openTools)extra.open=true;
    root.setAttribute('aria-busy','false');
    const shortcuts = root.querySelector?.(detailed ? '.ag18-plan-list' : '.winter21-study-links');
    if (shortcuts && !model.assessmentActive) window.AGARTUU_AI_ENTRY?.available().then(allowed => {
      if (!allowed || !shortcuts.isConnected) return;
      const shortcut = link('AGARTUU AI','ai20.html');
      shortcuts.insertAdjacentHTML('beforeend', detailed ? `<li>${shortcut}</li>` : shortcut);
    });
    root.querySelectorAll?.('[data-ag-reveal]').forEach((item,i) => item.style.setProperty('--ag-order',Math.min(i,7)));
    window.AGARTUU_MOTION?.achievements(root, me.profileId);
    window.AGARTUU_MOTION?.counters(root);
    const rankingForm = root.querySelector?.('.ag18-ranking-settings form');
    if (rankingForm) rankingForm.onsubmit = async event => {
      event.preventDefault();
      const submit = rankingForm.querySelector('button');
      const status = rankingForm.querySelector('[role=status]');
      submit.disabled = true;
      try {
        const { alias, enabled } = rankingForm.elements;
        const response = await fetch('/api/account/dashboard18/ranking', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({ profileId:me.profileId, alias:alias.value, enabled:enabled.checked })
        });
        if (!response.ok) throw Error('Ranking preferences unavailable');
        window.dispatchEvent(new Event('ag18:refresh'));
      } catch {
        status.textContent = t('Сактоо мүмкүн болгон жок. Псевдонимди же байланышты текшериңиз.',
          'Настройки не сохранены. Проверьте псевдоним и подключение.');
        submit.disabled = false;
      }
    };
    if (model.dailyAvailable && !model.assessmentActive && root.querySelector?.('[data-ag-daily]')) {
      root.querySelector('[data-ag-daily]').onclick = () => openDaily(root, me, model, ui);
    }
  }

  async function openDaily(root, me, model, ui) {
    const { t, escape:esc, icon } = ui;
    const trigger = root.querySelector('[data-ag-daily]');
    const dialog = document.createElement('dialog');
    dialog.className = 'ag18-dialog';
    dialog.setAttribute('aria-labelledby','ag18DailyHeading');
    dialog.innerHTML = `<header><h2 id="ag18DailyHeading">${t('Күндүн тапшырмасы','Задание дня')}</h2>
      <button type="button" class="ag-square" data-close aria-label="${t('Жабуу','Закрыть')}">${icon('close')}</button></header>
      <div class="ag18-dialog-content"></div><p role="status" class="ag18-dialog-status"></p>`;
    document.body.append(dialog);
    const content = dialog.querySelector('.ag18-dialog-content');
    const status = dialog.querySelector('[role=status]');
    let completed = false;
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (completed) window.dispatchEvent(new Event('ag18:refresh'));
      else trigger?.focus();
    });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.showModal();
    async function request(action, choices) {
      const response = await fetch('/api/account/daily18', {
        method:'POST', cache:'no-store', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ action, profileId:me.profileId, day:model.today, language:t('ky','ru'), choices })
      });
      if (!response.ok) throw Error('Daily challenge unavailable');
      return response.json();
    }
    function renderMath() {
      const elements = [...content.querySelectorAll('legend, label span, blockquote, .ag18-columns span, summary, details p')]
        .filter(item => item.textContent.includes('\\('));
      if (!elements.length) return;
      (async () => {
        for (const src of ['/assets/katex.js', '/math-render.js']) {
          if (window.AGARTUU_MATH) break;
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
          });
        }
        for (const element of elements) {
          if (element.isConnected) window.AGARTUU_MATH?.text(element, element.textContent);
        }
      })().catch(() => {});
    }
    function display(task) {
      status.textContent = '';
      if (task.result) {
        content.innerHTML = `<section class="ag18-daily-result"><strong>${task.result.correct} / ${task.result.total}</strong>
          <p>${t('Тапшырма аяктады','Задание завершено')} · +${task.result.xp} XP</p></section>
          ${task.questions.map((row,i) => `<details><summary>${i+1}. ${esc(row.prompt)}</summary>
            <p>${t('Сиздин жообуңуз','Ваш ответ')} · ${esc(row.options[row.choice])}</p>
            <p>${t('Туура жооп','Верный ответ')} · ${esc(row.options[row.answer])}</p><p>${esc(row.explanation)}</p></details>`).join('')}`;
        renderMath();
        return;
      }
      content.innerHTML = `<form><p class="ag18-muted">${task.language==='ky'&&t(false,true) ? 'Вопросы этого задания на кыргызском.' : ''}</p>
        ${task.questions.map((row,i) => `<fieldset><legend>${i+1}. ${esc(row.prompt)}</legend>
          ${row.passage ? `<blockquote>${esc(row.passage)}</blockquote>` : ''}
          ${row.columns ? `<div class="ag18-columns">${row.columns.map((col,j)=>`<p><b>${'АБ'[j]}</b> <span>${esc(col)}</span></p>`).join('')}</div>` : ''}
          ${row.options.map((answer,j)=>`<label><input type="radio" name="q${i}" value="${j}" required> <span>${esc(answer)}</span></label>`).join('')}</fieldset>`).join('')}
        <button type="submit" class="ed-btn ed-primary">${t('Жоопторду тапшыруу','Отправить ответы')}</button></form>`;
      renderMath();
      const form = content.querySelector('form');
      form.onsubmit = async event => {
        event.preventDefault();
        const button = form.querySelector('[type=submit]');
        button.disabled = true;
        try {
          const data = new FormData(form);
          const result = await request('complete',task.questions.map((_,i)=>Number(data.get('q'+i))));
          completed = true;
          if (!dialog.isConnected) { window.dispatchEvent(new Event('ag18:refresh')); return; }
          display(result);
          if (result.result.correct>=4) window.AGARTUU_MOTION?.celebrate(content,'daily:'+me.profileId+':'+model.today);
        } catch {
          status.textContent = t('Жооптор сакталган жок. Байланышты текшериңиз.','Ответы не сохранены. Проверьте соединение.');
          button.disabled = false;
        }
      };
    }
    status.textContent = t('Тапшырма жүктөлүүдө…','Загрузка задания…');
    try { const task = await request('start'); if (dialog.isConnected) display(task); }
    catch { status.textContent = t('Тапшырма жеткиликсиз. Баракты жаңыртыңыз.','Задание недоступно. Обновите страницу.'); }
  }

  window.AGARTUU_DASHBOARD = { render };
})();
