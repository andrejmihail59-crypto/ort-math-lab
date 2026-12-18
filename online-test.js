const t = window.AGARTUU_I18N.t;
(() => {
  'use strict';
  const container = document.getElementById('onlineContent');
  const status = document.getElementById('onlineStatus');
  const time = document.getElementById('onlineTime');
  const shareId = new URLSearchParams(location.search).get('test');
  let tick, submitting = false;
  const create = (tag, value) => {
    const item = document.createElement(tag);
    if (value !== undefined) item.textContent = value;
    return item;
  };
  async function api(action, extra = {}) {
    const response = await fetch('/api/account/online-test/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareId, ...extra })
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    return data;
  }
  function results(result) {
    clearInterval(tick);
    time.textContent = '';
    status.textContent = result.expired ? t("Тесттин убактысы бүттү.","Время теста вышло.") : t("Жыйынтык сакталды.","Результат сохранён.");
    container.replaceChildren(create('h2', `${result.correct}/${result.total} туура · ${result.percent}%`));
    result.review.forEach(row => {
      const item = create('details');
      item.append(create('summary', row.question),
        create('p', t("Сенин жообуң: ","Ваш ответ: ") + (row.selected === null ? t("Жоопсуз","Без ответа") : row.options[row.selected])),
        create('p', t("Туура жооп: ","Правильный ответ: ") + row.options[row.correct]), create('p', row.explanation));
      container.append(item);
    });
  }
  function render(data, account) {
    document.getElementById('onlineTitle').textContent = data.name;
    if (data.result) { results(data.result); return; }
    const key = window.ORT_PROFILE12.key('agartuu16_online_' + shareId, account.profileId);
    let answers = [];
    try { answers = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
    answers = data.questions.map((_, i) => Number.isInteger(answers[i]) && answers[i] >= 0 && answers[i] <= 3 ? answers[i] : null);
    const form = create('form');
    data.questions.forEach((question, i) => {
      const field = create('fieldset');
      field.className = 'b15-q';
      const legend = create('legend');
      window.AGARTUU_MATH.text(legend, `${i + 1}. ${question.question}`);
      field.append(legend);
      if (question.image) {
        const img = create('img');
        img.className = 'ag16-test-image';
        img.src = question.image;
        img.alt = t("Суроого тиркелген сүрөт","Изображение к вопросу");
        field.append(img);
      }
      question.options.forEach((option, j) => {
        const label = create('label');
        const radio = create('input');
        radio.type = 'radio';
        radio.name = 'q' + i;
        radio.checked = answers[i] === j;
        radio.onchange = () => {
          answers[i] = j;
          try { localStorage.setItem(key, JSON.stringify(answers)); } catch {}
        };
        const text = create('span');
        window.AGARTUU_MATH.text(text, option);
        label.append(radio, text);
        field.append(label);
      });
      form.append(field);
    });
    const finish = create('button', t("Тестти бүтүрүү","Завершить тест"));
    finish.className = 'ag16-btn';
    form.append(finish);
    async function submit() {
      if (submitting) return;
      submitting = true;
      finish.disabled = true;
      try {
        const { result } = await api('submit', { answers });
        try { localStorage.removeItem(key); } catch {}
        results(result);
      } catch (error) {
        status.textContent = error.message || t("Жооп жөнөтүлгөн жок. Кайра сына.","Не удалось отправить ответ. Попробуйте снова.");
        finish.disabled = false;
      } finally { submitting = false; }
    }
    form.onsubmit = event => {
      event.preventDefault();
      if (!answers.includes(null) || confirm(t("Жоопсуз суроолор бар. Тестти бүтүрөсүңбү?","Есть вопросы без ответов. Завершить тест?"))) submit();
    };
    container.replaceChildren(form);
    const offset = data.serverNow - Date.now();
    function clock() {
      const left = Math.max(0, Math.ceil((data.endsAt - Date.now() - offset) / 1000));
      time.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (left <= 0) {
        clearInterval(tick);
        form.querySelectorAll('input').forEach(input => { input.disabled = true; });
        submit();
      }
    }
    tick = setInterval(clock, 300);
    clock();
  }
  window.AGARTUU16.account.then(account => {
    if (!shareId) { status.textContent = t("Тесттин шилтемесин текшер.","Проверьте ссылку на тест."); return; }
    if (!account.email) {
      status.textContent = t("Тестке катышуу үчүн аккаунтка кир.","Войдите в аккаунт, чтобы пройти тест.");
      const link = create('a', t("Кирүү","Войти"));
      link.className = 'ag16-btn';
      link.href = 'login14.html?next=' + encodeURIComponent(location.pathname + location.search);
      container.append(link);
      return;
    }
    status.textContent = t("Таймер тестти ачкандан кийин иштей баштайт.","Таймер запустится при открытии теста.");
    const start = create('button', t("Тестти ачуу / улантуу","Открыть / продолжить тест"));
    start.className = 'ag16-btn';
    container.append(start);
    start.onclick = async () => {
      start.disabled = true;
      try {
        const data = await api('start');
        status.textContent = '';
        render(data, account);
      } catch (error) {
        status.textContent = error.message;
        start.disabled = false;
      }
    };
  }).catch(error => { status.textContent = error.message; });
})();
