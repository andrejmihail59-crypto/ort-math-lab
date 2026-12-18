(() => {
  'use strict';

  const { t, date } = window.AGARTUU_I18N;
  const { days, money, saving } = window.AGARTUU_PLANS;
  const content = document.getElementById('checkoutContent');
  const status = document.getElementById('checkoutStatus');
  const path = '/api/account/subscription';
  const params = new URLSearchParams(location.search);
  const offerId = params.get('offer');
  const providerNames = {finik:'Finik',freedomPay:'Freedom Pay'};
  let account, catalog, offer, quote, order, orders = [], requestId = crypto.randomUUID(), promo = params.get('promo') || '', provider = 'finik', busy = false;

  function add(parent, tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    parent.append(item);
    return item;
  }

  function caption(state) {
    return {
      pending:t('Күтүүдө', 'Ожидает подтверждения'),
      paid:t('Сыноо төлөмү ырасталды', 'Тестовая оплата подтверждена'),
      declined:t('Четке кагылды', 'Отклонён'),
      cancelled:t('Жокко чыгарылды', 'Отменён'),
      refunded:t('Сыноо кайтарымы аткарылды', 'Тестовый возврат выполнен')
    }[state];
  }

  function labels() {
    return {
      PLAN_CONFLICT:t('Баа өзгөрдү. Баракты жаңылаңыз.', 'Цена изменилась. Обновите страницу.'),
      PLAN_INVALID:t('Тарифти жана промокодду текшериңиз.', 'Проверьте тариф и промокод.'),
      ORDER_STATE:t('Заказдын мөөнөтү өттү же абалы өзгөрдү.', 'Срок заказа истёк или его статус изменился.'),
      PROMO_UNAVAILABLE:t('Промокод жеткиликсиз.', 'Промокод больше недоступен.'),
      SANDBOX_DISABLED:t('Сыноо режими жеткиликсиз.', 'Тестовое оформление недоступно.')
    };
  }

  async function api(url, body) {
    const response = await fetch(url,{cache:'no-store',...(body && {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,profileId:account.profileId})
    })});
    const data = await response.json();
    if (!response.ok) throw Error(labels()[data.code] || t('Сурам аткарылган жок.', 'Запрос не выполнен.'));
    return data;
  }

  async function run(work) {
    if (busy) return;
    busy = true;
    status.textContent = '';
    for (const control of content.querySelectorAll('button,input,select')) control.disabled = true;
    try { await work(); }
    catch (error) { status.textContent = error.message; }
    finally { busy = false; draw(); }
  }

  function line(list, name, value) {
    const row = add(list,'div');
    add(row,'dt',name);
    add(row,'dd',value);
  }

  function actions(parent, title, work, type = 'ag16-btn') {
    const button = add(parent,'button',title,type);
    button.type = 'button';
    button.onclick = () => run(work);
  }

  async function refreshOrders() {
    ({orders} = await api(path+'/orders'));
  }

  function renderOrder(panel) {
    add(panel,'h2',caption(order.state));
    const list = add(panel,'dl',undefined,'ag-plan-limits');
    line(list,t('Төлөм ыкмасы','Способ оплаты'),providerNames[order.provider]);
    line(list,t('Жыйынтык сумма','Итоговая сумма'),money(order.total));
    line(list,t('Мөөнөт','Срок'),days(order.days));
    if (order.state==='pending' && Date.parse(order.expiresAt)<=Date.now()) {
      add(panel,'p',t('Заказдын мөөнөтү өттү.','Срок тестового заказа истёк.'));
    } else if (order.state==='pending') {
      if (order.provider==='finik') {
        const image = add(panel,'img',undefined,'ag-checkout-qr');
        image.width = image.height = 192;
        image.alt = t('Заказды ачуу үчүн сыноо QR-коду','Тестовый QR-код для открытия заказа');
        image.src = path+'/orders/'+encodeURIComponent(order.id)+'/test-qr';
      }
      line(list,t('Заказдын мөөнөтү','Заказ действует до'),date(order.expiresAt,{time:true}));
      const buttons = add(panel,'div',undefined,'ag-checkout-order');
      for (const [outcome,title] of [
        ['paid',t('Төлөмдү ырастоо','Подтвердить тестовую оплату')],
        ['declined',t('Төлөмдү четке кагуу','Отклонить')],
        ['cancelled',t('Заказды жокко чыгаруу','Отменить заказ')]
      ]) actions(buttons,title,()=>simulate(outcome),outcome==='paid'?'ag16-btn':'ag16-btn ag16-plain');
    } else {
      if (order.state==='paid') actions(panel,t('Сыноо кайтарымы','Выполнить тестовый возврат'),()=>simulate('refunded'),'ag16-btn ag16-plain');
      const link = add(panel,'a',t('Учурдагы тариф','Текущий тариф'),'ag16-btn ag16-plain');
      link.href = '/plans.html';
    }
    actions(panel,t('Жаңы заказ','Новый заказ'),async()=>{
      order = null;
      requestId = crypto.randomUUID();
    },'ag16-btn ag16-plain');
  }

  async function simulate(outcome) {
    order = await api(path+'/orders/'+order.id+'/simulate',{outcome});
    await refreshOrders();
  }

  function renderForm(panel) {
    add(panel,'h2',offer.name);
    const summary = add(panel,'p',undefined,'ag-checkout-summary');
    add(summary,'strong',money(quote?.total ?? offer.price));
    add(summary,'span',days(offer.days));
    const list = add(panel,'dl',undefined,'ag-plan-limits');
    const reduced = saving(offer,offer.available);
    if (reduced.amount) line(list,t('Мөөнөт үчүн үнөмдөө','Экономия за срок'),money(reduced.amount));
    if (quote?.discount) {
      line(list,t('Баштапкы баа','Цена тарифа'),money(quote.offer.price));
      line(list,t('Промокод боюнча арзандатуу','Скидка по промокоду'),money(quote.discount));
    }
    const form = add(panel,'form',undefined,'ag16-form');
    const methods = add(form,'fieldset',undefined,'ag-checkout-methods');
    add(methods,'legend',t('Төлөм ыкмасы','Способ оплаты'));
    const grid = add(methods,'div',undefined,'ag-checkout-method-grid');
    for (const [id,name] of Object.entries(providerNames)) {
      const choice = add(grid,'label',undefined,'ag-checkout-method');
      const radio = add(choice,'input');
      radio.type = 'radio'; radio.name = 'provider'; radio.value = id; radio.checked = provider===id;
      add(choice,'span',name);
      radio.onchange = () => { provider = id; requestId = crypto.randomUUID(); };
    }
    const code = add(add(form,'label',t('Промокод','Промокод')),'input');
    code.value = promo; code.maxLength = 24; code.autocomplete = 'off';
    const buttons = add(form,'div',undefined,'ag-checkout-order');
    const update = add(buttons,'button',t('Сумманы эсептөө','Рассчитать сумму'),'ag16-btn ag16-plain');
    update.type = 'submit';
    const confirm = add(buttons,'button',t('Сыноо заказын түзүү','Создать тестовый заказ'),'ag16-btn');
    confirm.type = 'button';
    confirm.disabled = !quote;
    code.oninput = () => { promo = code.value; quote = null; confirm.disabled = true; requestId = crypto.randomUUID(); };
    form.onsubmit = event => {
      event.preventDefault();
      run(async()=>{
        quote = await api(path+'/quote',{offer:offerId,revision:catalog.revision,promo});
      });
    };
    confirm.onclick = () => run(async()=>{
      order = await api(path+'/orders',{offer:offerId,requestId,promo:quote.promo,provider,total:quote.total,
        revision:quote.revision,promotionRevision:quote.promotionRevision});
      await refreshOrders();
    });
  }

  function draw() {
    content.replaceChildren();
    if (!account?.email) {
      add(content,'a',t('Аккаунтка кирүү','Войти в аккаунт'),'ag16-btn').href = '/login14.html';
      return;
    }
    if (!catalog?.sandbox) return;
    const panel = add(content,'section',undefined,'ag16-panel ag-checkout-panel');
    if (order) renderOrder(panel);
    else if (offer) renderForm(panel);
    else add(panel,'a',t('Тарифти тандоо','Выбрать тариф'),'ag16-btn').href = '/plans.html';
    if (orders.length) {
      const history = add(content,'details',undefined,'ag16-panel ag-checkout-history');
      add(history,'summary',t('Сыноо заказдары','Тестовые заказы')+' · '+orders.length);
      for (const previous of orders) {
        const row = add(history,'p');
        actions(row,providerNames[previous.provider]+' · '+money(previous.total)+' · '+caption(previous.state),async()=>{order = previous;},'ag16-btn ag16-plain');
      }
    }
  }

  window.addEventListener('ag:language',()=>{if (catalog && !busy) draw();});
  (async()=>{
    try {
      [account,catalog] = await Promise.all([window.AGARTUU16.account,api('/api/plans')]);
      if(account?.email && (account.role!==account.viewMode || account.role==='admin')){
        location.replace('/plans.html');return;
      }
      if (catalog.sandbox && account?.email) {
        const plan = catalog.plans.find(plan=>plan.role===account.role && plan.offers.some(row=>row.id===offerId));
        if (plan) offer = {name:plan.name,...plan.offers.find(row=>row.id===offerId),available:plan.offers};
        await refreshOrders();
        order = orders.find(row=>row.id===params.get('order'));
        if (offer) {
          try { quote = await api(path+'/quote',{offer:offerId,revision:catalog.revision,promo}); }
          catch (error) { status.textContent = error.message; }
        }
      } else if (account?.email) status.textContent = labels().SANDBOX_DISABLED;
      draw();
    } catch (error) { status.textContent = error.message; }
  })();
})();
