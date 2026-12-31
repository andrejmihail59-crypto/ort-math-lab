(() => {
  'use strict';

  const { t, date } = window.AGARTUU_I18N;
  const { label, days, money, saving, achievement, metric } = window.AGARTUU_PLANS;
  const cards = document.getElementById('planCards');
  const status = document.getElementById('planStatus');
  const rewards = document.getElementById('planRewards');
  const welcome = document.getElementById('planWelcome');
  const active = document.getElementById('activePlan');
  let catalog, me, subscription, achievementRows = [];
  const selectedOffers = new Map();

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

  const roleTitle = role => role==='teacher'
    ? t('Мугалимдин тарифтери','Тарифы для учителя')
    : t('Окуучунун тарифтери','Тарифы для ученика');
  const cardName = plan => plan.role==='student' ? plan.name.replace(/^STUDENT /,'') : plan.name;

  function render() {
    if (!catalog) return;
    const heading = document.getElementById('planHeading');
    delete heading.dataset.ky; delete heading.dataset.ru;
    heading.textContent = catalog.audience==='student' || catalog.audience==='teacher'
      ? roleTitle(catalog.audience) : t('AGARTUU тарифтери','Тарифы AGARTUU');
    document.getElementById('planMode').textContent = catalog.plans.length && catalog.sandbox
      ? t('Төлөм сыноо режиминде','Оплата в тестовом режиме') : '';
    renderWelcome();
    renderRewards();
    active.replaceChildren();
    active.hidden = !subscription?.name;
    if (!active.hidden) {
      active.append(node('span',t('Учурдагы тариф','Текущий тариф')),node('strong',subscription.name));
      if (subscription.expiresAt) {
        const remaining = Math.max(0, Math.ceil((Date.parse(subscription.expiresAt)-Date.now()) / 86400000));
        active.append(node('small',t('Мөөнөтү ','До ')+date(subscription.expiresAt)),
          node('small',t('Калды · ','Осталось · ')+days(remaining)));
      }
    }
    cards.replaceChildren();
    if (!catalog.audience) {
      const panel = node('section',undefined,'ag16-panel');
      panel.append(node('p',t('Өз тарифиңизди көрүү үчүн аккаунтка кириңиз.','Войдите, чтобы увидеть тарифы для своего аккаунта.')));
      const link = node('a',t('Аккаунтка кирүү','Войти в аккаунт'),'ag16-btn');
      link.href = '/login14.html?next=%2Fplans.html';
      panel.append(link);
      cards.append(panel);
      return;
    }
    if (catalog.audience==='admin') {
      const link = node('a',t('Тарифтерди башкаруу','Управлять тарифами'),'ag16-btn');
      link.href = '/admin16.html#subscriptions';
      cards.append(link);
    }
    for (const role of new Set(catalog.plans.map(plan=>plan.role))) renderPlanPair(role);
  }

  function renderPlanPair(role) {
    const group = node('section',undefined,'ag-plan-group');
    if (catalog.audience==='admin') group.append(node('h2',roleTitle(role)));
    const [free,paid] = catalog.plans.filter(plan=>plan.role===role);
    const grid = node('div',undefined,'ag-plan-grid');
    for (const plan of [free,paid]) {
      const isPaid = Boolean(plan.offers.length);
      const panel = node('section',undefined,'ag16-panel ag-plan-card');
      if (isPaid) panel.classList.add('ag-plan-paid');
      const title = node('header',undefined,'ag-plan-card-head');
      title.append(node('h2',cardName(plan)));
      if (plan.id===subscription?.plan) panel.classList.add("ag-plan-selected");
      if (plan.id===subscription?.plan) title.append(node('span',t('Активдүү','Активен'),'ag-plan-current'));
      panel.append(title);
      if (isPaid) renderOffers(panel,plan);
      else {
        panel.append(node('p',money(0),'ag-plan-cost'));
        panel.append(node('p',t('Мөөнөтсүз негизги мүмкүнчүлүктөр','Основные возможности без срока действия'),'ag-plan-term'));
      }
      const features = node('ul',undefined,'ag-plan-highlights');
      const filtered = plan.features.filter(key=>!isPaid || !free.features.includes(key));
      for (const key of filtered.slice(0,3)) features.append(node('li',label(key)));
      panel.append(features);
      grid.append(panel);
    }
    group.append(grid,comparison(free,paid));
    cards.append(group);
  }

  function comparison(free,paid) {
    const details = node('details',undefined,'ag16-panel ag-plan-comparison');
    details.append(node('summary',t('Тарифтерди салыштыруу','Сравнить тарифы')));
    const table = node('table');
    const row = node('tr');
    for (const title of [t('Мүмкүнчүлүк','Возможность'),cardName(free),cardName(paid)]) {
      const cell = node('th',title); cell.scope = 'col'; row.append(cell);
    }
    const head = node('thead'); head.append(row);
    const body = node('tbody');
    const data = Object.keys(free.limits).map(key=>[key,free.limits[key],paid.limits[key]]);
    const available = plan => key => plan.features.includes(key) ? t('Бар','Есть') : '—';
    for (const key of new Set([...free.features,...paid.features])) data.push([key,available(free)(key),available(paid)(key)]);
    for (const [key,a,b] of data) {
      const line = node('tr'), name = node('th',label(key));
      name.scope = 'row';
      line.append(name,...[a,b].map(value=>node('td',value ?? t('Чектөөсүз','Без лимита'))));
      body.append(line);
    }
    table.append(head,body);
    details.append(table);
    return details;
  }

  function renderOffers(panel, plan) {
    const cost = node('p',undefined,'ag-plan-cost');
    const picker = node('select');
    for (const offer of [...plan.offers].sort((a,b)=>a.days-b.days)) picker.add(new Option(days(offer.days),offer.id));
    if (selectedOffers.has(plan.id)) picker.value = selectedOffers.get(plan.id);
    const term = node('p',undefined,'ag-plan-term');
    const wrap = node('label',t('Мөөнөт','Срок'));
    picker.setAttribute('aria-label',wrap.textContent);
    wrap.append(picker);
    const form = node('form',undefined,'ag16-form');
    const result = node('output');
    result.setAttribute('role','status');
    const checkout = me?.role===plan.role && catalog.sandbox
      ? node('a',t('Тарифти кошуу','Подключить тариф'),'ag16-btn ag-plan-cta') : null;
    function update() {
      const offer = plan.offers.find(row=>row.id===picker.value) || plan.offers[0];
      const reduced = saving(offer,plan.offers);
      selectedOffers.set(plan.id,offer.id);
      cost.textContent = money(offer.price);
      term.textContent = t('Мөөнөтү ','За ')+days(offer.days);
      if (reduced.amount) term.append(' · ',node('strong',t('Үнөмдөө ','Экономия ')+money(reduced.amount),'ag-plan-saving'));
      term.title = reduced.amount ? t('Салыштыруу мөөнөтү ','По цене за ')+days(reduced.days) : '';
      if (checkout) checkout.href = '/checkout.html?offer='+encodeURIComponent(offer.id);
      result.textContent = '';
    }
    picker.onchange = update;
    update();
    form.append(wrap);
    if (checkout) form.append(checkout);
    else if (me?.role===plan.role) {
      const calculate = node('button',t('Сыноо режиминде эсептөө','Рассчитать в тестовом режиме'),'ag16-btn');
      calculate.type = 'submit';
      form.append(calculate);
      form.onsubmit = async event => {
        event.preventDefault();
        calculate.disabled = picker.disabled = true;
        result.textContent = '';
        try {
          const quote = await get('/api/account/subscription/quote',
            {profileId:me.profileId,revision:catalog.revision,offer:picker.value});
          result.textContent = t('Алдын ала сумма','Предварительная сумма')+' · '+days(quote.offer.days)+' · '+money(quote.total);
        } catch (error) {
          result.textContent = ['PLAN_CONFLICT','PROFILE_CHANGED'].includes(error.code)
            ? t('Маалымат өзгөрдү. Баракты жаңылаңыз.','Данные изменились. Обновите страницу.')
            : t('Сумманы эсептөө мүмкүн болгон жок.','Не удалось рассчитать сумму.');
        } finally { calculate.disabled = picker.disabled = false; }
      };
    }
    form.append(result);
    panel.append(cost,term,form);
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
        await get('/api/account/subscription/welcome',{profileId:me.profileId,role:me.role});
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

  window.addEventListener('ag:language', render);
  (async () => {
    try {
      me=await window.AGARTUU16.account;
      catalog=await get('/api/plans?viewMode='+encodeURIComponent(me.viewMode||''));
      if(catalog.audience!==(me.viewMode||null))throw Error('Session changed');
      if(catalog.preview)status.textContent=t('Алдын ала көрүү · сатып алуу өчүрүлгөн','Предпросмотр · покупка отключена');
      render();
      if (me?.email && !catalog.preview && me.role!=='admin') {
        subscription = await get('/api/account/subscription');
        if (catalog.sandbox) ({items:achievementRows} = await get('/api/account/subscription/rewards'));
        render();
      }
    } catch {
      status.textContent = t('Тариф маалыматын жүктөө мүмкүн болгон жок.', 'Не удалось загрузить данные о тарифах.');
    }
  })();
})();
