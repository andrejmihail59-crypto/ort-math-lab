/* Shared room presentation settings and NEXUS screen effects. */
(() => {
  'use strict';
  const themes = {
    quantum: 'QUANTUM', aurora: 'AURORA', crystal: 'CRYSTAL',
    royal: 'ROYAL', nature: 'NATURE', minimal: 'MINIMAL'
  };
  const theme = value => typeof value === 'string' && Object.hasOwn(themes, value) ? value : 'quantum';
  if (typeof module === 'object' && module.exports) {
    module.exports = { theme };
    return;
  }

  const body = document.body;
  const q = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let activeTheme = 'quantum';
  function setTheme(value) {
    activeTheme = theme(value);
    body.dataset.theme = activeTheme;
    document.querySelectorAll('[data-theme-name]').forEach(node => { node.textContent = themes[activeTheme]; });
    document.querySelectorAll('[data-theme-choice]').forEach(node =>
      node.setAttribute('aria-pressed', String(node.dataset.themeChoice === activeTheme)));
  }

  function motion() {
    return !reduced.matches && activeTheme !== 'minimal' && !body.classList.contains('live-lite');
  }
  function quality(value) {
    const weak = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 5 ||
      navigator.deviceMemory && navigator.deviceMemory < 4;
    body.classList.toggle('live-lite', value === 'lite' || value === 'auto' && !!weak);
    if(!motion())cancelShow?.();
  }
  function show(id) {
    if(id!=='s-q')window.AG_SUBJECT_3D?.close();
    if(id!=='s-end' && cancelShow){cancelShow();cancelShow=null}
    body.dataset.screen = id.slice(2);
    window.scrollTo(0,0);
    document.querySelectorAll('.screen').forEach(screen => screen.classList.toggle('on', screen.id === id));
    if (id === 's-q') q('#qText').focus({ preventScroll: true });
  }
  function timer(ms, seconds, paused = false) {
    const ring = q('#qTimer');
    const time = Math.max(0, Math.ceil(ms / 1000));
    ring.textContent = time;
    ring.parentElement.style.setProperty('--remaining', Math.min(1, Math.max(0, ms / (seconds * 1000))));
    ring.parentElement.classList.toggle('last', time <= 5 && !paused);
    q('#timerStatus').textContent = paused ? t('Тыныгуу','Пауза') : t('Секунд','Секунд');
  }
  function route(index, total, leaders=[]) {
    const strip=q('#leaders24');
    strip.hidden=!leaders.length;
    strip.replaceChildren(...leaders.map(({rank,name,score})=>{
      const entry=document.createElement('span');
      entry.textContent='#'+rank+'  '+name+'  ·  '+score;
      return entry;
    }));
    const node = q('#qRoute');
    const points = Array.from({ length: total }, (_, i) => {
      const point = document.createElement('span');
      point.className = i + 1 < index ? 'visited' : i + 1 === index ? 'current' : '';
      return point;
    });
    node.replaceChildren(...points);
    node.setAttribute('aria-label', t('Суроо ','Вопрос ') + index + ' / ' + total);
  }

  function portal(data, label) {
    const ends = data.countdownUntil ?? Date.now() + data.countdown * 1000;
    const offset = (data.serverNow ?? Date.now()) - Date.now();
    let frame;
    const tick = () => {
      const left = Math.ceil((ends - Date.now() - offset) / 1000);
      label.textContent = left > 0 ? String(left) : '';
      body.classList.toggle('nexus-launch', left > 0 && body.dataset.screen !== 'q');
      if (left > 0 && ['lobby', 'wait'].includes(body.dataset.screen)) frame = setTimeout(tick, 100);
    };
    tick();
    return () => {
      clearTimeout(frame);
      body.classList.remove('nexus-launch');
      label.textContent = '';
    };
  }

  // Only the server-approved stage name may be projected.
  const t = (ky,ru)=>document.documentElement.lang==='ru'?ru:ky;
  function avatar(seat) {
    const badge=document.createElement('span');
    badge.className='nexus-avatar';
    badge.textContent=String(seat).padStart(2,'0');
    return badge;
  }
  function avatars(node,players) {
    node.replaceChildren(...players.map((player,i)=>{
      const chip=document.createElement('span');
      const seat=player.seat??i+1;
      chip.append(avatar(seat),document.createTextNode(player.displayName || t('Катышуучу ','Участник ')+seat));
      return chip;
    }));
  }

  function count(node, value) {
    if (node.textContent === String(value)) return;
    node.textContent = value;
    if (motion()) node.animate?.([{ transform: 'translateY(7px)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 330 });
  }

  let cancelShow;
  function animateStage(node) {
    cancelShow?.();
    const sound=window.AGARTUU_SOUND;
    const cue=q('#cue24'), skip=q('#skip24');
    const winners=[...node.querySelectorAll('.pod')].reverse();
    const timers=[];
    const schedule=(ms,fn)=>timers.push(setTimeout(fn,ms));
    const sparks=document.createElement('div');
    const finish=()=>{
      timers.forEach(clearTimeout);
      node.classList.remove('performing');
      winners.forEach(p=>p.classList.add('awarded'));
      cue.textContent='';
      skip.hidden=true;
      sparks.remove();
      sound?.scene(null);
      sound?.silence();
      body.classList.remove('awarding');
    };
    cancelShow=finish;
    if(!motion() || !winners.length){ finish();return 0; }
    body.classList.add('awarding');
    node.classList.add('performing');
    skip.hidden=false;
    skip.onclick=finish;
    winners.forEach(p=>p.classList.remove('awarded'));
    sparks.className='live-confetti';
    sparks.setAttribute('aria-hidden','true');
    const last=3000+1450*(winners.length-1);
    for(let i=0;i<72;i++){
      const piece=document.createElement('span');
      piece.style.setProperty('--x',(i*37%100)+'%');
      piece.style.setProperty('--delay',(last+i*21)+'ms');
      piece.style.setProperty('--turn',((i%2?1:-1)*(210+i*9))+'deg');
      sparks.append(piece);
    }
    node.append(sparks);
    sound?.scene('anthem');
    sound?.effect('countdown');
    cue.textContent='3';
    for(let i=1;i<=2;i++)schedule(i*1000,()=>cue.textContent=String(3-i));
    winners.forEach((pod,i)=>schedule(3000+i*1450,()=>{
      const rank=pod.dataset.rank;
      cue.textContent=rank+t('-орун',' место');
      pod.classList.add('awarded');
      sound?.effect(rank==='1'?'finale':'ranking');
    }));
    schedule(last+650,()=>body.classList.remove('awarding'));
    schedule(last+4400,finish);
    return last+650;
  }
  reduced.addEventListener?.('change',()=>{if(reduced.matches)cancelShow?.()});
  function renderQuestion(question, canAnswer) {
    window.AGARTUU_MATH.text(q('#qText'), question.question);
    q('#qText').classList.toggle('long24',question.question.length>115);
    const passage = q('#qPassage');
    passage.textContent = question.passage ? [question.passageTitle, question.passage].filter(Boolean).join('\n') : '';
    passage.classList.toggle('hide', !question.passage);
    const diagram = q('#qDiagram');
    window.AG_SUBJECT_3D?.close();
    diagram.innerHTML = question.diagram || '';
    if(question.model)window.AG_SUBJECT_3D?.qr(diagram,question.model);
    if (question.image) {
      const image = new Image();
      image.alt = 'Суроонун тиркелген сүрөтү';
      image.className = 'live-question-image';
      image.src = question.image;
      diagram.append(image);
    }
    q('#qOpts').replaceChildren(...question.options.map((value, index) => {
      const option = document.createElement(canAnswer ? 'button' : 'div');
      option.className = canAnswer ? 'opt tap' : 'opt';
      if (canAnswer) option.type = 'button';
      option.dataset.i = String(index);
      const number = document.createElement('span');
      const label = document.createElement('span');
      number.className = 'sh';
      number.textContent = String(index + 1).padStart(2, '0');
      label.className = 'option-label';
      window.AGARTUU_MATH.text(label, value);
      option.append(number, label);
      return option;
    }));
  }

  function podium(board,total) {
    const node = q('#podium');
    node.replaceChildren(...board.filter(player => player.rank <= 3).map(player => {
      const card = document.createElement('div');
      const rank = document.createElement('div');
      const name = document.createElement('span');
      const score = document.createElement('span');
      card.className = 'pod p' + player.rank;
      card.dataset.rank=String(player.rank);
      rank.className = 'nexus-award';
      rank.textContent = String(player.rank).padStart(2, '0');
      name.className = 'nm';
      name.textContent = player.stageName ?? player.name;
      score.className = 'sc';
      score.textContent = player.score + t(' упай',' баллов');
      const result=document.createElement('small');
      result.textContent=player.correct+' / '+total+t(' туура',' верно');
      card.append(rank, name, score, result);
      return card;
    }));
  }

  function download(blob, name) {
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 30_000);
  }
  setTheme('quantum');
  window.AGARTUU_NEXUS = { setTheme, quality, motion, show, timer, route, portal, avatar, avatars, count, animateStage, renderQuestion, podium, download };
})();
