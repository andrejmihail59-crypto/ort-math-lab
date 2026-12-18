// The cabinet is presentation state. Authentication, grants and purchases always use the server role.
(() => {
  'use strict';
  function modes(me) {
    if (!me?.profileId) return [];
    if (me.role==='admin' && me.superAdmin) return ['admin','teacher','student'];
    if (me.role==='teacher') return ['teacher','student'];
    return [];
  }
  const key=me=>'agartuu16_mode_'+me.profileId;
  function resolve(me) {
    let saved;
    try { saved=localStorage.getItem(key(me)); } catch {}
    return modes(me).includes(saved)?saved:me.role;
  }
  function bind(me,select,t) {
    const choices=modes(me);
    me.viewMode=resolve(me);
    if(!choices.length)return false;
    const names={admin:t('Администратор режими','Режим администратора'),teacher:t('Мугалим режими','Режим учителя'),student:t('Окуучу режими','Режим ученика')};
    select.replaceChildren(...choices.map(value=>new Option(names[value],value)));
    select.value=me.viewMode;
    select.onchange=()=>{
      const target=select.value;
      if (!choices.includes(target)) return;
      try{localStorage.setItem(key(me),target)}catch{
        select.value=me.viewMode;
        alert(t('Режим сакталган жок.','Не удалось сохранить режим кабинета.'));
        return;
      }
      const stay=/\/plans\.html$/.test(location.pathname);
      location.assign(target==='admin'?'/admin16.html'+(stay?'#subscriptions':''):stay?'/plans.html':'/index.html');
    };
    const sync=()=>{
      if(resolve(me)!==me.viewMode)location.reload();
    };
    window.addEventListener('storage',e=>{if(e.key===key(me)||e.key===null)sync()});
    window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
    return true;
  }
  window.AG_CABINET={resolve,bind};
})();
