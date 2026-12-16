(() => {
  'use strict';
  const { t }=window.AGARTUU_I18N;
  const esc=value=>String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const clock=seconds=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
  const answerMark=(answered,flagged)=>`<span aria-hidden="true" class="exam21-state">${answered?'✓':'○'}${flagged?' ⚑':''}</span>`;
  const labels={A:['Математикалык колонкалар','Математические сравнения'],B:['Математикалык маселелер','Математические задачи'],
    C:['Аналогия жана сүйлөм толуктоо','Аналогии и дополнение предложений'],D:['Окуп түшүнүү','Чтение и понимание'],E:['Практикалык грамматика','Практическая грамматика']};
  const topicCode=value=>window.AGARTUU_CURRICULUM193?.canonical(value) || value;
  const topicTitle=(id,language)=> (language==='ru' && window.AGARTUU_TOPIC_TITLES_RU?.[id]) ||
    window.ORT_TOPICS?.find(row=>row.id===id)?.title;
  const officialCourses={ky:{A:6,B:6,analogy:5,completion:11,D:9,E:13},ru:{A:8,B:8,analogy:2,completion:10,D:3,E:12}};
  let catalog;
  function videos() {
    return catalog ||= fetch('/api/content16',{cache:'no-store'}).then(response=>response.ok?response.json():null)
      .then(data=>(data?.items || []).filter(item=>item.kind==='video' && item.videoEvidence?.verified===true &&
        /^https:\/\/(www\.youtube\.com\/watch\?v=[\w-]{11}|vimeo\.com\/\d{5,12})$/.test(item.url || ''))).catch(()=>[]);
  }

  async function exactVideo(root,topic,language) {
    const subjectTopic = typeof topic === 'string' && topic.startsWith('subject:');
    const id = subjectTopic ? topic : topicCode(topic);
    if (!subjectTopic && !topicTitle(id,language)) return;
    const found=(await videos()).find(item=>item.videoEvidence.topic===id && item.videoEvidence.language===language);
    if (!found || !root.isConnected) return;
    const link=document.createElement('a');
    link.href=found.url;
    link.textContent=found.title+' · '+found.videoEvidence.author+' · '+found.videoEvidence.source;
    link.rel='noopener noreferrer';
    root.replaceChildren(link);
  }

  function mountVideos(root,language) {
    root.querySelectorAll('[data-exam21-video]').forEach(node=>exactVideo(node,node.dataset.exam21Video,language));
  }

  function recommendations(rows,language) {
    const topics=new Map();
    for (const row of rows || []) {
      const section=row.section || row.sec || row.sectionId;
      if (!labels[section]) continue;
      const code=topicCode(row.topicId || row.topic);
      const id=topicTitle(code,language) ? code : 'section-'+section;
      const kind = row.kind || (['analogy','completion'].includes(code) ? code : null);
      const key = id === 'section-C' && kind ? id + ':' + kind : id;
      const item=topics.get(key) || {id,section,right:0,total:0,kind};
      item.right+=Number((row.choice ?? row.chosen)===row.answer);
      item.total++;
      topics.set(key,item);
    }
    const items=[...topics.values()];
    const compare=(a,b)=>a.right/a.total-b.right/b.total || b.total-a.total;
    return {
      strengths:items.filter(item=>item.total>=3 && item.right/item.total>=.75).sort((a,b)=>compare(b,a)).slice(0,3),
      weak:items.filter(item=>item.right<item.total).sort(compare).slice(0,3)
    };
  }
  function practiceLinks(item,language) {
    const title=topicTitle(item.id,language) || t(...labels[item.section]);
    const href='topics.html#'+encodeURIComponent(item.id);
    const course=officialCourses[language==='ru'?'ru':'ky'][item.section==='C'?item.kind:item.section];
    return `<article><h3>${esc(title)}</h3><p>${item.right} / ${item.total}</p><div class="ag16-actions">
      ${topicTitle(item.id,language) ? `<a href="${href}">${t('Теория','Теория')}</a>` : ''}
      <a href="${escapePractice(item,href)}">${t('Машыгуу','Практика')}</a>
      ${course ? `<a href="https://testing.kg/videolessons/${course}">${t('Бөлүмдүн видеокурсу · ЦООМО','Видеокурс по разделу · ЦООМО')}</a>` : ''}
    </div><div data-exam21-video="${esc(item.id)}"></div></article>`;
  }
  function escapePractice(item,href) {
    return item.id==='section-'+item.section ? 'ort-platform.html?mode=practice&section='+item.section+'#setup' : href+'/practice';
  }

  function mountDiagnostic(root,rows,language) {
    const {weak}=recommendations(rows,language);
    if (!weak.length) return;
    const panel=document.createElement('section');
    panel.className='exam21-topics';
    panel.innerHTML=`<h3>${t('Видеосабак жана машыгуу','Видеоуроки и практика')}</h3><div class="exam21-recommendations">${weak.map(item=>practiceLinks(item,language)).join('')}</div>`;
    root.append(panel);
    mountVideos(panel,language);
  }

  function report({score,maximum,correct,total,unanswered,elapsed,name,previous,target,breakdown,rows,language,hideSummary=false}) {
    const percent=total>0 && Number.isInteger(correct) ? Math.min(100,Math.max(0,Math.round(correct/total*100))) : null;
    const knownUnanswered=Number.isInteger(unanswered);
    const delta=Number.isFinite(previous) && Number.isFinite(score) ? score-previous : null;
    const gap=Number.isInteger(target) && maximum===245 && Number.isFinite(score) ? Math.max(0,target-score) : null;
    const metrics=[
      [t('Туура','Верно'),correct],[t('Туура эмес','Неверно'),knownUnanswered?total-correct-unanswered:null],
      [t('Жоопсуз','Без ответа'),unanswered],[t('Кеткен убакыт','Время'),Number.isInteger(elapsed)?clock(elapsed):null]
    ];
    const focus=recommendations(rows,language);
    const reviewMissing=(rows || []).filter(row=>(row.choice ?? row.chosen)!==row.answer &&
      !window.AGARTUU_EXPLANATION?.lookup(row,window.AGARTUU_AUTHORED_EXPLANATIONS) && !row.explanation?.trim()).length;
    return `${hideSummary?'':`<div class="exam21-result-card">
      <div class="exam21-result-score">${percent!==null?`<div class="exam21-ring" role="img" aria-label="${t('Туура жооптордун үлүшү','Доля верных ответов')} · ${percent}%">
        <svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="37"/>${percent?`<circle cx="44" cy="44" r="37" class="exam21-ring-fill" pathLength="100" stroke-dasharray="${percent} 100" transform="rotate(-90 44 44)"/>`:''}</svg><b>${percent}%</b></div>`:''}
        <div>${name?`<p>${esc(name)}</p>`:''}<strong class="pt-result">${esc(score)} / ${esc(maximum)}</strong>
        ${maximum===245?`<p>${t('AGARTUU машыгуу шкаласы','Тренировочная шкала AGARTUU')}</p>`:''}
        ${delta!==null?`<p>${t('Мурунку салыштырууга жарактуу тесттен айырма','Разница с предыдущим сопоставимым тестом')} · ${delta>0?'+':''}${delta}</p>`:''}
        ${gap!==null?`<p>${gap===0?t('Максатка жеттиңиз','Цель достигнута'):t('Максатка чейин','До цели')+' · '+gap}</p>`:''}</div></div>
      <dl class="exam21-metrics">${metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value ?? '—')}</dd></div>`).join('')}</dl></div>`}
      <section class="exam21-breakdown"><h2>${t('Бөлүмдөр боюнча','По разделам')}</h2><ul>${(breakdown || []).filter(row=>row.total>0).map(row=>{
        const code=row.section || row.id; return labels[code]?`<li><span>${t(...labels[code])}</span><progress max="${row.total}" value="${row.correct}" aria-label="${t(...labels[code])}"></progress><b>${row.correct} / ${row.total}</b>${Number.isInteger(row.elapsed)?`<small>${clock(row.elapsed)}</small>`:''}</li>`:'';
      }).join('')}</ul></section>
      ${focus.strengths.length?`<section class="exam21-topics"><h2>${t('Күчтүү темалар','Сильные темы')}</h2><ul>${focus.strengths.map(item=>`<li>${esc(topicTitle(item.id,language)||t(...labels[item.section]))} · ${item.right}/${item.total}</li>`).join('')}</ul></section>`:''}
      ${focus.weak.length?`<section class="exam21-topics"><h2>${t('Кайталоо планы','План повторения')}</h2><div class="exam21-recommendations">${focus.weak.map(item=>practiceLinks(item,language)).join('')}</div></section>`:''}
      ${reviewMissing?`<p class="exam21-audit">${t('Түшүндүрмөсү жетишпеген тапшырмалар','Задания без объяснения')} · ${reviewMissing}</p>`:''}`;
  }
  window.AGARTUU_EXAM21={report,clock,answerMark,mountVideos,exactVideo,mountDiagnostic};
})();
