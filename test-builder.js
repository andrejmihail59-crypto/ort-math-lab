(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const status = $('builderStatus');
  const form = $('testForm');
  const rows = $('questions');
  const letters = 'АБВГ';
  let tests = [], current = null, questionLimit = 30;
  const create = (type, text, className) => {
    const node = document.createElement(type);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (text, action) => {
    const element = create('button', text, 'ag16-btn ag16-plain');
    element.type = 'button';
    element.onclick = action;
    return element;
  };
  async function api(path, body, base = '/api/account/tests') {
    const response = await fetch(base + path, {
      cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.code==='TARIFF_LIMIT' ? window.AGARTUU16.tariffMessage(result.code) : result.error);
    return result;
  }
  function field(parent, text, control) {
    const label = create('label', text);
    label.append(control);
    parent.append(label);
    return control;
  }
  function markNumbers() {
    [...rows.children].forEach((row, index) => { row.querySelector('legend').textContent = 'Суроо ' + (index + 1); });
    $('addQuestion').disabled = rows.children.length >= questionLimit;
  }
  function addQuestion(question) {
    const item = create('fieldset', undefined, 'ag16-form');
    item.append(create('legend'));
    const prompt = field(item, 'Суроо', create('textarea'));
    prompt.dataset.field = 'question';
    prompt.required = true;
    prompt.maxLength = 500;
    prompt.value = question?.question || '';
    const symbols = create('div', undefined, 'ag16-actions');
    for (const symbol of ['²', '√', 'π', '×', '÷', '≤', '≥', '°', '±']) {
      symbols.append(button(symbol, () => {
        prompt.setRangeText(symbol, prompt.selectionStart, prompt.selectionEnd, 'end');
        prompt.focus();
      }));
    }
    item.append(symbols);
    const math = document.createElement('details');
    math.append(create('summary', 'Формула редактору'));
    const expression = field(math, 'LaTeX формуласы', create('input'));
    expression.maxLength = 180;
    expression.placeholder = '\\frac{a}{b}';
    const output = create('div', undefined, 'ag16-worked-example');
    const view = () => window.AGARTUU_MATH.formula(output, expression.value);
    expression.oninput = view;
    math.append(output, button('Формуланы суроого кошуу', () => {
      if (!expression.value || !view()) {
        status.textContent = 'Формуланын жазылышын текшер.';
        return;
      }
      const value = '\\(' + expression.value + '\\)';
      if (prompt.value.length - (prompt.selectionEnd - prompt.selectionStart) + value.length > prompt.maxLength) {
        status.textContent = 'Суроонун узундугу 500 белгиден ашпашы керек.';
        return;
      }
      prompt.setRangeText(value, prompt.selectionStart, prompt.selectionEnd, 'end');
      prompt.focus();
    }));
    item.append(math);
    const {t} = window.AGARTUU_I18N;
    const type = field(item,t('Суроонун түрү','Тип вопроса'),create('select'));
    type.dataset.field = 'kind';
    type.add(new Option(t('Бир туура жооп','Один правильный ответ'),'choice'));
    type.add(new Option(t('Туура же туура эмес','Верно или неверно'),'boolean'));
    type.value = question?.kind==='boolean'?'boolean':'choice';
    const options = [];
    const custom = type.value==='choice' ? [...(question?.options || [])] : [];
    for (let i = 0; i < 4; i++) {
      const option = field(item, letters[i] + ' варианты', create('input'));
      option.dataset.option = i;
      option.required = true;
      option.maxLength = 200;
      options.push(option);
    }
    const answer = field(item, 'Туура жооп', create('select'));
    answer.dataset.field = 'answer';
    let previousType = type.value;
    function changeType(initial = false) {
      if (!initial && previousType==='choice') options.forEach((input,i)=>custom[i]=input.value);
      const binary = type.value==='boolean';
      const labels = [t('Туура','Верно'),t('Туура эмес','Неверно')];
      const selected = initial ? question?.answer ?? 0 : Number(answer.value);
      options.forEach((input,i)=>{
        input.disabled = binary && i>=2;
        input.parentElement.hidden = input.disabled;
        input.readOnly = binary;
        input.required = !input.disabled;
        input.value = binary ? (initial && question?.options[i] || labels[i] || '') : (custom[i] || '');
      });
      answer.replaceChildren(...(binary?labels:[...letters]).map((title,i)=>new Option(title,i)));
      answer.value = Math.min(selected,binary?1:3);
      previousType = type.value;
    }
    type.onchange = () => changeType();
    changeType(true);
    const explanation = field(item, 'Түшүндүрмө', create('textarea'));
    explanation.maxLength = 500;
    explanation.dataset.field = 'explanation';
    explanation.value = question?.explanation || '';
    const file = field(item, 'Сүрөт же геометриялык чийме (PNG, JPEG, WebP)', create('input'));
    file.type = 'file';
    file.accept = 'image/png,image/jpeg,image/webp';
    const image = create('img', undefined, 'ag16-test-image');
    image.alt = 'Суроого тиркелген сүрөт';
    image.hidden = !question?.image;
    if (question?.image) image.src = question.image;
    file.onchange = async () => {
      const input = file.files[0];
      if (!input) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(input.type) || input.size > 160000) {
        status.textContent = 'Сүрөт PNG, JPEG же WebP форматында жана 160 КБга чейин болушу керек.';
        file.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => { image.src = reader.result; image.hidden = false; };
      reader.readAsDataURL(input);
    };
    item.append(image, button('Сүрөттү алып салуу', () => { file.value = ''; image.removeAttribute('src'); image.hidden = true; }));
    item.append(button('Суроону алып салуу', () => { item.remove(); markNumbers(); }));
    rows.append(item);
    markNumbers();
  }
  function list() {
    const container = $('savedTests');
    container.replaceChildren();
    for (const test of tests.slice().reverse()) container.append(button(test.name + ' · ' + test.questions.length + ' суроо', () => open(test)));
    if (!tests.length) container.append(create('p', 'Тест сактай элексиң.', 'ag16-muted'));
  }
  function open(test) {
    current = test;
    form.elements.name.value = test?.name || '';
    form.elements.seconds.value = test?.seconds || 30;
    rows.replaceChildren();
    if (test) test.questions.forEach(addQuestion);
    else addQuestion();
    $('builderActions').hidden = !test;
    $('useHint').hidden = !!test;
    $('onlineLink').hidden = true;
    if (test) {
      $('liveTest').href = 'multiplayer.html?test=' + encodeURIComponent(test.id);
      $('cupTest').href = 'cup.html?test=' + encodeURIComponent(test.id);
    }
  }
  $('addQuestion').onclick = () => addQuestion();
  $('newTest').onclick = () => open(null);
  form.onsubmit = async event => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const questions = [...rows.children].map(row => ({
        question: row.querySelector('[data-field=question]').value,
        kind: row.querySelector('[data-field=kind]').value,
        options: [...row.querySelectorAll('[data-option]:not(:disabled)')].map(input => input.value),
        answer: Number(row.querySelector('[data-field=answer]').value),
        explanation: row.querySelector('[data-field=explanation]').value,
        image: row.querySelector('img').getAttribute('src') || ''
      }));
      if (!questions.length) throw Error('Кеминде бир суроо жаз.');
      const { test } = await api('', { id: current?.id, name: form.elements.name.value, seconds: Number(form.elements.seconds.value), questions });
      tests = [...tests.filter(row => row.id !== test.id), test];
      open(test);
      list();
      status.textContent = 'Тест сакталды.';
    } catch (error) { status.textContent = error.message; }
    finally { submit.disabled = false; }
  };
  $('shareTest').onclick = async () => {
    if (!current) return;
    try {
      const { shareId } = await api('/publish', { id: current.id });
      const link = $('onlineLink');
      link.href = new URL('online-test.html?test=' + encodeURIComponent(shareId), location.href);
      link.textContent = link.href;
      link.hidden = false;
      status.textContent = 'Шилтеме даяр.';
    } catch (error) { status.textContent = error.message; }
  };
  $('printTest').onclick = async () => {
    if (!current) return;
    const request = current;
    const count = Math.max(1, Math.min(10, Math.round(Number($('variantsCount').value) || 1)));
    const output = $('print');
    if (request.questions.length>30) {
      status.textContent = window.AGARTUU_I18N.t('Сканер үчүн жооп барагы 30 суроого чейин.','Бланк для сканирования поддерживает до 30 вопросов.');
      return;
    }
    $('printTest').disabled = true;
    try {
      const { variants } = await api('', { id: request.id, updated: request.updated, count }, '/api/account/paper-variants');
      output.replaceChildren();
      function page(title) {
        const section = create('section');
        if (output.children.length) section.style.breakBefore = 'page';
        if (title) section.append(create('h1', title));
        output.append(section);
        return section;
      }
      for (const variant of variants) {
        const sheet = page(variant.title + ' · Вариант ' + variant.number);
        sheet.append(create('p', 'Жооп барагынын коду ' + variant.code));
        variant.questions.forEach((question, i) => {
          const block = create('div', undefined, 'b15-q');
          const title = create('b');
          window.AGARTUU_MATH.text(title, `${i + 1}. ${question.question}`);
          block.append(title);
          if (question.image) {
            const image = create('img', undefined, 'ag16-test-image');
            image.src = question.image;
            image.alt = 'Суроого тиркелген сүрөт';
            block.append(image);
          }
          question.options.forEach((answer, j) => {
            const option = create('div');
            window.AGARTUU_MATH.text(option, letters[j] + ') ' + answer);
            block.append(option);
          });
          sheet.append(block);
        });
        const response = page();
        response.className = 'ag16-omr-print';
        response.innerHTML = window.AGARTUU_SCAN_SHEET.sheet(variant.code, variant.questions.length, {
          title: variant.title, number: variant.number
        });
      }
      const key = page('Мугалим үчүн жооп ачкычы');
      for (const variant of variants) {
        const value = variant.questions.map((question, i) => `${i + 1}. ${letters[question.answer]}`).join('   ');
        key.append(create('p', `Вариант ${variant.number} · ${variant.code} · ${value}`));
      }
      await Promise.all([...output.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
      status.textContent = 'PDF үчүн жооп барактары даяр.';
      window.print();
    } catch (error) { status.textContent = error.message; }
    finally { $('printTest').disabled = false; }
  };
  const pool = '/api/account/test-pool';
  api('', undefined, pool).then(data => {
    const subjects = $('poolSubject'), topics = $('poolTopics');
    subjects.replaceChildren(...data.subjects.map(subject => new Option(subject.name, subject.id)));
    const populate = () => {
      const current = data.subjects.find(subject => subject.id === subjects.value);
      topics.replaceChildren(...current.topics.map(topic => new Option(topic.name, topic.id)));
    };
    subjects.onchange = populate;
    populate();
    $('poolAdd').onclick = async () => {
      const add = $('poolAdd');
      add.disabled = true;
      try {
        const count = Number($('poolCount').value);
        const empty = rows.children.length === 1 && !rows.querySelector('[data-field=question]').value;
        if (!Number.isInteger(count) || count < 1 || count + rows.children.length - Number(empty) > questionLimit) throw Error('Тестте эң көп ' + questionLimit + ' суроо болушу керек.');
        const { questions } = await api('', { subject: subjects.value, topics: [...topics.selectedOptions].map(item => item.value),
          level: $('poolLevel').value, count }, pool);
        if (empty) rows.replaceChildren();
        questions.forEach(addQuestion);
        status.textContent = questions.length + ' суроо кошулду.';
      } catch (error) { status.textContent = error.message; }
      finally { add.disabled = false; }
    };
  }).catch(() => { $('poolAdd').disabled = true; });
  const loadLimit = window.AGARTUU16.account.then(me=>me.tariffs ? api('',undefined,'/api/account/subscription') : null);
  const schoolLesson = new URLSearchParams(location.search).get('schoolLesson');
  const loadMaterial = schoolLesson ? window.AGARTUU16.account.then(()=>
    api('/material/'+encodeURIComponent(schoolLesson)+'?language='+window.AGARTUU_I18N.language,undefined,'/api/account/school22')) : null;
  Promise.all([api(''),loadLimit,loadMaterial]).then(([data,subscription,material]) => {
    if (subscription) questionLimit=Math.min(150,subscription.limits?.questionsPerTest ?? 150);
    $('poolCount').max=questionLimit;
    tests = data.tests;
    open(null);
    if (material) {
      form.elements.name.value = material.name;
      form.elements.seconds.value = material.seconds;
      rows.replaceChildren();
      material.questions.forEach(addQuestion);
    }
    list();
    $('builder').hidden = false;
    status.textContent = '';
  }).catch(error => { status.textContent = error.message || 'Тесттер жүктөлгөн жок.'; });
})();
