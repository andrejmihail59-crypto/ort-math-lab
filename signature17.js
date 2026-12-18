(() => {
  'use strict';
  const t = window.AGARTUU16.t;
  const base = '/api/account/certificate-signature';
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  async function request(path = '', payload) {
    const response = await fetch(base + path, {
      cache: 'no-store', ...(payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {})
    });
    if (!response.ok) throw new Error((await response.json()).error);
    return path === '/preview' ? response.blob() : response.json();
  }
  async function mount(root, me) {
    const admin = me.superAdmin;
    if (!admin && me.role !== 'teacher') return;
    const title = element('h2', t('Кол тамга коюу', 'Графическая подпись'));
    const note = element('p', t('Фирмалык графикалык кол тамга. Бул юридикалык электрондук кол тамга эмес.',
      'Фирменная графическая подпись без статуса юридической электронной подписи.'));
    const status = element('p');
    status.setAttribute('role', 'status');
    root.replaceChildren(title, note, status);
    root.hidden = false;
    let saved;
    try { ({ signature: saved } = await request()); }
    catch (error) { status.textContent = error.message; return; }
    if (!root.isConnected) return;

    const form = element('div');
    form.className = 'ag16-form';
    function field(text, type, maxLength) {
      const label = element('label', text);
      const control = element('input');
      control.type = type;
      if (maxLength) control.maxLength = maxLength;
      label.append(control);
      form.append(label);
      return control;
    }
    const name = field(t('Аты-жөнү', 'Имя и фамилия'), 'text', 80);
    const job = admin ? field(t('Кызматы', 'Должность'), 'text', 64) : null;
    const consentLabel = element('label');
    const consent = element('input');
    consent.type = 'checkbox';
    consentLabel.append(consent, t(' Жаңы сертификаттарда менин кол тамгамды колдонууга макулмун.',
      ' Разрешаю использовать мою подпись на новых сертификатах.'));
    const canvas = element('canvas');
    canvas.width = 1000;
    canvas.height = 400;
    canvas.className = 'ag-signature-pad';
    canvas.style.cssText = 'width:min(100%, 520px);height:auto;aspect-ratio:5/2;border:1px solid #aebcd0;border-radius:10px;background:white;touch-action:none;cursor:crosshair;';
    canvas.setAttribute('aria-label', t('Кол тамга тактасы', 'Поле для подписи'));
    const context = canvas.getContext('2d');
    context.lineWidth = 8;
    context.strokeStyle = '#0a101e';
    context.lineCap = context.lineJoin = 'round';
    const actions = element('div');
    actions.className = 'ag16-actions';
    const picture = element('img');
    picture.alt = t('Сертификаттын алдын ала көрүнүшү', 'Предпросмотр сертификата');
    picture.style.maxWidth = '100%';
    picture.hidden = true;
    let lines = [];
    let pointCount = 0;
    let pointer = null;
    let busy = false;

    function paint() {
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const line of lines) {
        context.beginPath();
        context.moveTo(...line[0]);
        if (line.length === 1) context.lineTo(line[0][0] + .01, line[0][1]);
        for (const point of line.slice(1)) context.lineTo(...point);
        context.stroke();
      }
      undo.disabled = clear.disabled = busy || !lines.length;
      revoke.disabled = busy || saved?.authorized !== true;
      remove.disabled = busy || !saved?.strokes;
      store.disabled = preview.disabled = busy;
    }
    function reset() {
      name.value = saved?.name || me.profile?.name || '';
      if (job) job.value = saved?.title || 'Платформанын директору';
      consent.checked = saved?.authorized === true;
      lines = saved?.strokes || [];
      pointCount = lines.reduce((sum, line) => sum + line.length, 0);
      paint();
    }
    function capture(event) {
      const area = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(1000, Math.round(1000 * (event.clientX - area.left) / area.width))),
        Math.max(0, Math.min(400, Math.round(400 * (event.clientY - area.top) / area.height)))];
    }
    canvas.onpointerdown = event => {
      if (busy || event.button !== 0 || pointer !== null || lines.length >= 40 || pointCount >= 2500) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      lines.push([capture(event)]);
      pointCount++;
      paint();
    };
    canvas.onpointermove = event => {
      if (pointer !== event.pointerId || pointCount >= 2500) return;
      const line = lines.at(-1);
      const next = capture(event);
      const last = line.at(-1);
      if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 2) return;
      line.push(next);
      pointCount++;
      context.beginPath();
      context.moveTo(...last);
      context.lineTo(...next);
      context.stroke();
    };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { pointer = null; };
    function button(label, fn, primary = false) {
      const control = element('button', label);
      control.type = 'button';
      control.className = 'ag16-btn' + (primary ? '' : ' ag16-plain');
      control.onclick = fn;
      actions.append(control);
      return control;
    }
    const undo = button(t('Акыркы сызыкты артка кайтаруу', 'Отменить последний штрих'), () => {
      pointer = null;
      pointCount -= lines.pop().length;
      paint();
    });
    const clear = button(t('Тазалоо', 'Очистить'), () => {
      pointer = null;
      lines = [];
      pointCount = 0;
      paint();
    });
    const fields = () => ({ name: name.value, title: job?.value, authorized: consent.checked, strokes: lines });
    async function work(fn) {
      pointer = null;
      busy = true;
      status.textContent = '';
      paint();
      try { await fn(); }
      catch (error) { status.textContent = error.message; }
      finally { busy = false; paint(); }
    }
    async function change(action) {
      await work(async () => {
        ({ signature: saved } = await request('', { ...fields(), action, revision: saved?.revision || null }));
        reset();
        status.textContent = t('Жөндөө сакталды.', 'Настройка сохранена.');
      });
    }
    const store = button(t('Кол тамганы сактоо', 'Сохранить подпись'), () => change('save'), true);
    const preview = button(t('Алдын ала көрүү', 'Предпросмотр'), () => work(async () => {
      const blob = await request('/preview', { ...fields(), lang: t('ky', 'ru') });
      const url = URL.createObjectURL(blob);
      try {
        picture.src = url;
        await picture.decode();
        picture.hidden = false;
      } finally { URL.revokeObjectURL(url); }
    }));
    const revoke = button(t('Уруксатты кайтарып алуу', 'Отозвать разрешение'), () => change('revoke'));
    const remove = button(t('Кол тамганы алып салуу', 'Удалить подпись'), () => {
      if (confirm(t('Сакталган кол тамганы алып саласызбы?', 'Удалить сохранённую подпись?'))) change('remove');
    });
    form.append(canvas, consentLabel, actions, picture);
    root.append(form);
    reset();
  }

  const teacherPanel = document.getElementById('teacherSignature17');
  if (teacherPanel) window.AGARTUU16.account.then(me => { if (me.role === 'teacher' && me.viewMode==='teacher') return mount(teacherPanel, me); }).catch(() => {});
  window.AGARTUU_SIGNATURE17 = { mount };
})();
