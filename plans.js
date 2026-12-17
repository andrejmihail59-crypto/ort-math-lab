(() => {
  'use strict';

  const { t, date } = window.AGARTUU_I18N;
  const { label, days, money, achievement, metric } = window.AGARTUU_PLANS;
  const cards = document.getElementById('planCards');
  const status = document.getElementById('planStatus');
  const rewards = document.getElementById('planRewards');
  const welcome = document.getElementById('planWelcome');
  const active = document.getElementById('activePlan');
  const tabs = [...document.querySelectorAll('[data-plan-role]')];
  let catalog, me, subscription, achievementRows = [], audience = 'student';

  function node(tag, value, className) {
    const element = document.createElement(tag);
    if (value !== undefined) element.textContent = value;
    if (className) element.className = className;
    return element;
  }

  async function get(path, body) {
    const response = await fetch(path, body ? {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    } : {cache:'no-store'});
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error(), {code:data.code});
    return data;
  }

  function render() {
    if (!catalog) return;
    if (catalog.sandbox) {
      const text = document.getElementById('planMode');
      delete text.dataset.ky; delete text.dataset.ru;
      text.textContent = t('Тариф чектөөлөрү колдонулат. Төлөм сыноо режиминде.', 'Лимиты тарифов действуют. Оплата работает в тестовом режиме.');
    }
    renderWelcome();
    renderRewards();
    active.hidden = !subscription?.name;
    if (!active.hidden) {
      active.textContent = t('Учурдагы тариф', 'Текущий тариф') + ' · ' + subscription.name +
        (subscription.expiresAt ? t(' · Мөөнөтү ', ' · До ') + date(subscription.expiresAt) : '');
    }
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.planRole === audience));
    cards.replaceChildren();
    for (const plan of catalog.plans.filter(row => row.role === audience)) {
      const panel = node('section', undefined, 'ag16-panel ag-plan-card');
      panel.append(node('h2', plan.name));
      if (plan.offers.length) renderOffers(panel, plan);
      else panel.append(node('p', money(0), 'ag-plan-cost'));
      const limits = node('dl', undefined, 'ag-plan-limits');
      for (const [key, quantity] of Object.entries(plan.limits)) {
        const row = node('div');
        row.append(node('dt', label(key)), node('dd', quantity ?? t('Чектөөсүз', 'Без лимита')));
        limits.append(row);
      }
      const features = node('details');
      features.append(node('summary', t('Пландалган мүмкүнчүлүктөр', 'Запланированные возможности')));
      const list = node('ul');
      for (const key of plan.features) list.append(node('li', label(key)));
      features.append(list);
      panel.append(limits, features);
      cards.append(panel);
    }
  }

  function renderOffers(panel, plan) {
    const cost = node('p', money(plan.offers[0].price), 'ag-plan-cost');
    const picker = node('select');
    for (const offer of plan.offers) picker.add(new Option(days(offer.days), offer.id));
    const wrap = node('label', t('Мөөнөт', 'Срок'));
    picker.setAttribute('aria-label', wrap.textContent);
    wrap.append(picker);
    const form = node('form', undefined, 'ag16-form');
    const result = node('output');
    result.setAttribute('role','status');
    picker.onchange = () => {
      cost.textContent = money(plan.offers.find(row => row.id === picker.value).price);
      result.textContent = '';
    };
    form.append(wrap);
    if (me?.role === plan.role && catalog.sandbox) {
      const checkout = node('a',t('Сыноо заказын тариздөө','Оформить тестовый заказ'),'ag16-btn');
      const target = () => { checkout.href = '/checkout.html?offer=' + encodeURIComponent(picker.value); };
      picker.addEventListener('change',target);
      target();
      form.append(checkout);
    } else if (me?.role === plan.role) {
      const calculate = node('button', t('Сыноо режиминде эсептөө', 'Рассчитать в тестовом режиме'), 'ag16-btn');
      calculate.type = 'submit';
      form.append(calculate);
      form.onsubmit = async event => {
        event.preventDefault();
        calculate.disabled = picker.disabled = true;
        result.textContent = '';
        try {
          const quote = await get('/api/account/subscription/quote',
            {profileId:me.profileId, revision:catalog.revision, offer:picker.value});
          result.textContent = t('Алдын ала сумма', 'Предварительная сумма') + ' · ' + days(quote.offer.days) + ' · ' + money(quote.total);
        } catch (error) {
          result.textContent = ['PLAN_CONFLICT','PROFILE_CHANGED'].includes(error.code)
            ? t('Маалымат өзгөрдү. Баракты жаңылаңыз.', 'Данные изменились. Обновите страницу.')
            : t('Сумманы эсептөө мүмкүн болгон жок.', 'Не удалось рассчитать сумму.');
        } finally { calculate.disabled = picker.disabled = false; }
      };
    } else if (!me?.email) {
      const login = node('a', t('Аккаунтка кирүү', 'Войти в аккаунт'), 'ag16-btn ag16-plain');
      login.href = '/login14.html';
      form.append(login);
    }
    form.append(result);
    panel.append(cost, form);
  }

  function renderWelcome() {
    const offer = catalog.sandbox && subscription?.welcome;
    welcome.replaceChildren();
    welcome.hidden = !offer && !subscription?.trialEndingSoon;
    if (welcome.hidden) return;
    if (!offer) {
      welcome.append(node('p',t('Белек мөөнөтү 24 сааттын ичинде аяктайт.','Приветственный подарок закончится в течение 24 часов.')));
      return;
    }
    welcome.append(node('p',t('Саламдашуу белеги','Приветственный подарок') + ' · ' + days(offer.days) +
      ' ' + (offer.role==='teacher' ? 'PRO' : 'PREMIUM')));
    const activate = node('button',t('Белекти алуу','Активировать подарок'),'ag16-btn');
    activate.type = 'button';
    activate.onclick = async () => {
      activate.disabled = true;
      try {
        await get('/api/account/subscription/welcome',{profileId:me.profileId});
        subscription = await get('/api/account/subscription');
        render();
        status.textContent = t('Белек активдешти.','Подарок активирован.');
      } catch {
        status.textContent = t('Белекти активдештирүү мүмкүн болгон жок.','Не удалось активировать подарок.');
      } finally { activate.disabled = false; }
    };
    welcome.append(activate);
  }

  function renderRewards() {
    rewards.replaceChildren();
    rewards.hidden = !achievementRows.length;
    if (rewards.hidden) return;
    rewards.append(node('h2',t('Жетишкендиктер жана сыйлыктар','Достижения и награды')),
      node('p',t('Акыркы 30 күндөгү ырасталган активдүүлүк. Ар бир сыйлык бир жолу берилет.',
        'Учитывается подтверждённая активность за последние 30 дней. Каждая награда выдаётся один раз.')));
    for (const row of achievementRows) {
      if (!row.available && !row.award) continue;
      const details = node('details');
      const prize = row.kind==='days' ? days(row.value) + (me.role==='teacher'?' PRO':' PREMIUM') : row.value+'%';
      details.append(node('summary',achievement(row.id)+' · '+prize));
      const criteria = node('dl',undefined,'ag-plan-limits');
      for (const [key,threshold] of Object.entries(row.criteria)) {
        if (!threshold) continue;
        const value = node('div');
        value.append(node('dt',metric(key)),node('dd',row.metrics[key]+' / '+threshold));
        criteria.append(value);
      }
      details.append(criteria);
      if (row.award) {
        const award = row.award;
        details.open = Boolean(award.code && !award.orderId);
        details.append(node('p',award.expiresAt ? t('Берилди, мөөнөтү ', 'Получено, действует до ')+date(award.expiresAt) :
          award.orderId ? t('Арзандатуу колдонулду.','Скидка применена.') : t('Промокод ', 'Промокод ')+award.code));
        if (award.code && !award.orderId) {
          const first = catalog.plans.find(plan=>plan.role===me.role && plan.offers.length)?.offers[0];
          if (first) {
            const link = node('a',t('Арзандатууну колдонуу','Применить скидку'),'ag16-btn ag16-plain');
            link.href = '/checkout.html?' + new URLSearchParams({offer:first.id,promo:award.code});
            details.append(link);
          }
        }
      } else if (row.status==='eligible') {
        details.open = true;
        const claim = node('button',t('Сыйлыкты алуу','Получить награду'),'ag16-btn');
        claim.type = 'button';
        claim.onclick = async () => {
          claim.disabled = true;
          try {
            ({items:achievementRows} = await get('/api/account/subscription/rewards',{profileId:me.profileId,id:row.id}));
            subscription = await get('/api/account/subscription');
            render();
            status.textContent = t('Сыйлык берилди.','Награда получена.');
          } catch {
            status.textContent = t('Сыйлыкты алуу мүмкүн болгон жок.','Не удалось получить награду. Обновите страницу.');
          } finally { claim.disabled = false; }
        };
        details.append(claim);
      }
      rewards.append(details);
    }
  }

  for (const tab of tabs) tab.onclick = () => { audience = tab.dataset.planRole; render(); };
  window.addEventListener('ag:language', render);
  (async () => {
    try {
      [catalog, me] = await Promise.all([get('/api/plans'), window.AGARTUU16.account]);
      if (me?.role === 'teacher') audience = 'teacher';
      render();
      if (me?.email) {
        subscription = await get('/api/account/subscription');
        if (catalog.sandbox) ({items:achievementRows} = await get('/api/account/subscription/rewards'));
        render();
      }
    } catch {
      status.textContent = t('Тариф маалыматын жүктөө мүмкүн болгон жок.', 'Не удалось загрузить данные о тарифах.');
    }
  })();
})();
