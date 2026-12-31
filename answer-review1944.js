(function (global) {
  'use strict';

  const core = global.AGARTUU_EXPLANATION;
  const format = global.AGARTUU_QUESTION_FORMAT;
  const document = global.document;
  const words = {
    ky:{review:'Жоопторду талдоо',all:'Баары',correct:'Туура',incorrect:'Туура эмес',unanswered:'Жоопсуз',
      chosen:'Сиздин жообуңуз',answer:'Туура жооп',solution:'Чыгарылыш',reason:'Түшүндүрмө',rule:'Эреже же формула',
      given:'Берилгендер',steps:'Кадамдар',check:'Текшерүү',shortcut:'Тез ыкма',pitfall:'Мүмкүн болгон ката',
      filled:'Толук сүйлөм',example:'Кошумча мисал',options:'Варианттарды талдоо',excerpt:'Текст жана далилдер',
      line:'Сап',topic:'Теманы үйрөнүү',similar:'Окшош тапшырманы чыгаруу',empty:'Бул топто суроо жок.',
      legacy:'Кадамдык чыгарылыш каралууда.',missing:'Түшүндүрмө азырынча жок.',summary:'Суроо',column:'Колонка',
      retry:'Каталарды кайра чыгаруу',next:'Кийинки суроо',exit:'Талдоого кайтуу',done:'Кайталоонун жыйынтыгы',
      values:['А чоң','Б чоң','Экөө барабар','Маалымат жетишсиз']},
    ru:{review:'Разбор ответов',all:'Все',correct:'Верно',incorrect:'Ошибка',unanswered:'Без ответа',
      chosen:'Ваш ответ',answer:'Верный ответ',solution:'Решение',reason:'Объяснение',rule:'Правило или формула',
      given:'Дано',steps:'Шаги',check:'Проверка',shortcut:'Быстрый способ',pitfall:'Возможная причина ошибки',
      filled:'Полное предложение',example:'Дополнительный пример',options:'Разбор вариантов',excerpt:'Текст и доказательства',
      line:'Строка',topic:'Изучить тему',similar:'Решить похожее задание',empty:'В этой группе нет вопросов.',
      legacy:'Подробное решение проходит проверку.',missing:'Объяснение пока отсутствует.',summary:'Вопрос',column:'Колонка',
      retry:'Решить ошибки заново',next:'Следующий вопрос',exit:'Вернуться к разбору',done:'Результат повторения',
      values:['А больше','Б больше','Величины равны','Недостаточно данных']}
  };
  const letters = 'АБВГДЕ';
  const uiLanguage = language => language === 'ru' ? 'ru' : 'ky';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function rich(tag,value,className) {
    const node = element(tag,null,className);
    format.renderText(node,value);
    return node;
  }
  function block(root,label,value) {
    if (value) root.append(element('h4',label),rich('p',value));
  }
  function optionsFor(row,labels) { return row.columns ? labels.values : row.options || []; }

  function passageReader(row,solution,labels,review=true) {
    const reader = element('details',null,'ag-review-reader');
    reader.append(element('summary',row.passageTitle || labels.excerpt));
    const marks = solution?.evidence ? core.evidenceRanges(row.passage,solution.evidence).filter(Boolean) : [];
    const locations = element('div',null,'ag-review-evidence');
    const text = element('div',null,'ag-reading-text ag-review-reading');
    text.tabIndex=0;
    const targetLines = new Map();
    const lines = core.lines(row.passage);
    const refs = review ? format.readingReferences(row.question ?? row.prompt, lines.length) : [];
    // For a question asking for the evidence itself, the reference is the
    // chosen key in the review, never part of the prompt or retry screen.
    if(review && row.options?.every(x=>format.readingReferences('('+x+')',lines.length).length)){
      refs.push(...format.readingReferences('('+row.options[row.answer]+')',lines.length));
    }
    for(const line of lines) {
      const rowElement = element('div',null,'ag-reading-line');
      rowElement.dataset.line = line.number;
      rowElement.tabIndex = -1;
      targetLines.set(line.number,rowElement);
      const targets = marks.filter(range=>range.first<=line.number && range.last>=line.number)
        .map(range=>[Math.max(0,range.start-line.start),Math.min(line.text.length,range.end-line.start)])
        .sort((left,right)=>left[0]-right[0]);
      const body = element('span');
      let at = 0;
      for(const [start,end] of targets) {
        if (start>at) body.append(document.createTextNode(line.text.slice(at,start)));
        if (end>at) body.append(element('mark',line.text.slice(Math.max(start,at),end)));
        at = Math.max(at,end);
      }
      if (line.text.length>at) body.append(document.createTextNode(line.text.slice(at)));
      if (line.heading) body.className='ag-review-reading-heading';
      if (line.number===1 || Number(text.lastElementChild?.dataset.paragraph)!==line.paragraph) rowElement.classList.add('ag-review-paragraph-start');
      rowElement.dataset.paragraph=line.paragraph;
      rowElement.append(element('span',line.number % 5 === 0 || refs.some(ref=>line.number===ref.first || line.number===ref.last) || marks.some(range=>range.first===line.number) ? String(line.number) : ''),body);
      text.append(rowElement);
    }
    for(const range of [...refs,...marks]) {
      const button = element('button',range.label || labels.line+' '+range.first+(range.last>range.first ? '–'+range.last : ''),'secondary-btn');
      button.type='button';
      button.addEventListener('click',()=>{
        reader.open=true;
        for(const [n,node] of targetLines)node.classList.toggle('ag-review-range', n>=range.first && n<=range.last);
        const target = targetLines.get(range.first);
        text.scrollTop += target.getBoundingClientRect().top-text.getBoundingClientRect().top;
        target.focus({preventScroll:true});
      });
      locations.append(button);
    }
    if (locations.childElementCount) reader.append(locations);
    reader.append(text);
    return reader;
  }

  function appendFigure(root, row, config, language, solution) {
    const svg = solution?.figure || config.figure?.(row) || row.figure;
    const raster = typeof svg === 'string' && svg.match(/^<img class="ag194-raster" src="(data:image\/png;base64,[A-Za-z0-9+/=]+)"/u)?.[1];
    if (raster || (typeof svg==='string' && svg.startsWith('<svg'))) {
      const drawing=element('img',null,'ag-review-figure');
      drawing.src=raster || 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      drawing.alt=solution?.figureAlt || (language==='ru' ? 'Чертёж к задаче' : 'Тапшырманын чиймеси');
      root.append(drawing);
    }
  }

  function details(root,row,config) {
    const language = uiLanguage(config.language);
    const labels = words[language];
    const solution = core.lookup(row,global.AGARTUU_AUTHORED_EXPLANATIONS);
    const choices = optionsFor(row,labels);
    if (row.passage) {
      const reader=passageReader(row,solution,labels);
      if(solution?.evidence?.length)reader.open=true;
      root.append(reader);
    }
    appendFigure(root, row, config, language, solution);
    if (row.columns) {
      const columns=element('div',null,'ag-compare');
      row.columns.forEach((column,index)=>{
        const cell=element('div');
        cell.append(element('b',labels.column+' '+letters[index]),rich('span',format.notation(column)));
        columns.append(cell);
      });
      root.append(columns);
    }
    const choice = row.choice ?? row.chosen;
    const choicesBlock=element('ol',null,'ag-review-options');
    choices.forEach((value,index)=>{
      const item=rich('li',letters[index]+'. '+value);
      if(index===row.answer) item.append(element('small',labels.answer,'ag-review-correct'));
      if(index===choice) item.append(element('small',labels.chosen,index===row.answer?'ag-review-correct':'ag-review-incorrect'));
      choicesBlock.append(item);
    });
    root.append(choicesBlock,
      rich('p',labels.chosen+' · '+(choices[choice]??labels.unanswered)),
      rich('p',labels.answer+' · '+(choices[row.answer]??'—')));
    appendSolution(root,row,language);
    global.AGARTUU_AI_ENTRY?.offer(root,row,language);
    const rawTopic=row.topicId || row.topic;
    const id=global.AGARTUU_CURRICULUM193?.canonical(rawTopic);
    const topic=global.ORT_TOPICS?.find(entry=>entry.id===id);
    if (topic || rawTopic) {
      const label=language==='ru' ? global.AGARTUU_TOPIC_TITLES_RU?.[id] : null;
      root.append(element('p',label || topic?.title || rawTopic,'ag-review-topic'));
    }
    if (topic && !global.AGARTUU_PRACTICE?.isTopicArchived(language,id)) {
      const links = element('div',null,'ag16-actions');
      const learn = element('a',labels.topic,'secondary-btn');
      learn.href='topics.html#'+encodeURIComponent(topic.id);
      links.append(learn);
      const practice = element('a',labels.similar,'primary-btn');
      const from=String(row.id ?? row.canonicalId ?? row.key ?? '');
      const params = new URLSearchParams({from,language});
      practice.href='topics.html?'+params+'#'+encodeURIComponent(topic.id)+'/similar';
      practice.addEventListener('click',()=>{
        try {
          global.sessionStorage.setItem('agartuu-similar-source',JSON.stringify({from, row:{
            id:row.id ?? row.canonicalId, canonicalId:row.canonicalId, templateFamilyId:row.templateFamilyId,
            sec:row.sec || row.section, question:row.question ?? row.prompt, columns:row.columns,
            passage:row.passage, options:row.options, figure:row.figure
          }}));
        } catch { /* Static public exercises can still be recovered by ID. */ }
      });
      links.append(practice);
      root.append(links);
      if (choice!==row.answer && global.AGARTUU_EXAM21) {
        const video=element('div',null,'ag16-actions');
        root.append(video);
        global.AGARTUU_EXAM21.exactVideo(video,id,language);
      }
    }
  }

  function appendSolution(root,row,language,showEvidence=false) {
    const labels = words[uiLanguage(language)];
    const solution = core.lookup(row,global.AGARTUU_AUTHORED_EXPLANATIONS);
    if (!solution) {
      const entry=global.AGARTUU_AUTHORED_EXPLANATIONS?.[String(row.id)];
      const note=entry?.fingerprint===core.fingerprint(row) ? entry.reviewNote : null;
      root.append(rich('p',note||row.explanation||labels.missing));
      if (row.explanation || note) root.append(element('small',labels.legacy,'muted'));
      return;
    }
    if(showEvidence && solution.evidence && row.passage)root.append(passageReader(row,solution,labels));
    block(root,labels.given,solution.given);
    block(root,labels.rule,solution.rule);
    block(root,labels.filled,solution.filled);
    block(root,labels.reason,solution.reason);
    if (solution.steps?.length) {
      const steps=element('ol');
      for(const step of solution.steps)steps.append(rich('li',step));
      root.append(element('h4',labels.steps),steps);
    }
    if (solution.options?.length) {
      const options=element('ol',null,'ag-review-rationales');
      solution.options.forEach((reason,index)=>options.append(rich('li',letters[index]+'. '+reason)));
      root.append(element('h4',labels.options),options);
    }
    block(root,labels.check,solution.check);
    block(root,labels.shortcut,solution.shortcut);
    block(root,labels.example,solution.example);
    block(root,labels.pitfall,solution.pitfall);
  }

  function retry(root, rows, config, labels, restore) {
    let index = 0;
    let correct = 0;
    const actions = element('div', null, 'ag16-actions');
    const exit = element('button', labels.exit, 'secondary-btn');
    exit.type = 'button';
    exit.onclick = restore;
    actions.append(exit);
    function render() {
      const heading = element('h2', index < rows.length ? labels.retry + ' · ' + (index + 1) + ' / ' + rows.length : labels.done);
      heading.tabIndex = -1;
      root.replaceChildren(heading);
      if (index === rows.length) {
        root.append(element('p', labels.correct + ' · ' + correct + ' / ' + rows.length), actions);
        heading.focus();
        return;
      }
      const row = rows[index];
      const choices = optionsFor(row, labels);
      root.append(rich('p', row.question ?? row.prompt));
      if (row.passage) root.append(passageReader(row, null, labels, false));
      appendFigure(root, row, config, uiLanguage(config.language), core.lookup(row, global.AGARTUU_AUTHORED_EXPLANATIONS));
      if (row.columns) {
        const columns = element('div', null, 'ag-compare');
        row.columns.forEach((value, i) => columns.append(rich('p', labels.column + ' ' + letters[i] + ' · ' + format.notation(value))));
        root.append(columns);
      }
      const options = element('div', null, 'ag-exam-choices');
      const feedback = element('div', null, 'ag-review-body');
      const announcement = element('p');
      announcement.setAttribute('role','status');
      choices.forEach((value, choice) => {
        const button = rich('button', letters[choice] + '. ' + value);
        button.type = 'button';
        button.onclick = () => {
          const right = choice === row.answer;
          correct += Number(right);
          for (const control of options.children) control.disabled = true;
          announcement.textContent = (right ? labels.correct : labels.incorrect) + ' · ' + labels.answer + ': ' + choices[row.answer];
          appendSolution(feedback, row, config.language, true);
          const next = element('button', index + 1 < rows.length ? labels.next : labels.done, 'primary-btn');
          next.type = 'button';
          next.onclick = () => { index++; render(); };
          feedback.append(next);
          next.focus();
        };
        options.append(button);
      });
      root.append(options, announcement, feedback, actions);
      heading.focus();
    }
    render();
  }

  function mount(root,rows,config) {
    if (!root || !rows?.length) return;
    const language = uiLanguage(config.language);
    const labels = words[language];
    const filters=element('div',null,'ag-review-filters');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label',labels.review);
    const cards=rows.map((row,index)=>{
      const state=core.status(row);
      const card=element('details',null,'ag-exam-review ag-answer-card ag-review-'+state);
      card.dataset.reviewStatus=state;
      const summary=element('summary');
      const prompt=row.question ?? row.prompt;
      summary.append(rich('span',(index+1)+'. '+(prompt||labels.summary)),element('small',labels[state]));
      card.append(summary);
      card.addEventListener('toggle',()=>{
        if (!card.open || card.querySelector('.ag-review-body')) return;
        const content=element('div',null,'ag-review-body');
        details(content,row,config);
        card.append(content);
      });
      return card;
    });
    const live=element('p',null,'ag-review-empty');
    live.setAttribute('role','status');
    for(const state of ['all','correct','incorrect','unanswered']) {
      const count=state==='all'?cards.length:cards.filter(card=>card.dataset.reviewStatus===state).length;
      const button=element('button',labels[state]+' · '+count,'secondary-btn');
      button.type='button';
      button.dataset.reviewFilter=state;
      button.setAttribute('aria-pressed',String(state==='all'));
      button.addEventListener('click',()=>{
        for(const filter of filters.children)filter.setAttribute('aria-pressed',String(filter===button));
        for(const card of cards)card.hidden=state!=='all' && card.dataset.reviewStatus!==state;
        live.textContent=count?'':labels.empty;
      });
      filters.append(button);
    }
    root.lang=language;
    root.replaceChildren(element('h2',labels.review),filters,live,...cards);
    const mistakes = rows.filter(row => core.status(row) !== 'correct' && !row.qualityExcluded &&
      Number.isInteger(row.answer) && row.answer >= 0 && row.answer < optionsFor(row, labels).length &&
      !global.AGARTUU_LEGACY_ARCHIVE?.(language, row.id));
    if (mistakes.length) {
      const start = element('button', labels.retry + ' · ' + mistakes.length, 'primary-btn');
      start.type = 'button';
      start.dataset.reviewRetry = 'start';
      start.onclick = () => retry(root, mistakes, config, labels, () => {
        mount(root, rows, config);
        root.querySelector('[data-review-retry]').focus();
      });
      filters.before(start);
    }
  }

  global.AGARTUU_ANSWER_REVIEW = { mount, details, appendSolution };
})(window);
