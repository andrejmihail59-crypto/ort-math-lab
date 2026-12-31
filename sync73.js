/* v12: automatically append completed practice results; merge by immutable id. No destructive overwrite. */
(()=>{'use strict';const locale=window.AGARTUU_I18N,t=locale?.t||((ky)=>ky);const P=window.ORT_PROFILE12;if(!P)return;const key=P.key('ort_platform_6_state'),ackKey=P.key('ort12_ack');let busy=false;
function read(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
function ack(){try{return new Set(JSON.parse(localStorage.getItem(ackKey)||'[]'))}catch{return new Set()}}
function message(s){for(const e of document.querySelectorAll('[data-sync12],#syncStatus'))e.textContent=s;}
async function api(action,body){const r=await fetch('/api/account/'+action,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:action==='results'?{'X-AGARTUU-Profile':P.id}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(locale?.error(j.error)||t('Сервер катасы','Ошибка сервера'));return j}
function summary(r){return {id:String(r.id),mode:r.mode,student:r.student,date:r.date,day:r.day,completedAt:r.completedAt,elapsed:r.elapsed,unanswered:r.unanswered,correct:r.correct,total:r.total,percent:r.percent,score:r.score,maxScore:r.maxScore||245,breakdown:r.breakdown,timeout:r.timeout,language:r.language,shortLevel:r.shortLevel,shortStreak:r.shortStreak}}
function merge(remote){const d=read(),old=d.history||[],m=new Map(old.map(x=>[String(x.id),x]));for(const r of remote)if(!m.has(String(r.id)))m.set(String(r.id),r);const h=[...m.values()].sort((a,b)=>String(a.day).localeCompare(String(b.day))||String(a.id).localeCompare(String(b.id)));if(h.length!==old.length){d.history=h;localStorage.setItem(key,JSON.stringify(d));window.dispatchEvent(new CustomEvent('ort12:history',{detail:h}))}}
// Each flush owns one document lifetime. Never chain a request or write an
// acknowledgement from a previous session, even after a BFCache restore.
let lifetime=0, suspended=false;
window.addEventListener('pagehide',()=>{suspended=true;lifetime++;busy=false});
window.addEventListener('pageshow',e=>{
  if(e.persisted && suspended){suspended=false;flush()}
});
async function flush(){
  const generation=lifetime;
  const current=()=>generation===lifetime&&!suspended&&P.isCurrent?.()!==false;
  if(busy||!current())return;
  if(!P.id){
    message(t('Конок режими · жыйынтык ушул түзмөктө сакталат','Гостевой режим · результат сохранён на этом устройстве'));
    return;
  }
  busy=true;
  try{
    if(!navigator.onLine)throw Error(t('Интернет жок','Нет интернета'));
    // Check the signed-in profile on the authenticated history request itself.
    // A separate /me followed by /results races document teardown in WebKit.
    const got=await api('results');
    if(!current())return;
    if(got.profileId!==P.id)throw Error(t('Аккаунт өзгөргөн','Аккаунт сменился'));
    const known=new Set(got.results.map(r=>String(r.id)));
    const pending=(read().history||[]).filter(r=>r&&r.id&&!known.has(String(r.id))).map(summary);
    for(let i=0;i<pending.length;i+=100){
      const results=pending.slice(i,i+100);
      await api('results',{profileId:P.id,results});
      if(!current())return;
      for(const r of results)known.add(r.id);
    }
    merge(got.results);
    if(!current())return;
    localStorage.setItem(ackKey,JSON.stringify([...known]));
    message(got.storage==='ephemeral'?t('Жергиликтүү сакталды · булут убактылуу (DATABASE_URL керек)','Сохранено локально · серверное хранилище временное'):t('Жыйынтыктар синхрондолду ✓','Результаты синхронизированы ✓'));
  }catch(e){
    if(current())message(t('Жергиликтүү сакталды · ','Сохранено локально · ')+e.message+t(' · интернет келгенде кайра аракет кылат',' · отправится после восстановления связи'));
  }finally{if(generation===lifetime)busy=false}
}
window.ORT_SYNC12={flush,api,merge};setInterval(flush,20000);window.addEventListener('online',flush);window.addEventListener('ort12:finished',flush);window.addEventListener('DOMContentLoaded',flush);if(document.readyState!=='loading')flush();
})();
