(() => {
  'use strict';

  const app = document.getElementById('ai20App');
  const notice = document.getElementById('aiStatus');
  const admin = document.body.dataset.aiAdmin==='true';
  const words = {
    ky:{
      map:'Билим картасы', practice:'ОРТ машыгуу', admin:'Башкаруу панели', signin:'Аккаунтка кирүү',
      disabled:'AI мугалим азыр өчүк. Текшерилген чыгарылыштар тапшырмалардын жыйынтыгында жеткиликтүү.',
      unverified:'AI азыр администратор 18 жаштан жогору экенин ырастаган аккаунттарга гана жеткиликтүү.',
      exam:'Сынак аяктагандан кийин AI кайра жеткиликтүү болот.',
      privacy:'Жеке маалымат жазбаңыз. Сурооңуз модерацияга жана жооп даярдоо үчүн OpenAI кызматына жөнөтүлөт. Диалог ушул браузер өтмөгүндө 24 саатка чейин сакталат.',
      consent:'Мен 18 жаштамын же андан улуумун жана AI суроо-жоопторун иштетүүгө макулмун.', allow:'Макулдукту сактоо', revoke:'Макулдукту кайтарып алуу',
      new:'Жаңы диалог', remove:'Диалогду өчүрүү', removeConfirm:'Бул диалогду өчүрөсүзбү?', mode:'Түшүндүрмөнүн деңгээли',
      simple:'Жөнөкөй', deep:'Терең', prompt:'Сурооңуз', send:'Жөнөтүү', copy:'Көчүрүү', copied:'Көчүрүлдү',
      helpful:'Пайдалуу', revise:'Жакшыртуу керек', report:'Көйгөйдү билдирүү', saved:'Сакталды', loading:'Жүктөлүп жатат…',
      context:'Текшерилген тапшырманын контексти', noContext:'Тапшырманын текшерилген контексти табылган жок.',
      image:'Тапшырманын сүрөтүн ушул түзмөктө көрүү',
      localImage:'Сүрөт OpenAI’га жөнөтүлбөйт. Аны карап, керектүү шартты жеке маалыматсыз текст менен жазыңыз.',
      invalidImage:'PNG, JPEG же WebP сүрөтүн тандаңыз. Чеги 4 МиБ.',
      strategies:['Жөнөкөй түшүндүр','Этап-этабы менен чыгар','Башка ыкма менен чыгар','Формуланы түшүндүр','Окшош мисал бер','Кайсы жерден жаңылыштым?'],
      error:'Сурам аткарылган жок. Кайра аракет кылыңыз.', input:'Жеке маалыматты алып салыңыз же суроону коопсуз окуу тапшырмасына ылайык жазыңыз.',
      output:'Бул жооп коопсуздук текшерүүсүнөн өткөн жок. Суроону башкача жазып көрүңүз.',
      limit:'Колдонуу же чыгым чегине жеттиңиз.', ownId:'Профиль ID', model:'Модель', enabled:'AI’га уруксат берүү',
      dayCount:'Күнүнө суроо чеги', dayBudget:'Күнүмдүк бюджет (USD)', monthBudget:'Айлык бюджет (USD)',
      dayUsed:'Бүгүн сарпталган же резервделген (USD)', monthUsed:'Айда сарпталган же резервделген (USD)',
      settings:'AI жөндөөлөрү', age:'18+ укугун башкаруу', grant:'Укук берүү', withdraw:'Укукту алып салуу',
      ageRules:'Жаш курагын өз алдынча ишенимдүү текшергенден кийин гана уруксат бериңиз. Аныктаган документти бул жерге киргизбеңиз.',
      config:'Жандуу байланыш даяр эмес. Провайдердин жана коопсуздук жөндөөлөрү толукталганда AI’га уруксат берүүгө болот.',
      confirm:'Ырастоо сөзү', eligible:'Ырасталган аккаунттар', quality:'Сапат жана каталар', save:'Сактоо',
    },
    ru:{
      map:'Карта знаний', practice:'Практика ОРТ', admin:'Панель управления', signin:'Войти в аккаунт',
      disabled:'AI-учитель сейчас отключён. Проверенные решения доступны в результатах заданий.',
      unverified:'AI пока доступен только аккаунтам, для которых администратор подтвердил возраст 18+.',
      exam:'AI станет доступен после завершения экзамена.',
      privacy:'Не указывайте личные данные. Ваш запрос отправляется в OpenAI для модерации и ответа. Диалог хранится в этой вкладке до 24 часов.',
      consent:'Мне 18 лет или больше, и я согласен на обработку запросов для получения ответов AI.', allow:'Сохранить согласие', revoke:'Отозвать согласие',
      new:'Новый диалог', remove:'Удалить диалог', removeConfirm:'Удалить этот диалог?', mode:'Уровень объяснения',
      simple:'Простой', deep:'Подробный', prompt:'Ваш вопрос', send:'Отправить', copy:'Скопировать', copied:'Скопировано',
      helpful:'Полезно', revise:'Нужна доработка', report:'Сообщить о проблеме', saved:'Сохранено', loading:'Загрузка…',
      context:'Контекст проверенного задания', noContext:'Проверенный контекст задания не найден.',
      image:'Открыть фото задания на этом устройстве',
      localImage:'Фото не отправляется в OpenAI. Перепишите нужную часть задания без личных данных.',
      invalidImage:'Выберите PNG, JPEG или WebP размером до 4 МиБ.',
      strategies:['Объясни проще','Реши по шагам','Покажи другой способ','Объясни формулу','Дай похожий пример','Где могла быть моя ошибка?'],
      error:'Не удалось выполнить запрос. Попробуйте ещё раз.', input:'Удалите личные данные или сформулируйте безопасный учебный запрос.',
      output:'Ответ не прошёл проверку безопасности. Переформулируйте вопрос.',
      limit:'Достигнут лимит запросов или бюджета.', ownId:'ID профиля', model:'Модель', enabled:'Разрешить AI',
      dayCount:'Запросов в день', dayBudget:'Дневной бюджет (USD)', monthBudget:'Месячный бюджет (USD)',
      dayUsed:'Потрачено или зарезервировано сегодня (USD)', monthUsed:'Потрачено или зарезервировано за месяц (USD)',
      settings:'Настройки AI', age:'Доступ 18+', grant:'Разрешить доступ', withdraw:'Отозвать доступ',
      ageRules:'Разрешайте доступ только после достоверной проверки возраста. Документы для подтверждения сюда не загружайте.',
      config:'Подключение пока закрыто. Для его включения нужно настроить провайдера и подтвердить меры безопасности.',
      confirm:'Подтверждение', eligible:'Проверенные аккаунты', quality:'Качество и ошибки', save:'Сохранить',
    }
  };
  let language='ky';
  let account;
  let state;
  let threads=[];
  let selected;
  let context;
  let preview;
  let version=0;
  let locked=false;
  const ttl=86_400_000;
  const t=key=>words[language][key];
  const reasons = {AGE:'unverified',EXAM:'exam',DISABLED:'disabled',INPUT:'input',OUTPUT:'output',LIMIT:'limit',CONTEXT:'noContext'};
  const strategies = ['simple','steps','alternative','formula','similar','mistake'];
  const stores = ()=> 'agartuu-ai20:'+account.profileId;
  const el=(tag,text,css)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(css)node.className=css;
    return node;
  };
  const button=(text,action,type='button')=>{
    const item=el('button',text,'ag16-btn ag16-plain');
    item.type=type;
    if(action)item.onclick=action;
    return item;
  };
  const link=(text,url)=>{
    const item=el('a',text,'ag16-btn ag16-plain');
    item.href=url;
    return item;
  };
  const label=(text,input)=>{
    const item=el('label',null,'learning20-label');
    item.append(el('span',text),input);
    return item;
  };
  const select=(pairs,value)=>{
    const input=el('select');
    for(const [key,title] of pairs)input.add(new Option(title,key));
    input.value=value;
    return input;
  };
  const input=(type,value)=>{
    const item=el('input');
    item.type=type;
    if(value!==undefined)item.value=value;
    return item;
  };
  function save() {
    try { sessionStorage.setItem(stores(),JSON.stringify(threads.slice(-8))); } catch {}
  }
  function load() {
    try {
      threads = (JSON.parse(sessionStorage.getItem(stores()) || '[]') || []).filter(row=>
        row && Date.now()-row.at<ttl && Array.isArray(row.turns)).slice(-8);
      const entry=JSON.parse(sessionStorage.getItem('ag-ai20-context') || 'null');
      if(entry?.token===new URLSearchParams(location.search).get('lesson') && Date.now()-entry.request.date<600_000) context=entry.request;
      sessionStorage.removeItem('ag-ai20-context');
      save();
    } catch { threads=[]; }
    selected=threads.at(-1)?.id;
  }
  async function api(path,body) {
    const response=await fetch('/api/account/'+(admin?'admin/ai20':'ai20')+path,{cache:'no-store',
      ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,profileId:account.profileId})} : {})});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(payload.code || 'ERROR');
    return payload;
  }
  function error(error) { notice.textContent=t(reasons[error.message] || 'error'); }
  function newThread() {
    const created={id:crypto.randomUUID(),at:Date.now(),turns:[]};
    threads=[...threads,created].slice(-8);
    selected=created.id;
    save();
    return created;
  }
  function renderChat() {
    if (!state.enabled || !state.eligible || !state.consent || state.exam || window.AGARTUU_AI_ENTRY.activeLocalExam()) {
      const lockedMessage=state.exam||window.AGARTUU_AI_ENTRY.activeLocalExam()?'exam':!state.enabled?'disabled':!state.eligible?'unverified':null;
      const panel=el('section',null,'ag16-panel learning20-panel ai20-personal');
      app.replaceChildren(panel);
      if(lockedMessage) panel.append(el('p',t(lockedMessage)),link(t('practice'),'/ort-platform.html#home'));
      else {
        const checkbox=input('checkbox');
        const form=el('form',null,'ai20-personal');
        checkbox.required=true;
        form.append(label(t('consent'),checkbox),button(t('allow'),null,'submit'));
        form.onsubmit=async event=>{
          event.preventDefault();
          try {
            await api('/consent',{accept:true,adult:checkbox.checked});
            state.consent=true; notice.textContent=t('saved'); renderChat();
          } catch(e) { error(e); }
        };
        panel.append(el('p',t('privacy')),form);
      }
      if(state.consent) panel.append(button(t('revoke'),revoke));
      return;
    }
    const layout=el('div',null,'ai20-chat');
    const sidebar=el('section',null,'ag16-panel learning20-panel ai20-sidebar');
    const main=el('section',null,'ag16-panel learning20-panel ai20-conversation');
    const turns=el('div',null,'ai20-turns');
    turns.setAttribute('role','log');
    const thread=threads.find(row=>row.id===selected);
    const history=select([['','—'],...threads.map((row,index)=>[row.id,t('new')+' '+(index+1)])],selected||'');
    history.onchange=()=>{selected=history.value;context=null;renderChat();};
    sidebar.append(label(t('new'),history),button(t('new'),()=>{newThread();context=null;renderChat();}));
    if(thread) sidebar.append(button(t('remove'),()=>{
      if(!confirm(t('removeConfirm')))return;
      threads=threads.filter(row=>row.id!==selected);selected=threads.at(-1)?.id;save();renderChat();
    }));
    sidebar.append(el('p',t('privacy')),button(t('revoke'),revoke));
    for(const row of thread?.turns || []) {
      const message=el('article',null,'ai20-message');
      message.dataset.role=row.role;
      const text=el('p'); window.AGARTUU_MATH.text(text,row.content);
      message.append(text);
      if(row.role==='assistant') {
        const actions=el('div',null,'ai20-actions');
        actions.append(button(t('copy'),async()=>{
          try { await navigator.clipboard.writeText(row.content);notice.textContent=t('copied'); } catch(e) { error(e); }
        }));
        for(const [rating,word] of [['helpful','helpful'],['needs-review','revise'],['reported','report']]) {
          const control=button(t(word),async()=>{
            try { await api('/feedback',{id:row.id,rating});row.rating=rating;save();renderChat();notice.textContent=t('saved'); } catch(e) { error(e); }
          });
          control.setAttribute('aria-pressed',String(row.rating===rating));
          actions.append(control);
        }
        message.append(actions);
      }
      turns.append(message);
    }
    const form=el('form',null,'ai20-compose');
    const question=el('textarea');question.maxLength=1800;question.required=!context;
    if (new URLSearchParams(location.search).get('draft')==='school') {
      try {
        const draft=JSON.parse(sessionStorage.getItem('ag22-school-ai') || 'null');
        sessionStorage.removeItem('ag22-school-ai');
        if (draft?.profileId===account.profileId && Date.now()-draft.at<600_000 && typeof draft.message==='string')
          question.value=draft.message.slice(0,1800);
      } catch { /* The form remains available without a saved draft. */ }
    }
    const mode=select([['simple',t('simple')],['deep',t('deep')]],'simple');
    const submit=button(t('send'),null,'submit');
    const image=input('file');image.accept='image/png,image/jpeg,image/webp';
    const picture=el('img');picture.alt=t('image');picture.hidden=!preview;
    if(preview)picture.src=preview;
    image.onchange=()=>{
      const file=image.files[0];
      if(!file)return;
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>4*1024*1024){notice.textContent=t('invalidImage');return;}
      if(preview)URL.revokeObjectURL(preview);
      preview=URL.createObjectURL(file);picture.src=preview;picture.hidden=false;
    };
    form.append(label(t('mode'),mode),label(t('prompt'),question),submit,label(t('image'),image),el('small',t('localImage')),picture);
    if(context) {
      const shortcuts=el('div',null,'ai20-actions');
      strategies.forEach((key,index)=>shortcuts.append(button(t('strategies')[index],()=>send(key))));
      main.append(el('p',t('context')),shortcuts);
    }
    form.onsubmit=event=>{event.preventDefault();send();};
    async function send(strategy) {
      if(locked)return;
      const message=question.value.trim() || (strategy ? t('strategies')[strategies.indexOf(strategy)] : '');
      if(!message)return;
      if(window.AGARTUU_AI_ENTRY.activeLocalExam()){notice.textContent=t('exam');return;}
      locked=true;submit.disabled=true;notice.textContent=t('loading');
      try {
        const active=thread || newThread();
        const response=await api('/chat',{language:context?.language || language,level:mode.value,strategy,context,message,
          conversation:active.turns.slice(-4).map(row=>({role:row.role,content:row.content.slice(0,1800)}))});
        active.turns=[...active.turns,{role:'user',content:message},{role:'assistant',content:response.text,id:response.id}].slice(-20);
        active.at=Date.now();save(); notice.textContent='';renderChat();
      } catch(e) { error(e); }
      finally {locked=false;submit.disabled=false;}
    }
    main.append(turns,form);
    layout.append(sidebar,main);app.replaceChildren(layout);
    turns.scrollTop=turns.scrollHeight;
  }
  async function revoke() {
    try {
      await api('/consent',{accept:false});state.consent=false;threads=[];selected=null;save();renderChat();
      notice.textContent=t('saved');
    } catch(e) { error(e); }
  }
  function renderAdmin(data) {
    const panel=el('section',null,'ag16-panel learning20-panel');
    const form=el('form',null,'ai20-personal');
    const title=el('h2',t('settings'));
    const enabled=input('checkbox');enabled.checked=data.enabled;enabled.disabled=!data.configured;
    const model=select((data.models.length?data.models:['—']).map(value=>[value,value]),data.model || '—');
    const daily=input('number',data.daily);daily.min=1;
    const day=input('number',data.day);day.step='0.000001';day.min='0.000001';
    const month=input('number',data.month);month.step='0.000001';month.min='0.000001';
    const confirm=input('text');confirm.placeholder='AI CONTROL';confirm.required=true;
    form.append(label(t('enabled'),enabled),label(t('model'),model),label(t('dayCount'),daily),label(t('dayBudget'),day),
      label(t('monthBudget'),month),label(t('confirm'),confirm));
    const submit=button(t('save'),null,'submit');submit.disabled=!data.configured;form.append(submit);
    form.onsubmit=event=>{event.preventDefault();change({enabled:enabled.checked,model:model.value,
      daily:Number(daily.value),day:Number(day.value),month:Number(month.value),confirmation:confirm.value});};
    panel.append(title);
    if(!data.configured)panel.append(el('p',t('config')));
    panel.append(form,el('p',t('dayUsed')+' · '+data.dayUsed),el('p',t('monthUsed')+' · '+data.monthUsed));
    const age=el('section',null,'ag16-panel learning20-panel');
    const identity=input('text',account.profileId);identity.required=true;identity.pattern='[a-f0-9]{32}';
    const verified=input('text');verified.placeholder='VERIFY AGE';verified.required=true;
    const ageForm=el('form',null,'ai20-personal');
    const withdraw=button(t('withdraw'),null,'submit');withdraw.value='withdraw';
    ageForm.append(label(t('ownId'),identity),label(t('confirm'),verified),
      button(t('grant'),null,'submit'),withdraw);
    ageForm.onsubmit=event=>{
      event.preventDefault();change({profile:identity.value,approve:event.submitter?.value!=='withdraw',confirmation:verified.value});
    };
    const allowed=el('ul');
    allowed.append(...data.eligibleAccounts.map(id=>el('li',id)));
    age.append(el('h2',t('age')),el('p',t('ageRules')),ageForm,el('h3',t('eligible')),allowed);
    const metrics=el('section',null,'ag16-panel learning20-panel');
    metrics.append(el('h2',t('quality')));
    for(const [key,label] of [['helpful','helpful'],['needs-review','revise'],['reported','report'],['INPUT','input'],['OUTPUT','output'],['PROVIDER','error']])
      metrics.append(el('p',t(label)+' · '+(data.metrics[key]||0)));
    app.replaceChildren(panel,age,metrics);
    async function change(body) {
      try { renderAdmin(await api('',body));notice.textContent=t('saved'); } catch(e) { error(e); }
    }
  }
  async function start() {
    const run=++version;
    language=window.AGARTUU_I18N.language==='ru'?'ru':'ky';
    document.getElementById('aiNav').replaceChildren(admin?link(t('admin'),'/admin16.html'):link(t('map'),'/learning20.html#map'));
    notice.textContent=t('loading');
    try {
      account=await window.AGARTUU16.account;
      if(run!==version)return;
      if(!account?.profileId) {
        app.replaceChildren(link(t('signin'),'/login14.html?next=%2Fai20.html'));notice.textContent='';return;
      }
      if(admin) {
        const config=await api('');
        if(run===version)renderAdmin(config);
      } else {
        state=await api('/status');
        if(run!==version)return;
        if(!selected)load();
        renderChat();
      }
      if(run===version)notice.textContent='';
    } catch(e) { if(run===version)error(e); }
  }
  window.addEventListener('ag:language',start);
  start();
})();
