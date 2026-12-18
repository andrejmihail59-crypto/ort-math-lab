(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const { calculatePractice, practiceCounts, sections, makePlan } = window.AGARTUU_SMART_CORE;
  const dictionary = window.AGARTUU_SMART_I18N;
  const diagnostic = $('diagnostic');
  const calculator = $('calculator');
  let lang = 'ky';
  let me;
  let attempt;
  let last;
  let history = [];
  let calculatorResult;
  let selectedDays = 7;
  let locked = false;
  const t = key => dictionary[lang][key];
  const nameFor = key => sections[key]?.[lang] || t('subject');
  const topicName = row => (lang === 'ru' && window.AGARTUU_TOPIC_TITLES_RU?.[row.key]) || row.title || row.key;

  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function notice(node, text) { node.textContent = text || ''; }
  function details(title, content) {
    const box = element('details');
    box.append(element('summary', title), content);
    return box;
  }
  function table(columns, rows) {
    const container = element('div');
    container.className = 'smart-scroll';
    const table = element('table');
    table.className = 'smart-table';
    const head = table.createTHead().insertRow();
    for (const label of columns) head.append(element('th', label));
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      row.forEach(value => tr.insertCell().textContent = value);
    }
    container.append(table);
    return container;
  }
  function math(node, content) { window.AGARTUU_MATH.text(node, content); }
  function language(value) {
    lang = value === 'ru' ? 'ru' : 'ky';
    $('smartLanguage').value = lang;

    document.querySelectorAll('[data-msg]').forEach(node => { node.textContent = t(node.dataset.msg); });
    if (location.hash==='#diagnostic') document.querySelector('.smart-study-header h1').textContent=t('diagnosticTitle');
    $('diagnosticRoute').setAttribute('aria-label', t('question'));
    if (attempt) drawQuestion();
    else if (last) drawReport();
    const inputs = readCalculator();
    drawCalculator(inputs);
    if (calculatorResult) displayCalculator(calculatorResult);
  }

  function drawQuestion() {
    $('diagnosticSetup').hidden = true;
    $('diagnosticResult').hidden = true;
    $('diagnosticQuestion').hidden = false;
    const { number, total, question: q } = attempt;
    $('diagnosticProgress').textContent = t('question') + ' ' + number + ' / ' + total;
    $('diagnosticLevel').textContent = nameFor(q.section) + ' · ' + t('levels')[q.difficulty];
    $('diagnosticRoute').max = total;
    $('diagnosticRoute').value = number - 1;
    math($('diagnosticPrompt'), q.question);
    $('diagnosticPassage').textContent = [q.passageTitle, q.passage].filter(Boolean).join('\n');
    $('diagnosticPassage').hidden = !q.passage;
    $('diagnosticDiagram').innerHTML = q.diagram;
    const fieldset = $('diagnosticAnswers');
    fieldset.replaceChildren(element('legend', t('selectAnswer')));
    q.options.forEach((option, index) => {
      const label = element('label'), radio = element('input'), text = element('span');
      radio.type = 'radio';
      radio.name = 'answer';
      radio.value = index;
      radio.required = true;
      math(text, option);
      label.append(radio, text);
      fieldset.append(label);
    });
  }

  function plan(report, container) {
    const select = element('select');
    const label = element('label', t('plan'));
    for (const days of [7, 14, 30]) select.add(new Option(days + ' ' + t('day'), days));
    select.value = selectedDays;
    const list = element('ol');
    function redraw() {
      const rows = makePlan(report.sections, selectedDays);
      list.replaceChildren(...rows.map(row => {
        const item = element('li');
        const link = element('a', nameFor(row.section) + ' · ' + t(row.activity === 'review' ? 'reviewDay' : 'practiceTopic'));
        link.href = '/topics.html';
        item.append(link);
        return item;
      }));
      if (!rows.length) list.append(element('li', t('insufficient')));
    }
    select.onchange = () => { selectedDays = +select.value; redraw(); };
    label.append(select);
    container.append(details(t('plan'), (() => { const body = element('div'); body.append(label, list); return body; })()));
    redraw();
  }

  function drawReport() {
    if (!last) return;
    const { report, review } = last;
    const result = $('diagnosticResult');
    result.hidden = false;
    $('diagnosticQuestion').hidden = true;
    $('diagnosticSetup').hidden = false;
    const score = element('p', report.correct + ' / ' + report.total);
    score.className = 'smart-score';
    const enough = report.sections.filter(row => row.percent !== null).length >= 4;
    const answered = report.total - report.skipped;
    const rate = answered ? Math.round(report.correct / answered * 100) : 0;
    const tier = enough ? rate >= 80 ? 'high' : rate >= 55 ? 'medium' : 'basic' : 'insufficient';
    const areas = (key, predicate) => {
      const rows = report.sections.filter(predicate).map(row => nameFor(row.key));
      return rows.length ? element('p', t(key) + ' · ' + rows.join(', ')) : null;
    };
    const headings = [t('format'), t('correct'), t('total'), '%', t('time')];
    const rows = groups => groups.map(row => [row.title || nameFor(row.key), row.correct, row.total,
      row.percent === null ? t('insufficient') : row.percent + '%', row.seconds + ' ' + t('seconds')]);
    result.replaceChildren(score, element('p',t('accuracy')+' · '+(answered >= 3 ? rate+'%' : t('insufficient'))),
      element('p', t('level') + ' · ' + t(tier)),
      ...[areas('strong', row => row.percent >= 80), areas('weak', row => row.percent !== null && row.percent < 55)].filter(Boolean),
      table(headings, rows(report.sections)));
    if (report.incomplete) result.prepend(element('p', t('partialBank')));
    if (report.byDifficulty?.length) {
      const levels = report.byDifficulty.map(row=>({...row,title:t('levels')[row.key]}));
      result.append(details(t('difficulty'),table(headings,rows(levels))));
    }
    if (report.topics.length) {
      const states = ['strong','learning','review','unmeasured'];
      const board = element('ul');
      board.className = 'smart-knowledge-preview';
      for (const row of report.topics) {
        const item = element('li');
        const link = element('a',topicName(row));
        link.href = '/topics.html#'+encodeURIComponent(row.key);
        item.dataset.mastery = row.status === 'weak' ? 'review' : row.status || 'unmeasured';
        item.append(link,element('span',t('skills')[states.indexOf(item.dataset.mastery)]+
          (row.percent===null ? ' · '+row.answered+'/'+row.total : ' · '+row.percent+'%')));
        if (row.mistakes + row.previousMistakes >= 2)
          item.append(element('small',t('mistakes')+' · '+(row.mistakes+row.previousMistakes)));
        board.append(item);
      }
      const map = element('a',t('map'));
      map.href='/learning20.html#map';
      const heading = element('h3');
      heading.append(map);
      result.append(heading,board);
      if (report.recommendations?.length)
        result.append(element('p',t('recommendation')+' · '+report.recommendations.map(id=>
          topicName(report.topics.find(row=>row.key===id))).join(', ')));
    }
    const older = history.filter(row => row.id !== report.id && row.language === report.language);
    if (older.length) {
      const previous = older[0];
      result.append(element('p', t('older') + ' · ' + Math.round(previous.correct / previous.total * 100) + '%'));
      result.append(details(t('history'), table([t('total'), t('correct'), '%'], older.map(row =>
        [row.total, row.correct, Math.round(row.correct / row.total * 100) + '%']))));
    }
    plan(report, result);
    window.AGARTUU_EXAM21?.mountDiagnostic(result,review.map(row=>({...row,answer:row.right})),report.language || lang);
    const reviewList = element('ol');
    review.forEach(row => {
      const item = element('li'), title = element('p'), answer = element('p'), explanation = element('div');
      math(title, row.question);
      math(answer, t('selectAnswer') + ' · ' + (row.options[row.chosen] ?? t('unanswered')) +
        ' / ' + t('correct') + ' · ' + row.options[row.right]);
      const snapshot = {...row,id:row.questionId,sec:row.section,answer:row.right,choice:row.chosen};
      window.AGARTUU_ANSWER_REVIEW.appendSolution(explanation,snapshot,lang,true);
      item.append(title);
      if (row.passage && !row.solution?.evidence?.length) {
        const passage = element('p', [row.passageTitle, row.passage].filter(Boolean).join('\n'));
        passage.className = 'smart-passage';
        item.append(passage);
      }
      item.append(answer, explanation);
      reviewList.append(item);
    });
    result.append(details(t('review'), reviewList));
  }

  async function request(body) {
    const response = await fetch('/api/account/diagnostic', {
      cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({...body,profileId:me?.profileId}) } : {})
    });
    if (!response.ok) throw Error(response.status === 409 && body?.action === 'start' ? 'insufficientBank' : 'error');
    return response.json();
  }
  async function submit(body) {
    if (locked) return;
    locked = true;
    const controls = [...diagnostic.querySelectorAll('button')];
    controls.forEach(button => { button.disabled = true; });
    try {
      const data = await request(body);
      attempt = data.attempt || null;
      notice($('diagnosticStatus'), attempt?.language === 'ru' ? t('ruBank') : '');
      if (attempt) drawQuestion();
      else if (data.report) {
        if (last) history.unshift(last.report);
        last = { report: data.report, review: data.review };
        drawReport();
      }
    } catch (error) { notice($('diagnosticStatus'), t(error.message === 'insufficientBank' ? 'insufficientBank' : 'error')); }
    finally { controls.forEach(button => { button.disabled = false; }); locked = false; }
  }
  $('diagnosticSetup').onsubmit = event => {
    event.preventDefault();
    notice($('diagnosticStatus'), lang === 'ru' ? t('ruBank') : '');
    submit({ action: 'start', language: lang, total: +$('diagnosticCount').value });
  };
  function answer(choice) {
    if (attempt) submit({ action: 'answer', attemptId: attempt.id, questionKey: attempt.question.key, choice });
  }
  $('diagnosticQuestion').onsubmit = event => {
    event.preventDefault();
    answer(Number(new FormData(event.currentTarget).get('answer')));
  };
  $('diagnosticSkip').onclick = () => answer(null);

  function readCalculator() {
    return Object.fromEntries([...$('calculatorRows').querySelectorAll('fieldset')].map(row =>
      [row.dataset.section, row.querySelector('input').valueAsNumber]));
  }
  function drawCalculator(previous = {}) {
    const keys = $('calculatorKind').value === 'main' ? Object.keys(sections) : ['subject'];
    $('calculatorRows').replaceChildren(...keys.map(key => {
      const group = element('fieldset');
      group.dataset.section = key;
      group.append(element('legend', nameFor(key)));
      const label = element('label', t('correct') + ' / ' + practiceCounts[key]);
      const input = element('input');
      Object.assign(input, { type: 'number', name: 'correct', min: '0', max: String(practiceCounts[key]), step: '1', required: true });
      input.value = previous[key] ?? '0';
      label.append(input);
      group.append(label);
      return group;
    }));
  }
  function displayCalculator(result) {
    const box = $('calculatorResult');
    const title = element('p', result.score + ' / ' + result.maximum + ' · ' + result.percent + '%');
    title.className = 'smart-score';
    const columns = [t('format'), t('correct'), t('total'), '%'];
    const rows = result.rows.map(row => [nameFor(row.key), row.correct, row.total, row.percent + '%']);
    const source = element('a', t('source'));
    source.href = result.source;
    box.replaceChildren(title, table(columns, rows), source);
    if (result.previous !== null) box.append(element('p', t('comparison') + ' · ' + result.previous + ' / ' + result.maximum));
  }
  $('calculatorKind').onchange = () => { calculatorResult = null; $('calculatorResult').replaceChildren(); drawCalculator(); };
  $('calculatorForm').onsubmit = event => {
    event.preventDefault();
    const result = calculatePractice($('calculatorKind').value, readCalculator());
    if (!result) { notice($('calculatorStatus'), t('invalid')); return; }
    notice($('calculatorStatus'), '');
    result.previous = null;
    try {
      const key = (window.ORT_PROFILE12?.key('smart_score') || 'smart_score') + ':' + result.version;
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      result.previous = saved?.score ?? null;
      localStorage.setItem(key, JSON.stringify({ score: result.score, date: new Date().toISOString(), source: result.source, version: result.version }));
    } catch {}
    calculatorResult = result;
    displayCalculator(result);
  };
  $('smartLanguage').onchange = async () => {
    const select = $('smartLanguage');
    select.disabled = true;
    try {
      await window.AGARTUU16.setLanguage(select.value);
      notice($('smartStatus'), '');
    } catch {
      select.value = lang;
      notice($('smartStatus'), t('error'));
    } finally { select.disabled = false; }
  };
  window.addEventListener('ag:language', event => language(event.detail));
  async function start() {
    const configuration = await fetch('/api/smart-study').then(response => {
      if (!response.ok) throw Error('error');
      return response.json();
    });
    me = await window.AGARTUU16.account.catch(() => null);
    language(window.AGARTUU_I18N.language);
    diagnostic.hidden = !configuration.diagnostic;
    calculator.hidden = !configuration.calculator;
    $('smartModules').hidden = false;
    if (!configuration.diagnostic && !configuration.calculator) notice($('smartStatus'), t('unavailable'));
    if (!configuration.diagnostic) return;
    if (!me?.email) { $('smartLogin').hidden = false; return; }
    const data = await request();
    history = data.history;
    last = data.last;
    attempt = data.attempt;
    if (attempt) {
      drawQuestion();
      if (attempt.language === 'ru') notice($('diagnosticStatus'), t('ruBank'));
    } else {
      $('diagnosticSetup').hidden = false;
      if (last) drawReport();
    }
  }
  start().catch(() => notice($('smartStatus'), t('error')));
})();
