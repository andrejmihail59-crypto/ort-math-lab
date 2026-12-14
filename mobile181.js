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
  let footer, publishedContacts = {};
  const contactNames = { instagram:'Instagram', whatsapp:'WhatsApp', telegram:'Telegram', email:'Email' };
  const glyphs = {
    instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.6" cy="6.5" r="1.2"/>',
    whatsapp:'<path d="M20.5 3.5A11 11 0 0 0 3 16.7L1.6 22.4l5.9-1.5a11 11 0 0 0 13-17.4ZM12 21a9 9 0 0 1-4.4-1.2l-.4-.2-3.3.9.9-3.3-.2-.4A9 9 0 1 1 12 21Zm5.1-6.6c-.3-.1-1.6-.8-1.9-.9-.3-.1-.5-.1-.7.2-.2.3-.7.9-.9 1.1-.1.2-.3.2-.6.1a7.3 7.3 0 0 1-2.1-1.3 7.1 7.1 0 0 1-1.4-1.8c-.2-.3 0-.4.1-.5l.4-.5.2-.4c.1-.2 0-.4 0-.5l-.9-2.1c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2 0 1.2.9 2.4 1 2.5.1.2 1.8 2.8 4.4 3.9.6.3 1 .4 1.4.5.6.2 1.2.2 1.7.1.5-.1 1.6-.7 1.8-1.3.2-.7.2-1.2.2-1.3-.1-.1-.3-.2-.5-.3Z"/>',
    telegram:'<path d="M21.7 3.2 2.6 10.6c-1.3.5-1.2 1.2-.3 1.5l4.9 1.5 11.4-7.2c.5-.3 1-.1.6.2l-9.3 8.4-.4 4.8c.6 0 .9-.3 1.2-.6l2.4-2.3 5 3.7c.9.5 1.5.3 1.7-.9L23 4.7c.3-1.4-.5-1.9-1.3-1.5Z"/>',
    email:'<rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };
  function contactBlock(contacts, preview) {
    const section = document.createElement('section');
    section.className = 'ag181-contact-block';
    section.innerHTML = `<div><h2>${t('Биз менен байланышыңыз','Свяжитесь с нами')}</h2></div><div class="ag181-contact-actions"></div>`;
    const actions = section.querySelector('.ag181-contact-actions');
    const api = window.AGARTUU_CONTACTS;
    for (const channel of ['whatsapp','instagram','telegram','email']) {
      const href = api.href(channel, contacts[channel]);
      if (!href) continue;
      const label = channel === 'whatsapp'
        ? t('WhatsApp аркылуу колдоо','Поддержка в WhatsApp')
        : channel === 'email' ? t('Электрондук почта','Электронная почта') : contactNames[channel];
      const link = document.createElement(preview ? 'span' : 'a');
      link.dataset.contact = channel;
      link.className = 'ag181-social ag181-social-' + channel;
      link.setAttribute('aria-label',label);
      link.title = label;
      if (!preview) link.href = href;
      link.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">${glyphs[channel]}</svg>`;
      if (channel === 'whatsapp') {
        const text = document.createElement('span');
        text.className = 'ag181-wa-label';
        text.textContent = label;
        const short = document.createElement('span');
        short.className = 'ag181-wa-short';
        short.textContent = 'WhatsApp';
        link.append(text, short);
      }
      const detail = document.createElement('span');
      detail.className='ag181-contact-handle21';
      const value = api.normalize(channel,contacts[channel]);
      detail.textContent=(channel==='email'?'':channel==='whatsapp'?'+':'@')+value;
      link.append(detail);
      actions.append(link);
    }
    if (!actions.querySelector('[data-contact=whatsapp]')) {
      const fallback = document.createElement(preview ? 'span' : 'a');
      fallback.className = 'ag181-contact-fallback';
      if (!preview) fallback.href = '/support181.html';
      fallback.textContent = t('Жардам борбору','Центр помощи');
      actions.prepend(fallback);
    }
    return section;
  }
  function openFooterGroups() {
    footer?.querySelectorAll('details').forEach(group => { group.open = !mobile.matches; });
  }
  mobile.addEventListener('change', openFooterGroups);
  function renderFooter(target = footer, { compact = signed, contacts = publishedContacts, preview = false } = {}) {
    if (!target) return;
    target.classList.add('ag181-footer');
    target.classList.toggle('ag181-footer-compact',compact);
    const identity = `<a class="ag181-footer-brand" href="/index.html"><img src="/icons/icon-192.png" width="40" height="40" loading="lazy" alt=""><span>AGARTUU</span></a>`;
    const install = `<button type="button" class="ag181-install" data-ag-install>${icon('download')} ${t('Тиркемени орнотуу','Установить AGARTUU')}</button>`;
    const links = compact ? `<div class="ag181-footer-compact-id">${identity}
      <p>${t('Билимден башталган келечек','Будущее начинается со знаний')}</p><nav aria-label="${t('Жардам жана маалымат','Помощь и информация')}">${row('/legal181.html#about','Платформа жөнүндө','О платформе')}${support()}${privacy()}${install}</nav></div>` :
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
    target.innerHTML = `<svg class="ag181-footer-ornament" viewBox="0 0 80 16" aria-hidden="true" focusable="false">
      <path d="M0 8h9c8 0 5-7 10-7 5 0 2 9-2 7 4-2 7 7 2 7-5 0-2-7-10-7m18 0h6l7-6 7 6-7 6-7-6m20 0h6c8 0 5-7 10-7 5 0 2 9-2 7 4-2 7 7 2 7-5 0-2-7-10-7h21"
        fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>${links}<div class="ag181-footer-meta"><span>© ${year()} AGARTUU <i aria-hidden="true"></i> 21.0</span>
      <button type="button" data-ag-top aria-label="${t('Жогору кайтуу','Наверх')}">↑ <span>${t('Жогору','Наверх')}</span></button></div>`;
    target.querySelector('.ag181-footer-meta').before(contactBlock(contacts, preview));
    if (target === footer) openFooterGroups();
    else target.querySelectorAll('details').forEach(group => { group.open = !mobile.matches; });
    if (preview) {
      target.querySelectorAll('a[href]').forEach(link => link.removeAttribute('href'));
      target.querySelectorAll('button').forEach(button => { button.disabled = true; });
      return;
    }
    target.querySelector('[data-ag-top]').onclick = () => {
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
    window.addEventListener('ag:language', () => renderFooter());
    window.addEventListener('ag:footer-contacts', event => {
      publishedContacts = event.detail;
      footer.querySelector('.ag181-contact-block').replaceWith(contactBlock(publishedContacts,false));
    });
    const account = window.AGARTUU16?.account;
    if (account) account.then(me => { signed = Boolean(me.email); renderFooter(); }).catch(() => renderFooter());
    renderFooter();
    fetch('/api/footer-contacts', { credentials:'omit', cache:'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data?.contacts) return;
        publishedContacts = data.contacts;
        const section = footer.querySelector('.ag181-contact-block');
        section.replaceWith(contactBlock(publishedContacts, false));
      }).catch(() => {});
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
  window.AGARTUU_FOOTER = { preview(target, contacts, compact) { renderFooter(target, { contacts, compact, preview:true }); } };
  init();
})();
