(() => {
  'use strict';
  let availability;
  const activeLocalExam = ()=>{
    try {
      const key = window.ORT_PROFILE12?.key('ort_platform_6_state');
      const draft = key && JSON.parse(localStorage.getItem(key) || '{}')?.draft;
      return Boolean(draft && ['exam','short-exam','full'].includes(draft.mode));
    } catch { return false; }
  };
  const statusRequest = () => fetch('/api/account/ai20/status',{cache:'no-store'})
    .then(response=>response.ok ? response.json() : null).catch(()=>null);
  const allowed = status => Boolean(status?.enabled && status.eligible && !status.exam);
  const available = async () => !activeLocalExam() && allowed(await statusRequest());
  function offer(root,row,language) {
    if (root.querySelector('[data-ai-entry]') || activeLocalExam()) return;
    const id = String(row.aiSource==='assessment' ? row.key : row.key || row.id || '');
    if (!id || !row.options) return;
    availability ||= statusRequest();
    availability.then(status=>{
      if (!allowed(status) || !root.isConnected || root.querySelector('[data-ai-entry]')) return;
      const link = document.createElement('a');
      link.className='ag16-btn ag16-plain';
      link.dataset.aiEntry='';
      link.textContent=language==='ru'?'Спросить AI-учителя':'AI мугалимден сура';
      link.href='/ai20.html';
      link.onclick=()=>{
        const token = crypto.randomUUID();
        const request = {id,source:row.aiSource,resultId:row.resultId,choice:row.choice ?? row.chosen,language,date:Date.now()};
        try {
          sessionStorage.setItem('ag-ai20-context',JSON.stringify({token,request}));
          link.href='/ai20.html?lesson='+token;
        } catch {}
      };
      root.append(link);
    });
  }
  window.AGARTUU_AI_ENTRY = {offer,activeLocalExam,available};
})();
