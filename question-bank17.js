(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const form = id('bankForm');
  const controls = form.elements;
  const status = id('bankStatus');
  const list = id('bankSaved');
  const t = window.AGARTUU16.t;
  const groupId = new URLSearchParams(location.search).get('group');
  let subjects = [];
  let tests = [];

  async function api(path, body) {
    const response = await fetch('/api/account/' + path, {
      cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  function renderTopics() {
    const subject = subjects.find(item => item.id === controls.subject.value);
    controls.topic.replaceChildren(new Option(t('Бардык темалар', 'Все темы'), ''),
      ...(subject?.topics || []).map(topic => new Option(topic.name, topic.id)));
  }

  function renderTests() {
    const rows = tests.map(test => {
      const row = document.createElement('article');
      row.className = 'ag16-panel';
      const heading = document.createElement('h3');
      heading.textContent = test.name + ' · ' + test.questions.length;
      const live = document.createElement('a');
      live.className = 'ag16-btn ag16-plain';
      live.href = 'multiplayer.html?test=' + encodeURIComponent(test.id);
      live.textContent = 'AGARTUU NEXUS';
      const publish = document.createElement('button');
      publish.className = 'ag16-btn ag16-plain';
      publish.type = 'button';
      publish.textContent = t('Тапшырмага шилтеме алуу', 'Получить ссылку на задание');
      publish.onclick = async () => {
        publish.disabled = true;
        try {
          const { shareId } = await api('tests/publish', { id: test.id });
          const link = document.createElement('a');
          link.href = 'online-test.html?test=' + encodeURIComponent(shareId);
          link.textContent = link.href;
          publish.replaceWith(link);
        } catch (error) { status.textContent = error.message; }
        finally { publish.disabled = false; }
      };
      const actions = document.createElement('div');
      actions.className = 'ag16-actions';
      actions.append(live, publish);
      if (groupId) {
        const assign = document.createElement('button');
        assign.className = 'ag16-btn';
        assign.type = 'button';
        assign.textContent = t('Группага берүү', 'Назначить группе');
        assign.onclick = async () => {
          assign.disabled = true;
          try {
            const { shareId } = await api('tests/publish', { id: test.id });
            await api('classroom', { action: 'assignment-create', id: groupId, title: test.name, shareId,
              instructions: t('Тестти ачып, суроолорго жооп бериңиз.', 'Откройте тест и ответьте на вопросы.') });
            location.assign('classroom13.html?group=' + encodeURIComponent(groupId));
          } catch (error) {
            status.textContent = error.message;
            assign.disabled = false;
          }
        };
        actions.append(assign);
      }
      row.append(heading, actions);
      return row;
    });
    list.replaceChildren(...rows);
    if (!rows.length) list.textContent = t('Сакталган тесттер жок.', 'Сохранённых тестов нет.');
  }

  const selection = () => ({ subject:controls.subject.value, topics:controls.topic.value ? [controls.topic.value] : [],
    level:controls.level.value, count:controls.count.valueAsNumber });
  id('countBank').onclick = async () => {
    id('countBank').disabled = true;
    try {
      const { available } = await api('test-pool', { ...selection(), availability:true });
      status.textContent = t('Тандоого туура келген суроолор','Подходящие задания') + ' · ' + available;
    } catch(error) { status.textContent = error.message; }
    finally { id('countBank').disabled = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    id('saveBank').disabled = true;
    try {
      const { test } = await api('test-pool/save', {
        ...selection(), name: controls.name.value, seconds: controls.seconds.valueAsNumber
      });
      tests.unshift(test);
      renderTests();
      controls.name.value = '';
      status.textContent = t('Тандоо сакталды.', 'Подборка сохранена.');
    } catch (error) { status.textContent = error.message; }
    finally { id('saveBank').disabled = false; }
  };

  window.AGARTUU16.account.then(async () => {
    const labels = { bankTitle: ['Суроолор банкы', 'Банк вопросов'], nameLabel: ['Аталышы', 'Название'],
      subjectLabel: ['Предмет', 'Предмет'], topicLabel: ['Тема', 'Тема'], levelLabel: ['Татаалдык', 'Сложность'],
      countLabel: ['Суроолордун саны', 'Количество вопросов'], secondsLabel: ['Бир суроого секунд', 'Секунд на вопрос'],
      countBank: ['Жеткиликтүү санды текшерүү', 'Проверить количество заданий'],
      saveBank: ['Тандоону сактоо', 'Сохранить подборку'], savedTitle: ['Сакталган тесттер', 'Сохранённые тесты'] };
    for (const [key, label] of Object.entries(labels)) id(key).textContent = t(...label);
    [{ subjects }, { tests }] = await Promise.all([api('test-pool'), api('tests')]);
    controls.subject.replaceChildren(...subjects.map(subject => new Option(subject.name, subject.id)));
    controls.level.replaceChildren(new Option(t('Баары', 'Любая'), 'all'), new Option(t('Жеңил', 'Лёгкая'), 'easy'),
      new Option(t('Орточо', 'Средняя'), 'medium'), new Option(t('Кыйын', 'Сложная'), 'hard'));
    controls.subject.onchange = renderTopics;
    renderTopics();
    renderTests();
    form.hidden = false;
  }).catch(error => { status.textContent = error.message; });
})();
