/* One immutable local profile per page. Other tabs never silently write to another account. */
(()=>{'use strict';const marker='ort12_active_profile',baseKeys=['ort_platform_6_state','ort_math_lab_kg_v2','ort_topics_progress_v1','ort_tutor73_progress','ort_smart10_state'];let id='';try{id=localStorage.getItem(marker)||''}catch{}if(!/^[a-f0-9]{32}$/.test(id))id='';const key=(base,profile=id)=>profile?`ort12:${profile}:${base}`:base;
function isCurrent(){
  try{return (localStorage.getItem(marker)||'')===id}
  catch{return !id}
}
window.ORT_PROFILE12={id,key,baseKeys,isCurrent,activate(next){if(next&&!/^[a-f0-9]{32}$/.test(next))throw Error('Аккаунт жараксыз');if(next)localStorage.setItem(marker,next);else localStorage.removeItem(marker)},collect(profile=id){return Object.fromEntries(baseKeys.map(k=>[k,localStorage.getItem(key(k,profile))]).filter(x=>x[1]!==null))},importGuest(next){for(const k of baseKeys){const dest=key(k,next),v=localStorage.getItem(k);if(v!==null&&localStorage.getItem(dest)===null)localStorage.setItem(dest,v)}},restore(data,profile=id){if(!data||typeof data!=='object'||!Object.keys(data).every(k=>baseKeys.includes(k))||!Object.values(data).every(v=>typeof v==='string'))throw Error('Резерв жараксыз.');for(const v of Object.values(data))JSON.parse(v);for(const [k,v] of Object.entries(data))localStorage.setItem(key(k,profile),v)}};
})();
