(() => {
  'use strict';
  const {t,date}=window.AGARTUU_I18N;
  const api='/api/account/achievements21';
  const make=(tag,text)=>{const node=document.createElement(tag); if(text) node.textContent=text; return node;};
  const button=(label)=>{const node=make('button',label);node.type='button';node.className='ag16-btn ag16-plain';return node;};
  const verifyURL=id=>new URL('/achievement21.html?id='+encodeURIComponent(id),location.origin).href;
  function action(label,url) { const link=make('a',label);link.className='ag16-btn ag16-plain';link.href=url;return link; }

  function show(row,trigger) {
    const dialog=make('dialog'); dialog.className='achievement21-dialog';
    const heading=make('h2',t('Жетишкендик сертификаты','Сертификат достижения')+' · '+row.level);
    heading.id='achievement21-title'; dialog.setAttribute('aria-labelledby',heading.id);
    const close=button(t('Жабуу','Закрыть'));
    close.onclick=()=>dialog.close();
    const header=make('header');header.append(heading,close);
    const image=make('img');image.alt=heading.textContent;
    const privateName=make('input');privateName.type='checkbox';
    const privacy=make('label');privacy.append(privateName,make('span',t('Аты-жөнүмдү жашыруу','Скрыть имя и фамилию')));
    const pdf=action('PDF','#'),png=action('PNG','#'),story=action('Instagram Stories · 9:16','#');
    const verification=action(t('Аныктыгын текшерүү','Проверить подлинность'),verifyURL(row.id));
    const whatsapp=action(t('WhatsApp аркылуу бөлүшүү','Поделиться в WhatsApp'),
      'https://wa.me/?text='+encodeURIComponent(t('AGARTUU сертификатын текшерүү','Проверка сертификата AGARTUU')+' '+verifyURL(row.id)));
    whatsapp.target='_blank'; whatsapp.rel='noopener noreferrer';
    const animation=button(t('Анимацияны өчүрүү','Отключить анимацию'));
    let noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {noMotion ||= localStorage.getItem('agartuu21_certificate_motion')==='off';} catch {}
    if (!noMotion) dialog.classList.add('achievement21-motion');
    animation.hidden=noMotion;
    animation.onclick=()=>{
      dialog.classList.remove('achievement21-motion');animation.hidden=true;
      try{localStorage.setItem('agartuu21_certificate_motion','off');}catch{}
    };
    const error=make('p');error.setAttribute('role','status');
    image.onerror=()=>{error.textContent=t('Сертификат ачылган жок. Кайра аракет кылыңыз.','Сертификат не загрузился. Попробуйте ещё раз.');};
    function update() {
      const params='&lang='+document.documentElement.lang+'&anonymous='+Number(privateName.checked);
      const path=api+'/'+encodeURIComponent(row.id)+'?format=';
      error.textContent='';image.src=path+'svg'+params;pdf.href=path+'pdf'+params;png.href=path+'png'+params;story.href=path+'story'+params;
    }
    privateName.onchange=update;
    const controls=make('div');controls.className='ag16-actions';controls.append(pdf,png,story,verification,whatsapp,animation);
    dialog.append(header,image,error,privacy,controls);document.body.append(dialog);
    dialog.addEventListener('close',()=>{dialog.remove();if(trigger?.isConnected)trigger.focus();},{once:true});
    update();dialog.showModal();
  }

  const history=document.querySelector('[data-achievement-history]');
  if (history) {
    const listing=make('div'), status=make('p'); status.setAttribute('role','status');
    const load=button(t('Сертификаттарды көрүү','Показать сертификаты'));
    let offset=0;
    load.onclick=async()=>{
      load.disabled=true;
      try {
        const response=await fetch(api+'?offset='+offset,{cache:'no-store'});
        if (!response.ok) throw Error('Cannot open achievements');
        const {items,more}=await response.json();
        for (const item of items) {
          const open=button(item.level+' · '+date(item.date));
          open.onclick=()=>show(item,open);listing.append(open);
        }
        offset+=items.length;load.hidden=!more;load.textContent=t('Дагы көрсөтүү','Показать ещё');
        if (!offset) status.textContent=t('Сертификаттар азырынча жок.','Сертификатов пока нет.');
      } catch { status.textContent=t('Сертификаттар жеткиликсиз.','Сертификаты сейчас недоступны.'); }
      finally {load.disabled=false;}
    };
    history.append(listing,status,load);
  }
  const verification=document.querySelector('[data-achievement-verify]');
  if (verification) {
    const id=new URLSearchParams(location.search).get('id');
    fetch('/api/achievements21/verify?id='+encodeURIComponent(id || ''),{cache:'no-store'})
      .then(response=>{
        if (!response.ok && response.status!==404) throw Error('Cannot verify');
        return response.json();
      }).then(({valid})=>verification.textContent=valid?t('AGARTUU сертификаты ырасталды.','Сертификат AGARTUU подтверждён.'):
        t('Сертификат табылган жок.','Сертификат не найден.'))
      .catch(()=>verification.textContent=t('Текшерүү убактылуу жеткиликсиз.','Проверка временно недоступна.'));
  }
  window.AGARTUU_ACHIEVEMENT21={show};
})();
