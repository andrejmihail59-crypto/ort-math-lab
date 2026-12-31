/* Only records selected option numbers and foreground time. Never writes to the account or local storage. */
(() => {
  'use strict';
  function track(form, fields) {
    const rows=fields.map(()=>({ms:0,choices:[]}));
    const active=()=>!document.hidden&&!form.closest('[hidden]')&&form.isConnected;
    let current=-1, last=performance.now();
    function move(index){
      const now=performance.now();
      if(current>=0)rows[current].ms+=now-last;
      current=index;last=now;
    }
    // The subject test is one scrolling form. Credit the most central visible question
    // until the learner selects/focuses a different one or leaves the page.
    function inspect(){
      if(!active())return move(-1);
      let index=-1,distance=Infinity;
      fields.forEach((field,i)=>{
        const rect=field.getBoundingClientRect();
        if(rect.bottom<=0||rect.top>=innerHeight)return;
        const d=Math.abs((rect.top+rect.bottom-innerHeight)/2);
        if(d<distance){distance=d;index=i}
      });
      move(index);
    }
    const events=new AbortController(), options={signal:events.signal,passive:true};
    let frame;
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(inspect)};
    window.addEventListener('scroll',schedule,options);
    document.addEventListener('visibilitychange',inspect,options);
    const observer=new MutationObserver(inspect);
    observer.observe(form.closest('[role=tabpanel]')||form,{attributes:true,attributeFilter:['hidden']});
    fields.forEach((field,i)=>{
      field.addEventListener('focusin',()=>move(i),options);
      field.addEventListener('change',event=>{
        move(i);
        if(event.target.matches('input[type=radio]'))rows[i].choices.push(Number(event.target.value));
      },options);
    });
    schedule();
    return ()=>{move(-1);events.abort();observer.disconnect();cancelAnimationFrame(frame);return rows};
  }
  function timeline(review,rows,questions,t) {
    const wrapper=document.createElement('section');
    wrapper.className='replay23';
    const heading=document.createElement('h3'),caption=document.createElement('p'),nav=document.createElement('nav');
    heading.textContent=t('Тесттин жүрүшүн кайра көрүү','Ход теста');
    caption.textContent=t('Убакыт экрандагы суроого жараша болжол менен эсептелди.','Время на вопрос оценено по видимости и выбору ответа.');
    nav.ariaLabel=heading.textContent;
    const sequence=[];
    rows.forEach(({ms,choices},i)=>{
      const q=questions[i], selected=choices.at(-1), ok=selected===q[3];
      const button=document.createElement('button'),detail=review.children[i];
      const title=(i+1)+' · '+(selected==null?'—':ok?'✓':'×')+' · '+Math.round(ms/1000)+' '+t('с','с');
      button.type='button';button.className='ag16-btn';button.textContent=title;
      button.onclick=()=>{detail.open=true;detail.querySelector('summary').focus();detail.scrollIntoView({block:'center'})};
      const info=document.createElement('p');
      info.textContent=q[0]+' · '+title+' · '+(choices.length?choices.map(n=>q[2][n]).join(' → '):t('Жоопсуз','Пропущено'));
      detail.firstChild.after(info);sequence.push(button);
    });
    nav.append(...sequence);wrapper.append(heading,caption,nav);return wrapper;
  }
  window.AG23_REPLAY={track,timeline};
})();
