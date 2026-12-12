(() => {
  'use strict';

  const { t, date, error } = window.AGARTUU_I18N;
  const mobile = matchMedia('(max-width: 900px)');
  const icon = name => window.AG_UI?.icon(name) || '';
  const closeLabel = () => t('Жабуу','Закрыть');

  function sheet(content, heading, trigger) {
    const dialog = document.createElement('dialog');
    dialog.className = 'ag181-sheet';
    dialog.setAttribute('aria-label', heading);
    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.textContent = heading;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'ag-square ag181-close';
    close.setAttribute('aria-label', closeLabel());
    close.innerHTML = icon('close') || '×';
    close.onclick = () => dialog.close();
    header.append(title, close);
    const placeholder = document.createComment('sheet content');
    content.before(placeholder);
    dialog.append(header, content);
    // Placing the sheet inside the originating section keeps the exam's delegated controls active.
    placeholder.parentElement.closest('details') ? document.body.append(dialog) : placeholder.parentElement.append(dialog);
    trigger?.setAttribute('aria-expanded', 'true');
    dialog.addEventListener('close', () => {
      placeholder.replaceWith(content);
      dialog.remove();
      trigger?.setAttribute('aria-expanded', 'false');
      if (trigger?.isConnected) trigger.focus();
    }, { once:true });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) dialog.close();
    });
    dialog.showModal();
    return dialog;
  }
  window.AGARTUU_SHEET = sheet;
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-ag-exam-map]');
    if (!trigger) return;
    const map = trigger.closest('main')?.querySelector('[data-ag-exam-questions]');
    if (map && !map.closest('dialog')) sheet(map, t('Суроолордун тизмеси','Список вопросов'), trigger);
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) document.querySelectorAll('dialog.ag181-sheet[open]').forEach(dialog => dialog.close());
  });

  const year = () => new Intl.DateTimeFormat('en', { timeZone:'Asia/Bishkek', year:'numeric' }).format(new Date());
  const row = (url, ky, ru) => `<a href="${url}">${t(ky,ru)}</a>`;
  const support = () => row('/support181.html', 'Техникалык колдоо','Техническая поддержка');
  const privacy = () => row('/legal181.html#privacy','Купуялык саясаты','Политика конфиденциальности');
  const chapter = (title, links) => `<details class="ag181-footer-group"><summary>${title}</summary><div>${links}</div></details>`;
  let signed = false;
  let footer;
  function openFooterGroups() {
    footer?.querySelectorAll('details').forEach(group => { group.open = !mobile.matches; });
  }
  mobile.addEventListener('change', openFooterGroups);
  function renderFooter() {
    if (!footer) return;
    footer.classList.toggle('ag181-footer-compact',signed);
    const identity = `<a class="ag181-footer-brand" href="/index.html"><img src="/icons/icon-192.png" width="40" height="40" loading="lazy" alt=""><span>AGARTUU</span></a>`;
    const install = `<button type="button" class="ag181-install" data-ag-install>${icon('download')} ${t('Тиркемени орнотуу','Установить AGARTUU')}</button>`;
    const links = signed ? `<nav aria-label="${t('Жардам жана маалымат','Помощь и информация')}">${support()}${privacy()}${install}</nav>` :
      `<div class="ag181-footer-grid"><div class="ag181-footer-about">${identity}
        <p><strong>${t('Билимден башталган келечек','Будущее начинается со знаний')}</strong></p>
        <p>${t('ОРТга даярдануу, сабактар жана окуу таймаштары.','Подготовка к ОРТ, уроки и учебные турниры.')}</p>${install}</div>
        ${chapter(t('Платформа','Платформа'),row('/index.html','Башкы бет','Главная')+
          row('/ort-platform.html#setup','Сынамык ОРТ','Пробный ОРТ')+row('/topics.html','ОРТ темалары','Темы ОРТ')+
          row('/smart-study.html#calculator','ЖРТ калькулятору','Калькулятор ОРТ')+row('/join.html','QR таймаш','QR-турнир')+
          row('/login14.html?role=teacher','Мугалимдерге','Учителям')+row('/legal181.html#about','Биз жөнүндө','О платформе'))}
        ${chapter(t('Жардам жана байланыш','Помощь и связь'),support()+
          row('/support181.html#report','Кайтарым байланыш','Обратная связь')+row('/support181.html#faq','Көп берилүүчү суроолор','Частые вопросы'))}
        ${chapter(t('Юридикалык маалымат','Правовая информация'),privacy()+
          row('/legal181.html#terms','Колдонуу эрежелери','Правила использования')+
          row('/legal181.html#data','Жеке маалыматтарды коргоо','Защита персональных данных')+
          row('/legal181.html#cookies','Cookie саясаты','Политика cookie')+
          row('/legal181.html#owner','Платформанын ээси','Владелец платформы'))}</div>`;
    footer.innerHTML = `<svg class="ag181-footer-ornament" viewBox="0 0 80 16" aria-hidden="true" focusable="false">
      <path d="M0 8h12l8-6 8 6-8 6-8-6m16 0h8l4-4 4 4-4 4-4-4m8 0h8l8-6 8 6-8 6-8-6m16 0h12"
        fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>${links}<div class="ag181-footer-meta"><span>© ${year()} AGARTUU <i aria-hidden="true"></i> 18.1.1</span>
      <button type="button" data-ag-top aria-label="${t('Жогору кайтуу','Наверх')}">↑ <span>${t('Жогору','Наверх')}</span></button></div>`;
    openFooterGroups();
    footer.querySelector('[data-ag-top]').onclick = () => {
      window.scrollTo({ top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth' });
      document.querySelector('main h1')?.focus({ preventScroll:true });
    };
  }
  function init() {
    footer = document.createElement('footer');
    footer.className = 'ag181-footer';
    const parent = document.querySelector('.ag-home .ag-page') || document.body;
    const oldFooter = document.getElementById('agHomeFooter');
    if (oldFooter) oldFooter.replaceWith(footer);
    else parent.insertBefore(footer, parent.querySelector(':scope > #ag16Bottom'));
    window.addEventListener('ag:language', renderFooter);
    const account = window.AGARTUU16?.account;
    if (account) account.then(me => { signed = Boolean(me.email); renderFooter(); }).catch(() => renderFooter());
    renderFooter();
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry=>entry.isIntersecting)) return;
        footer.classList.add('ag181-footer-seen');
        observer.disconnect();
      });
      observer.observe(footer);
    }

    const supportRoot = document.querySelector('[data-ag-support]');
    if (supportRoot) initSupport(supportRoot, account);
  }
  function initSupport(root, account) {
    const form = root.querySelector('form');
    const list = root.querySelector('[data-support-items]');
    const status = root.querySelector('[role=status]');
    status.removeAttribute('data-ky');
    status.removeAttribute('data-ru');
    const signIn = root.querySelector('[data-support-sign-in]');
    const source = new URLSearchParams(location.search).get('question');
    if (source) {
      form.elements.source.value = source.slice(0,80);
      form.elements.kind.value = 'question';
      const target = new URL('support181.html#report', location.origin);
      target.searchParams.set('question', form.elements.source.value);
      signIn.href = '/login14.html?' + new URLSearchParams({ next:target.pathname+target.search+target.hash });
    }
    let items = [], profileId;
    async function call(path, payload) {
      const response = await fetch('/api/account/' + path, { cache:'no-store', ...(payload && {
        method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(payload)
      }) });
      const data = await response.json();
      if (!response.ok) throw Error(error(data.error));
      return data;
    }
    const kinds = {
      issue:['Көйгөй','Проблема'], question:['Тесттеги ката','Ошибка в тесте'],
      suggestion:['Сунуш','Предложение'], support:['Техникалык колдоо','Техническая поддержка']
    };
    function render() {
      list.replaceChildren();
      if (!items.length) {
        const blank = document.createElement('li');
        blank.textContent = t('Кайрылуу азырынча жок.','Обращений пока нет.');
        list.append(blank);
        return;
      }
      for (const row of items) {
        const item = document.createElement('li');
        const label = document.createElement('strong');
        const summary = document.createElement('p');
        label.textContent = [t(...(kinds[row.kind] || kinds.issue)), date(row.date),
          row.reviewed ? t('Каралды','Просмотрено') : t('Күтүүдө','Ожидает просмотра')].join(' · ');
        summary.textContent = row.message;
        item.append(label, summary);
        list.append(item);
      }
    }
    window.addEventListener('ag:language', render);
    account?.then(async me => {
      signIn.hidden = Boolean(me.email);
      if (!me.email) { status.textContent = ''; return; }
      profileId = me.profileId;
      form.hidden = false;
      root.querySelector('[data-support-history]').hidden = false;
      items = (await call('feedback/mine')).items;
      status.textContent = '';
      render();
    }).catch(() => { status.textContent = t('Кайрылуулар жүктөлгөн жок.','Не удалось загрузить обращения.'); });
    form.onsubmit = async event => {
      event.preventDefault();
      const button = form.querySelector('[type=submit]');
      button.disabled = true;
      try {
        const { item } = await call('feedback', { ...Object.fromEntries(new FormData(form)), profileId });
        items.unshift({ ...item, reviewed:false });
        render();
        form.reset();
        status.textContent = t('Кайрылуу жөнөтүлдү.','Обращение отправлено.');
      } catch (reason) {
        status.textContent = reason instanceof TypeError ? t('Интернет байланышын текшериңиз.','Проверьте подключение к интернету.') : reason.message;
      } finally { button.disabled = false; }
    };
  }
  init();
})();
