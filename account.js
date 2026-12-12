const locale181=window.AGARTUU_I18N;
const $=id=>document.getElementById(id),P=window.ORT_PROFILE12;let revision=null,me=null;
const msg=s=>$(settings.open?'profileDialogStatus':'status').textContent=s;
async function api(action,body){const r=await fetch('/api/account/'+action,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(locale181.error(j.error));return j}
async function run(fn){try{await fn()}catch(e){msg(e.message||locale181.t("Сервер жеткиликсиз. Жергиликтүү резервди сакта.", "Сервер недоступен. Сохраните локальную копию."))}}
const form=$('profileSettings');
const settings=$('settings');
function profileTab(tab=''){
 $('profileSettingsMenu').hidden=Boolean(tab);
 $('profileSecurity').hidden=tab!=='security';
 $('profilePrivacy181').hidden=tab!=='privacy';
 form.hidden=!tab||['security','privacy'].includes(tab);
 for(const field of form.querySelectorAll('[data-profile-field]')){
  const mode=me?.viewMode||me?.role;
  const allowed=field.id==='targetField'?mode==='student':field.id==='teachingField'?['teacher','admin'].includes(mode):true;
  field.hidden=field.dataset.profileField!==tab||!allowed;
 }
 $('profileDialogStatus').textContent='';
}
function openSettings(tab=''){
 if(!me?.email)return;
 profileTab(tab);
 if(!settings.open)settings.showModal();
}
$('profileClose').onclick=()=>settings.close();
$('profileSettingsLink17').onclick=event=>{event.preventDefault();openSettings();};
settings.addEventListener('click',event=>{
 const tab=event.target.closest('[data-profile-tab]');
 if(tab)profileTab(tab.dataset.profileTab);
 if(event.target.closest('[data-profile-back]'))profileTab();
});
settings.addEventListener('close',()=>{
 if(['#settings','#edit','#privacy'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search);
 photo=undefined;
 if(me)draw(me);
});
window.addEventListener('hashchange',()=>{if(location.hash==='#settings')openSettings(); else if(location.hash==='#edit')openSettings('identity'); else if(location.hash==='#privacy')openSettings('privacy');});
const feedback=$('feedbackForm');
feedback.elements.source.value=new URLSearchParams(location.search).get('question')?.slice(0,80)||'';
feedback.onsubmit=async e=>{
 e.preventDefault();
 const status=$('feedbackStatus'),submit=feedback.querySelector('[type=submit]');
 submit.disabled=true;
 try{
  await api('feedback',{source:feedback.elements.source.value,message:feedback.elements.message.value});
  feedback.reset();status.textContent=locale181.t("Билдирүү жөнөтүлдү.", "Обращение отправлено.");
 }catch(error){status.textContent=error.message;}finally{submit.disabled=false;}
};
function loadCertificates(me){
 window.AGARTUU_CERTIFICATES.cabinet($('myCertificates'),locale181.language);
 if(['teacher','admin'].includes(me.role))window.AGARTUU_CERTIFICATES.cabinet($('organizedCertificates'),locale181.language,true);
}
async function studentRoleRequest(me) {
 if(me.role!=='teacher')return;
 const t=window.AGARTUU16.t, section=$('studentApplication17'), form=$('studentApplicationForm');
 const status=$('studentApplicationStatus'), submit=$('studentApplicationSubmit');
 $('studentApplicationTitle').textContent=t('Окуучу ролуна өтүү','Перейти на роль ученика');
 $('studentApplicationReason').textContent=t('Себеби','Причина');
 submit.textContent=t('Өтүнмө жөнөтүү','Отправить заявку');
 section.hidden=false;
 function show(application){
  form.hidden=application?.status==='pending';
  status.textContent=application?.status==='pending'?t('Өтүнмө кароодо.','Заявка на рассмотрении.'):
   application?.status==='rejected'?t('Өтүнмө четке кагылды.','Заявка отклонена.'):'';
 }
 try{show((await api('student-application')).application);}catch(error){status.textContent=error.message;}
 form.onsubmit=async event=>{
  event.preventDefault();submit.disabled=true;
  try{show((await api('student-application',{note:form.elements.note.value})).application);}
  catch(error){status.textContent=error.message;}
  finally{submit.disabled=false;}
 };
 const check=setInterval(async()=>{
  try{
   const current=await api('me');
   if(current.role==='student'){clearInterval(check);location.replace('index.html');return;}
   if(form.hidden)show((await api('student-application')).application);
  }catch{}
 },15000);
}
async function profileSummary(me) {
 const t=window.AGARTUU16.t;
 const labels={profileTop17Label:['Эң жогорку ОРТ машыгуу баллы','Лучший тренировочный балл ОРТ'],profileTests17Label:['ОРТ тесттери','Тесты ОРТ'],
  profileCertificates17Label:['Сертификаттар','Сертификаты'],profileResultsLink17:['Менин жыйынтыктарым','Мои результаты'],
  profileAwardsLink17:['Менин сертификаттарым','Мои сертификаты'],profileSavedLink17:['Сакталган темалар','Сохранённые темы'],
  profileGroupsLink17:me.role==='teacher'?['Менин группаларым','Мои группы']:['Менин группам','Моя группа'],
  profileSettingsLink17:['Жөндөөлөр','Настройки'],profileSupportLink17:['Жардам жана байланыш','Помощь и обратная связь']};
 for(const [id,label] of Object.entries(labels))$(id).textContent=t(...label);
 $('profileStats17').hidden=false;
 try{
  const {results}=await api('results');
  const exams=results.filter(row=>row.maxScore===245&&['full','exam','short-exam'].includes(row.mode));
  $('profileTop17').textContent=exams.length?Math.max(...exams.map(row=>row.score))+' / 245':'—';
  $('profileTests17').textContent=results.length;
  const target=Number(me.profile?.target);
  const value=Number.isInteger(target)&&target>0?target:null;
  const best=exams.length?Math.max(...exams.map(row=>row.score)):0;
  $('profileGoal').hidden=(me.viewMode||me.role)!=='student';
  $('profileGoalLabel').textContent=t('Максаттуу балл','Целевой балл');
  $('profileGoalValue').textContent=value ? best+' / '+value : '—';
  $('profileGoalProgress').hidden=!value;
  if(value){$('profileGoalProgress').max=value;$('profileGoalProgress').value=Math.min(best,value);}
 }catch{}
}
async function loadPanels(me){
 if(!me.email)return;
 $('feedback').hidden=$('savedTopicsPanel').hidden=false;
 loadCertificates(me);
 profileSummary(me);
 studentRoleRequest(me);
 try{
  const {topics}=await api('saved-topics');
  const list=$('savedTopics');
  list.replaceChildren(...topics.map(topic=>{
   const item=document.createElement('li'),link=document.createElement('a');
   link.href='topics.html#'+encodeURIComponent(topic.id);link.textContent=topic.title;item.append(link);return item;
  }));
  if(!topics.length){const item=document.createElement('li');item.textContent=locale181.t("Сакталган тема жок.", "Сохранённых тем пока нет.");list.append(item);}
 }catch{}
 if(me.role==='student'){
  const section=$('teacherApplication'), f=$('teacherApplicationForm'), result=$('teacherApplicationStatus');
  section.hidden=false;
  try{
   const {application}=await api('teacher-application');
   result.textContent=application?.status==='pending'?'Өтүнмө кароодо.':application?.status==='rejected'?locale181.t("Мурунку өтүнмө четке кагылган. Кайра тапшырсаңыз болот.", "Прежняя заявка отклонена. Вы можете отправить новую."):'';
   f.hidden=application?.status==='pending';
   f.elements.name.value=me.profile?.name||'';
   const approval = setInterval(async ()=>{
    try{
     const current = await api('teacher-application');
     if(current.application?.status==='approved'&&(await api('me')).role==='teacher'){
      clearInterval(approval);location.replace('index.html');
     }else if(current.application?.status==='rejected'){
      result.textContent=locale181.t("Өтүнмө четке кагылды. Кайра тапшырсаңыз болот.", "Заявка отклонена. Вы можете отправить новую.");f.hidden=false;
     }
    }catch{}
   },15000);
   f.onsubmit=event=>{
    event.preventDefault();
    run(async()=>{
     await api('teacher-application',Object.fromEntries(new FormData(f)));
     f.hidden=true;result.textContent=locale181.t("Өтүнмө кароого жөнөтүлдү.", "Заявка отправлена на рассмотрение.");
    });
   };
  }catch(error){result.textContent=error.message;}
 }
 if(me.canActivateAdmin){
  $('adminActivation').hidden=false;
  const f=$('adminActivationForm');
  f.onsubmit=event=>{
   event.preventDefault();
   const key=f.elements.key.value;
   f.reset();
   if(!confirm(locale181.t("Бул аккаунтка Super Admin укугун активдештиресизби?", "Активировать права супер-администратора для этого аккаунта?")))return;
   run(async()=>{await api('admin/activate',{key});location.replace('admin16.html');});
  };
 }
}

let photo;
function roleLabel(role) { return ({student:locale181.t('Окуучу','Ученик'),teacher:locale181.t('Мугалим','Учитель'),admin:locale181.t('Администратор','Администратор')})[role]||''; }
function drawStorage(storage){
 $('storage').textContent=storage==='postgres'?locale181.t("Туруктуу PostgreSQL сактагычы туташкан.", "Подключено постоянное хранилище PostgreSQL."):storage==='ephemeral'?locale181.t("Render сактагычы убактылуу. Сервер кайра иштегенде маалымат жоголушу мүмкүн.", "Хранилище Render временное. При перезапуске данные могут быть потеряны."):locale181.t("Ноутбуктагы жергиликтүү сактагыч.", "Используется локальное хранилище сервера.");
}
function draw(j){
 me=j;revision=j.updated??null;$('auth').hidden=!!j.email;$('profile').hidden=!j.email;
 $('who').textContent=j.profile?.name||j.email||'';
 const image=$('accountPhoto');
 image.hidden=!j.profile?.photo;
 $('profileInitials').hidden=Boolean(j.profile?.photo);
 $('profileInitials').textContent=(j.profile?.name||j.email||'?').trim().split(/\s+/u).slice(0,2).map(word=>[...word][0]).join('').toLocaleUpperCase();
 if(j.profile?.photo)image.src=j.profile.photo;else image.removeAttribute('src');
 $('accountEmail').textContent=j.email||'';
 $('accountRole').textContent=roleLabel(j.role);
 form.elements.language.value=locale181.language;
 form.elements.name.value=j.profile?.name||'';form.elements.target.value=j.profile?.target??'';form.elements.teaching.value=j.profile?.teaching||'';
 drawStorage(j.storage);
 msg(j.email?'':locale181.t("Аккаунтка кир же каттал.", "Войдите в аккаунт или зарегистрируйтесь."));
}
$('profilePhoto').onchange=()=>{
 const file=$('profilePhoto').files[0];
 if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>110000){
  msg(locale181.t("PNG, JPEG же WebP · 110 КБга чейин.", "PNG, JPEG или WebP · до 110 КБ."));$('profilePhoto').value='';return;
 }
 const reader=new FileReader();
 reader.onload=()=>{photo=reader.result;$('accountPhoto').src=photo;$('accountPhoto').hidden=false;$('profileInitials').hidden=true;};
 reader.readAsDataURL(file);
};
$('removePhoto').onclick=()=>{photo='';$('accountPhoto').hidden=true;$('profileInitials').hidden=false;$('profilePhoto').value='';};
$('logoutAll').onclick=()=>run(async()=>{
 if(!confirm(locale181.t("Бул аккаунттан бардык түзмөктөрдө чыгасыңбы?", "Выйти из этого аккаунта на всех устройствах?")))return;
 await window.ORT_SYNC12?.flush();await api('logout-all',{});P.activate('');location.replace('index.html');
});
form.elements.language.onchange=async event=>{
 const select=event.currentTarget;
 select.disabled=true;
 try{
  await window.AGARTUU16.setLanguage(select.value);
  msg(locale181.t('Тил сакталды.','Язык сохранён.'));
 }catch{
  select.value=locale181.language;
  msg(locale181.t('Тилди сактоо мүмкүн болгон жок.','Не удалось сохранить язык.'));
 }finally{select.disabled=false;}
};
form.onsubmit=e=>{
 e.preventDefault();
 run(async()=>{
  const data=await api('profile',{photo,name:form.elements.name.value,target:form.elements.target.value?Number(form.elements.target.value):null,teaching:form.elements.teaching.value});
  photo=undefined;

  draw({...me,profile:data.profile});
  profileSummary(me);
  msg(locale181.t("Профиль сакталды.", "Профиль сохранён."));
 });
};
$('logout').onclick=()=>run(async()=>{await window.ORT_SYNC12?.flush();await api('logout',{});P.activate('');location.reload()});
$('upload').onclick=()=>run(async()=>{if(!me?.email||me.profileId!==P.id)throw Error(locale181.t("Аккаунтка кайра кир.", "Войдите в аккаунт повторно."));const r=await api('backup',{backup:P.collect(),expectedUpdated:revision,expectedEmail:me.email});revision=r.updated;msg(locale181.t("Толук резерв серверге сакталды.", "Полная копия сохранена на сервере."));await window.ORT_SYNC12?.flush()});
$('download').onclick=()=>run(async()=>{if(!me?.email||me.profileId!==P.id)throw Error(locale181.t("Аккаунтка кайра кир.", "Войдите в аккаунт повторно."));const r=await api('backup');revision=r.updated;if(!r.backup)return msg(locale181.t("Толук резерв жок. Баллдар өзүнчө автоматтык синхрондолот.", "Полной копии нет. Баллы синхронизируются отдельно."));if(!confirm(locale181.t("Бул аккаунттагы жергиликтүү маалымат резерв менен алмашат. Адегенде JSON резерв сактап ал. Улантасызбы?", "Локальные данные аккаунта будут заменены копией. Сначала сохраните резервный JSON. Продолжить?")))return;P.restore(r.backup);await window.ORT_SYNC12?.flush();msg(locale181.t("Резерв калыбына келтирилди.", "Копия восстановлена."))});
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(P.collect())],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ORT-progress-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('restore').onchange=()=>run(async()=>{const f=$('restore').files[0];if(f&&confirm(locale181.t("Учурдагы профилдеги маалымат алмашат. Бул файл өзүңдүкүбү?", "Данные текущего профиля будут заменены. Это ваш файл?"))){P.restore(JSON.parse(await f.text()));await window.ORT_SYNC12?.flush();msg(locale181.t("Жергиликтүү резерв калыбына келди.", "Локальная копия восстановлена."))}});
$('syncNow').onclick=()=>window.ORT_SYNC12?.flush();
window.addEventListener('ag:language', () => {
 if(!me) return;
 const roleBefore = $('accountRole').textContent;
 if(roleBefore) $('accountRole').textContent=roleLabel(me.role);
 drawStorage(me.storage);
 if(me.email) { profileSummary(me); loadCertificates(me); }
 form.elements.language.value=locale181.language;
});
run(async()=>{const j=await window.AGARTUU16.account;if((j.profileId||'')!==P.id){P.activate(j.profileId||'');location.reload();return}draw(j);if(location.hash==='#settings')openSettings(); else if(location.hash==='#edit')openSettings('identity'); else if(location.hash==='#privacy')openSettings('privacy');await loadPanels(j);await window.ORT_SYNC12?.flush()});
