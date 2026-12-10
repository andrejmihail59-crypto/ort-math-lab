(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const form = id('lessonForm');
  const status = id('lessonStatus');
  const t = window.AGARTUU16.t;
  let examples = [];
  let current = 0;

  async function request(payload) {
    const response = await fetch('/api/account/test-pool', {
      cache: 'no-store', ...(payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  function showAnswer(show) {
    id('lessonAnswer').hidden = !show;
    id('lessonAnswerButton').setAttribute('aria-expanded', String(show));
    id('lessonAnswerButton').textContent = show ? t('Жоопту жашыруу', 'Скрыть ответ') : t('Жоопту көрсөтүү', 'Показать ответ');
  }
  function showExample() {
    const item = examples[current];
    window.AGARTUU_MATH.text(id('lessonQuestion'), item.question);
    id('lessonOptions').replaceChildren(...item.options.map(option => {
      const row = document.createElement('li');
      window.AGARTUU_MATH.text(row, option);
      return row;
    }));
    window.AGARTUU_MATH.text(id('lessonAnswer'), `${t('Туура жооп', 'Правильный ответ')} · ${item.options[item.answer]}${item.explanation ? '\n' + item.explanation : ''}`);
    id('lessonExample').hidden = false;
    id('lessonNext').disabled = current + 1 >= examples.length;
    showAnswer(false);
  }
  id('lessonNext').onclick = () => { if (current + 1 < examples.length) { current++; showExample(); } };
  id('lessonAnswerButton').onclick = () => showAnswer(id('lessonAnswer').hidden);
  form.onsubmit = async event => {
    event.preventDefault();
    id('lessonLoad').disabled = true;
    status.textContent = '';
    try {
      const topic = form.elements.topic.value;
      ({ questions: examples } = await request({ subject: 'main', topics: topic ? [topic] : [], level: 'all', count: 3 }));
      current = 0;
      showExample();
    } catch (error) { status.textContent = error.message; }
    finally { id('lessonLoad').disabled = false; }
  };
  window.AGARTUU16.account.then(async () => {
    const { subjects } = await request();
    form.elements.topic.replaceChildren(new Option(t('Бардык темалар', 'Все темы'), ''),
      ...subjects.find(subject => subject.id === 'main').topics.map(topic => new Option(topic.name, topic.id)));
    id('lessonModeTitle').textContent = t('Сабак режими', 'Режим урока');
    id('lessonTopicLabel').textContent = t('Тема', 'Тема');
    id('lessonLoad').textContent = t('Мисалдарды ачуу', 'Открыть примеры');
    id('lessonNext').textContent = t('Кийинки мисал', 'Следующий пример');
    form.hidden = false;
  }).catch(error => { status.textContent = error.message; });
})();
