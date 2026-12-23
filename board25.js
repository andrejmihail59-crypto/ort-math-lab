/* Local, per-profile lesson files. Nothing is sent until the teacher starts a broadcast. */
(async()=>{
  'use strict';
  if(!socket)return;
  const host=document.body.classList.contains('nexus-host');
  let me,remote;
  const {t}=window.AGARTUU_I18N;
  const dialog=document.createElement('dialog');
  dialog.id='board25';
  dialog.setAttribute('aria-label','AGARTUU Smart Board');
  document.body.append(dialog);
  function add(parent,tag,text=''){
    const node=document.createElement(tag);
    node.textContent=text;parent.append(node);return node;
  }
  const header=add(dialog,'header');
  add(header,'strong','Smart Board');
  const tools=add(dialog,'nav'),grid=add(dialog,'div'),visual=add(grid,'section');
  grid.className='layout25';visual.className='lab23 embedded23';
  function svg(parent,tag,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    parent.append(node);return node;
  }
  const paper=svg(grid,'svg',{viewBox:'0 0 1000 660',role:'img','aria-label':t('Такта','Доска')});
  const message=add(dialog,'output');
  const btn=(parent,name,fn)=>{
    const b=add(parent,'button',name);b.type='button';b.onclick=fn;return b;
  };
  let model,epoch=0,items=[],redo=[],current,live=false,explore,locked,models,share,storage,pending,openBtn;
  const state=()=>({items,model:model?.snapshot()||null,explore:!!explore?.checked,locked:!!locked?.checked});
  async function showScene(data){
    const revision=++epoch;
    if(models)models.value=data?.id||'';
    if(!data||model?.snapshot().id!==data.id){
      model?.();model=null;visual.hidden=!data;
      if(data){
        await window.AG_SUBJECT_3D.ready();
        if(revision!==epoch)return;
        if(!window.AG23_MODELS.some(m=>m.id===data.id))return;
        model=window.AG_STUDIO.mount(visual,[data.id]);
      }
    }
    if(data?.values)model.restore(data);
  }
  visual.hidden=true;
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function draw({tool,points,color,text}){
    const group=svg(paper,'g',{stroke:color,fill:'none','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'});
    const [a,b]=points,[x,y]=a;
    if(tool==='ink'||tool==='line')svg(group,'polyline',{points:points.join(' ')});
    if(tool==='circle'){
      svg(group,'circle',{cx:x,cy:y,r:length(a,b)});svg(group,'circle',{cx:x,cy:y,r:2});
    }
    if(tool==='formula'){
      const field=svg(group,'foreignObject',{x,y:y-28,width:1000-x,height:115});
      const node=add(field,'div');node.style.color=color;
      try{window.katex.render(text,node,{output:'mathml',trust:false,maxSize:4,maxExpand:30})}catch{node.textContent=text}
    }
    if(tool==='angle'||tool==='ruler'){
      const r=length(a,b),deg=Math.atan2(b[1]-y,b[0]-x)*180/Math.PI;
      group.setAttribute('transform','translate('+a+') rotate('+deg+')');
      group.setAttribute('stroke-width',2);
      svg(group,'path',{d:tool==='angle'?'M '+(-r)+' 0 A '+r+' '+r+' 0 0 1 '+r+' 0 Z':'M0 0 H'+r+' v-46 H0 Z',fill:color,'fill-opacity':.09});
      for(let i=0;i<=(tool==='angle'?36:Math.floor(r/10));i++){
        const arc=tool==='angle',major=i%(arc?6:5)===0;
        const tick=svg(group,'g',{transform:arc?'rotate('+(-5*i)+') translate('+r+' 0) rotate(-90)':'translate('+(i*10)+' 0)'});
        svg(tick,'path',{d:'M0 0 v'+(major?-16:-8)});
        if(major)svg(tick,'text',{x:0,y:-22,fill:color,stroke:'none','text-anchor':'middle','font-size':17}).textContent=arc?i*5+'°':i*10;
      }
    }
    return group;
  }
  function repaint(){paper.replaceChildren();items.forEach(draw)}
  // A temporary pointer is transmitted with the live lesson only. It
  // never consumes a stroke or becomes part of a saved worksheet.
  let laser,expiry;
  function illuminate(point){
    clearTimeout(expiry);
    grid.querySelector('.pointer26')?.remove();
    laser=point;
    if(!point)return;
    const dot=svg(paper,'g',{class:'pointer26','pointer-events':'none'});
    for(const [r,opacity] of [[24,.22],[14,.5],[8,1]]){
      svg(dot,'circle',{cx:point[0],cy:point[1],r,fill:r===8?'white':'#ff4565',opacity});
    }
    expiry=setTimeout(()=>illuminate(null),1100);
  }
  function changed(){
    if(!live||pending)return;
    pending=setTimeout(()=>{
      pending=0;
      if(live)send(laser?{...state(),laser}:state());
    },200);
  }
  function send(board){
    if(!socket.connected)return;
    socket.timeout(5000).emit('host:lesson25',{code:room.code,board},(err,ok)=>{
      if(err||!ok)message.textContent=t('Берүү ырасталган жок','Передача не подтверждена');
      else message.textContent=board?'Live · '+room.code:'';
    });
  }
  function sharing(active){
    live=active;
    share.textContent=active?t('Берүүнү токтотуу','Завершить показ'):t('Класска көрсөтүү','Показать классу');
    share.setAttribute('aria-pressed',active);
  }
  async function display(board){
    items=board.items;redo=[];repaint();illuminate(board.laser);
    if(host){
      explore.checked=board.explore;locked.checked=board.locked;
    }else visual.inert=!board.explore;
    await showScene(board.model);
  }
  function stop(){
    clearTimeout(pending);pending=0;
    if(host&&share)sharing(false);
    remote=null;if(dialog.open)dialog.close();
    if(openBtn&&!host)openBtn.hidden=true;
  }
  socket.on('game:started',stop);
  socket.on('question:new',stop);
  socket.on('player:kicked',stop);
  socket.on('lesson25',board=>{
    if(!board)return stop();
    if(host&&!share){remote=board;return}
    if(host){sharing(true);if(!models.options[1])catalogue()}
    else {
      if(!remote)dialog.showModal();
      openBtn.hidden=false;remote=board;
      if(!dialog.open)return;
    }
    if(host&&!dialog.open)dialog.showModal();
    display(board);
  });
  btn(header,'⛶',()=>document.fullscreenElement?document.exitFullscreen():dialog.parentElement.requestFullscreen?.().catch(()=>{}));
  if(!host){
    tools.hidden=true;
    openBtn=btn(document.querySelector('.mp-top'),'Smart Board',()=>{dialog.showModal();display(remote)});
    openBtn.hidden=true;
    btn(header,'×',()=>dialog.close());
    dialog.onclose=()=>{epoch++;model?.();model=null};
    return;
  }
  try{me=await (await fetch('/api/account/me',{cache:'no-store'})).json()}catch{return}
  if(!me.profileId||!['teacher','admin'].includes(me.role))return;
  storage='ag25.board.'+me.profileId;
  let stored=null,draft=null;
  try{stored=JSON.parse(localStorage.getItem(storage))}catch{}
  function save(){
    stored=state();
    try{
      localStorage.setItem(storage,JSON.stringify(stored));
      message.textContent=t('Бул түзмөктө сакталды','Урок сохранён на этом устройстве');
    }catch{message.textContent=t('Сакталган жок','Не удалось сохранить')}
  }
  async function open(){
    if(dialog.open)return;
    dialog.showModal();
    if(draft||stored)await display(draft||stored);
  }
  openBtn=btn(document.querySelector('.nexus-top-actions'),'Smart Board',open);
  openBtn.className='btn alt';
  btn(header,t('Проектор','Проектор'),()=>dialog.classList.toggle('project25'));
  btn(header,t('Сактоо','Сохранить'),save);
  btn(header,t('Ачуу','Открыть'),async()=>{if(stored){await display(stored);changed()}});
  share=btn(header,'',()=>{
    if(!room.code||!document.querySelector('#s-lobby').getClientRects().length){
      message.textContent=t('Адегенде QR таймаш түзүңүз','Сначала создайте QR-турнир по теме');return;
    }
    sharing(!live);
    if(live)changed();else setTimeout(()=>{if(!live)send(null)},180);
  });
  sharing(false);
  btn(header,'×',()=>dialog.close());
  dialog.onclose=()=>{
    draft=state();
    epoch++;model?.();model=null;
    if(live){sharing(false);setTimeout(()=>{if(!live)send(null)},200)}
  };
  const tool=add(tools,'select');
  for(const [id,ky,ru] of [['ink','Калем','Перо'],['laser','Лазердик көрсөткүч','Лазерная указка'],['line','Кесинди','Отрезок'],['circle','Циркуль','Циркуль'],['ruler','Сызгыч','Линейка'],['angle','Транспортир','Транспортир'],['formula','Формула','Формула']])tool.add(new Option(t(ky,ru),id));
  const color=add(tools,'select');
  for(const [c,ky,ru] of [['#8af5dd','Жалбыз','Мята'],['#ffc265','Алтын','Золото'],['#fbfdff','Ак','Белый'],['#ff8292','Кызыл','Красный']])color.add(new Option(t(ky,ru),c));
  const formula=add(tools,'input');
  formula.placeholder='x^2+y^2=r^2';formula.maxLength=100;formula.hidden=true;
  tool.onchange=()=>formula.hidden=tool.value!=='formula';
  btn(tools,'↶',()=>{if(items.length){redo.push([items.pop()]);repaint();changed()}}).title=t('Артка','Отменить');
  btn(tools,'↷',()=>{if(redo.length){items.push(...redo.pop());repaint();changed()}}).title=t('Кайталоо','Повторить');
  btn(tools,t('Тазалоо','Очистить'),()=>{if(items.length){redo.push(items);items=[];repaint();changed()}});
  models=add(tools,'select');
  models.add(new Option(t('Модель кошуу · 3D','Добавить 3D'),''));
  const ids=new Set(Object.values(window.AG_SUBJECT_3D.topics).flatMap(list=>Object.values(list).flatMap(v=>v.split(' '))));
  models.onchange=async()=>{await showScene(models.value?{id:models.value}:null);changed()};
  for(const type of ['input','click','pointerup','keyup','wheel'])visual.addEventListener(type,changed);
  function toggle(title){
    const label=add(tools,'label'),input=add(label,'input');input.type='checkbox';input.onchange=changed;label.append(title);return input;
  }
  explore=toggle(t('Өз алдынча изилдөө','Разрешить исследование'));
  locked=toggle(t('Кирүүнү жабуу','Закрыть вход'));
  function point(e){
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(paper.getScreenCTM().inverse());
    return [Math.max(0,Math.min(1000,Math.round(x))),Math.max(0,Math.min(660,Math.round(y)))];
  }
  paper.onpointerdown=e=>{
    if(current)return;
    if(tool.value==='laser'){
      current={id:e.pointerId,temporary:true};paper.setPointerCapture(e.pointerId);
      illuminate(point(e));changed();return;
    }
    const count=items.reduce((n,i)=>n+i.points.length,0);
    if(items.length>=150||count>=2999){message.textContent=t('Такта толду','Доска заполнена');return}
    const p=point(e);
    const item={tool:tool.value,color:color.value,points:[p,p]};
    if(item.tool==='formula'){
      if(!formula.value.trim()||/[\\<>]/.test(formula.value)){formula.focus();return}
      item.text=formula.value;
    }
    current={id:e.pointerId,item,node:draw(item),left:2998-count};
    paper.setPointerCapture(e.pointerId);
  };
  paper.onpointermove=e=>{
    if(current?.id!==e.pointerId)return;
    if(current.temporary){illuminate(point(e));changed();return}
    const {item,node}=current,p=point(e);
    if(item.tool==='formula')return;
    if(item.tool==='ink'){
      if(!current.left||length(item.points.at(-1),p)<3)return;
      current.left--;item.points.push(p);
    }else item.points[1]=p;
    node.remove();current.node=draw(item);
  };
  paper.onlostpointercapture=e=>{
    if(current?.id!==e.pointerId)return;
    if(current.temporary){current=null;return}
    items.push(current.item);redo=[];current=null;changed();
  };
  async function catalogue(){
    if(models.options[1])return;
    await window.AG_SUBJECT_3D.ready();
    if(models.options[1])return;
    for(const m of window.AG23_MODELS)if(ids.has(m.id))models.add(new Option(t(...m.title),m.id));
    if(remote){sharing(true);await display(remote);remote=null}
  }
  openBtn.addEventListener('click',catalogue,{once:true});
  if(location.hash==='#board'||remote){openBtn.click()}
})();
