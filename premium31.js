(() => {
  'use strict';
  // This component consumes the same account projection as the detailed dashboard.
  function spark(rows){
    const points=rows.map((r,i)=>[rows.length===1?250:i*490/(rows.length-1),132-124*r.score/245]);
    const [x,y]=points.at(-1);
    // Horizontal tangents avoid overshooting the recorded marks.
    let line='M'+points[0];
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[c,d]=points[i],mid=(a+c)/2;
      line+=' C'+mid+','+b+' '+mid+','+d+' '+c+','+d;
    }
    return `<svg class="spark31" viewBox="-8 -6 506 155" role="img" aria-label="${rows.map(r=>r.score).join(' · ')}">
      <defs><linearGradient id="wash31" x2="0" y2="1"><stop stop-color="#4a8aff" stop-opacity=".44"/><stop offset="1" stop-color="#4a8aff" stop-opacity=".04"/></linearGradient></defs>
      <path d="${line}V144H${points[0][0]}Z" fill="url(#wash31)"/>
      <path d="${line}" stroke="currentColor" stroke-width="3.5" fill="none"/>
      <circle cx="${x}" cy="${y}" r="6" fill="currentColor"/></svg>`;
  }
  const glyph=d=>'<svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  function learner({me,model,tools,resumePath,chart,t,icon,esc}){
    let progress=null;
    if(resumePath&&!model.assessmentActive){
      try{
        const d=JSON.parse(localStorage.getItem(window.ORT_PROFILE12.key('ort_platform_6_state')))?.draft;
        if(d?.items?.length&&Array.isArray(d.answers)&&d.items.length===d.answers.length)
          progress=[d.answers.filter(x=>x!=null).length,d.items.length];
      }catch{}
    }
    const name=String(me.profile?.name||'').trim().split(/\s+/)[0];
    const recent=model.recent.filter(r=>Number.isFinite(r.score)&&r.score>=0&&r.score<=245);
    const last=recent.at(-1);
    const caption=t('Сынамык ЖРТ','Пробный ОРТ');
    return `<div class="learn31">
      <h1>${t('Салам','Привет')}${name?', <bdi translate="no">'+esc(name)+'</bdi>':''}!</h1>
      <section class="ag18-hero summit31">
        <h2>${caption}</h2>
        ${progress?`<p>${progress[0]} / ${progress[1]} · ${t('жооп берилди','ответов')}</p>
          `:
          `<p>${model.assessmentActive?t('Сынак жүрүп жатат','Экзамен продолжается'):t('150 суроо · 215 мүнөт','150 заданий · 215 минут')}</p>`}
        <progress aria-label="${caption}" max="${progress?.[1]||150}" value="${progress?.[0]||0}" ${model.assessmentActive?'hidden':''}></progress>
        <a class="start31"  href="${resumePath||'ort-platform.html#setup'}">${resumePath?t('Улантуу','Продолжить'):t('Баштоо','Начать')} ${icon('arrow')}</a>
      </section>
      <section class="score31">
        <div><h2>${t('Акыркы жыйынтык','Последний результат')}</h2>
        ${last?`<p><strong>${last.score} / 245</strong></p>`:''}
        <a href="index.html#results">${t('Статистика','Статистика')} ${icon('arrow')}</a></div>
        <div>${recent.length?spark(recent):chart(recent)}</div>
      </section>
      <nav class="links31"><a href="topics.html">${glyph('M1 9l11-5 11 5-11 5z M5 11v6q7 5 14 0v-6 M22 10v7')}${t('ЖРТ темалары','Темы ОРТ')}${icon('arrow')}</a>
      <a href="join.html">${glyph('M3 8V5q0-2 2-2h3 M16 3h3q2 0 2 2v3 M3 16v3q0 2 2 2h3 M16 21h3q2 0 2-2v-3 M5 12h14')}${t('QR менен кошулуу','Войти по QR')}${icon('arrow')}</a></nav>
      <details class="extra31"><summary>${t('Окуу куралдары','Учебные инструменты')}</summary>${tools}</details>
    </div>`;
  }
  function counts(exam,t){
    const label=document.createElement('div');
    label.className='count31';
    for(const n of [5,10,15,20,25]){
      const b=document.createElement('button');
      b.type='button';b.textContent=n;
      b.onclick=()=>{exam.value=n;exam.dispatchEvent(new Event('change',{bubbles:true}))};
      label.append(b);
    }
    exam.before(label);
    exam.setAttribute('aria-label',t('Башка сан','Другое количество'));
  }
  window.AG31={learner,counts};
})();
(() => {
  'use strict';
  // Use only existing eligible, published exercise rows. Do not synthesise a
  // missing sub-type or split a reading passage across shuffled positions.
  function verbal(rows,part,engine) {
    return rows.filter(row=>{
      if((row.sec||row.sectionId)!=='C')return false;
      const completion=row.kind==='completion'||/^(complete|contrast|cause)/u.test(engine.topicOf(row));
      return part==='C2'?completion:!completion;
    });
  }
  function shuffle(rows){
    const groups=new Map();
    for(const row of rows){
      const key=(row.sec||row.sectionId)==='D'?'reading':Symbol();
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    const stack=[...groups.values()];
    for(let i=stack.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [stack[i],stack[j]]=[stack[j],stack[i]];
    }
    return stack.flat();
  }
  function shortOrder(rows,perSection){
    if(!perSection)return shuffle(rows);
    // Timed short tests have contiguous, equally sized sections. Keep their
    // boundaries and the original order of questions within each reading.
    const ordered=[];
    for(let i=0;i<rows.length;i+=perSection){
      ordered.push(...shuffle(rows.slice(i,i+perSection)));
    }
    return ordered;
  }
  Object.assign(window.AG31,{verbal,shuffle,shortOrder});
})();
