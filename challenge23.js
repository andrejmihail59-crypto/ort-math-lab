(async()=>{
  'use strict';
  const {account,t,tariffMessage}=window.AGARTUU16;
  const me=await account.catch(()=>null),round=document.getElementById('round'),issue=document.getElementById('issue');
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  function button(title,action){
    const b=el('button',title,'ag16-btn');b.type='button';
    b.onclick=async()=>{b.disabled=true;try{await action(b)}catch{issue.textContent=t('Кайра аракет кылыңыз.','Повторите попытку.')}finally{b.disabled=false}};
    return b;
  }
  if(!me?.profileId||me.role!=='student'||!me.verified){
    const link=el('a',t('Окуучу катары кирүү','Войти как ученик'),'ag16-btn');
    link.href='login14.html?role=student&next='+encodeURIComponent('/challenge23.html'+location.hash);
    round.append(link);return;
  }
  const invite=location.hash.slice(1),story=invite==='story';
  const kinds={math:'Математика',logic:'Логика',kyrgyz:'Кыргыз тили'};
  async function send(data){
    issue.textContent='';
    const response=await fetch('/api/account/challenge23',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,profileId:me.profileId})});
    const result=await response.json().catch(()=>({}));
    if(response.ok)return result;
    issue.textContent=result.code==='TARIFF_LIMIT'?tariffMessage(result.code):
      t('Чакырык жеткиликсиз. Шилтемени жана аккаунтту текшериңиз.','Вызов недоступен. Проверьте ссылку и аккаунт.');
    issue.scrollIntoView({block:'center'});
  }
  function choose(){
    round.replaceChildren(el('h2',t('Досуңду сына','Вызов другу')),
      el('p',t('Үч суроого жооп бериңиз. Кааласаңыз, упайыңызды атыңызсыз шилтеме аркылуу бөлүшүңүз.','Ответьте на три вопроса. По желанию поделитесь ссылкой на те же вопросы и свой счёт без имени.')));
    if(invite&&!story){
      round.append(button(t('Чакырыкты кабыл алуу','Принять вызов'),()=>start({invite})));
      const back=el('a',t('Жаңы чакырык','Новый вызов'),'ag16-btn');back.href='challenge23.html';round.append(back);
    }else for(const [kind,title] of Object.entries(kinds))round.append(button(title,()=>start({kind})));
  }
  let pending=false;
  async function start(params){
    if(pending)return;
    pending=true;
    let data;
    try{data=await send({action:'start',...params})}finally{pending=false}
    if(!data)return;
    const form=el('form');
    round.replaceChildren(el('h2',kinds[data.kind]),form);
    document.getElementById('stories').hidden=true;
    const fields=data.questions.map(({question,options},i)=>{
      const block=el('fieldset');block.append(el('legend',(i+1)+'. '+question));
      options.forEach((text,j)=>{
        const label=el('label'),input=el('input');
        Object.assign(input,{type:'radio',name:'q'+i,value:j});
        label.append(input,document.createTextNode(text));block.append(label);
      });
      form.append(block);return block;
    });
    const stop=window.AG23_REPLAY.track(form,fields);
    const finish=el('button',t('Аяктоо','Завершить'),'ag16-btn');form.append(finish);
    form.onsubmit=async e=>{
      e.preventDefault();
      const choices=new FormData(form),answers=fields.map((_,i)=>choices.has('q'+i)?Number(choices.get('q'+i)):null);
      if(answers.includes(null)&&!confirm(t('Жоопсуз суроолор калды. Аяктайсызбы?','Остались пропуски. Завершить?')))return;
      finish.disabled=true;fields.forEach(f=>f.disabled=true);
      try{
        const result=await send({action:'finish',id:data.id,answers});
        if(result)review(result,stop());
      }catch{issue.textContent=t('Кайра аракет кылыңыз.','Повторите попытку.')}
      finally{finish.disabled=false;fields.forEach(f=>f.disabled=false)}
    };
  }
  function review(result,trace){
    const details=el('div'),questions=result.questions.map(({question,options},i)=>{
      const {answer,explanation}=result.review[i],d=el('details');
      d.append(el('summary',(i+1)+'. '+question),el('p',t('Туура жооп · ','Верный ответ · ')+options[answer]),el('p',explanation));
      details.append(d);return [kinds[result.kind],question,options,answer];
    });
    round.replaceChildren(el('h2',kinds[result.kind]+' · '+result.correct+' / '+result.total));
    if(Number.isInteger(result.opponent))round.append(el('p',t('Досуңуздун упайы','Результат друга')+' · '+result.opponent+' / '+result.total));
    round.append(window.AG23_REPLAY.timeline(details,trace,questions,t),details);
    const share=button(t('Упай менен шилтеме түзүү','Создать ссылку со счётом'),async()=>{
      const data=await send({action:'share',id:result.id});
      if(!data)return;
      const link=el('input');link.readOnly=true;link.value=location.origin+'/challenge23.html#'+data.token;
      link.ariaLabel=t('Шилтеме','Ссылка');link.onclick=()=>link.select();
      share.replaceWith(el('p',t('7 күн · акыркы 20 шилтеме','7 дней · последние 20 ссылок')),link);
      link.select();
    });
    const again=el('a',t('Жаңы чакырык','Новый вызов'),'ag16-btn');again.href='challenge23.html';
    round.append(share,again);round.scrollIntoView();
  }
  choose();
  async function download(title){
    const canvas=el('canvas');canvas.width=1080;canvas.height=1920;
    const ctx=canvas.getContext('2d');
    const mountain=new Image(),logo=new Image();
    mountain.src='/artwork/journey23.webp';logo.src='/icons/agartuu-app22-192.png';
    await Promise.all([mountain.decode(),logo.decode(),document.fonts.ready]);
    ctx.drawImage(mountain,-420,0,1920,1920);
    const gradient=ctx.createLinearGradient(0,0,0,1920);
    gradient.addColorStop(0,'#041e35');gradient.addColorStop(.52,'#031f32a0');gradient.addColorStop(1,'#031e32');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1920);
    ctx.drawImage(logo,455,160,170,170);
    ctx.textAlign='center';
    const line=(text,y,size,color='#fff')=>{ctx.font='800 '+size+'px Manrope, sans-serif';ctx.fillStyle=color;ctx.fillText(text,540,y,930)};
    line('AGARTUU',431,72);line(t('Менин жетишкендигим','Моё достижение'),810,48,'#7cffdc');
    line(title,965,84);line('THE JOURNEY',1560,46,'#7cffdc');line(location.origin,1660,38);
    const a=el('a');a.href=canvas.toDataURL('image/png');a.download='agartuu-story.png';a.click();
  }
  const titles={'first-test':t('Биринчи тест','Первый тест'),'three-days':t('Үч активдүү күн','Три дня занятий'),'score-200':t('200 балл','Рубеж 200 баллов'),'first-daily':t('Биринчи күндүк тапшырма','Первое задание дня')};
  if(story){
    const block=document.getElementById('stories');
    try{
      const response=await fetch('/api/account/dashboard18',{cache:'no-store'});
      if(!response.ok)throw Error();
      const data=await response.json();
      block.hidden=false;block.append(el('h2','Instagram Stories · PNG 9:16'));
      for(const row of data.achievements)if(titles[row.id])block.append(button('↓ '+titles[row.id],()=>download(titles[row.id])));
      if(!data.achievements.length)block.append(el('p',t('Алгач тесттен өтүңүз.','Сначала пройдите тест.')));
      block.scrollIntoView({block:'center'});
    }catch{issue.textContent=t('Кайра аракет кылыңыз.','Повторите попытку.')}
  }
})();
