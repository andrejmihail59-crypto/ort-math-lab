(() => {
  'use strict';

  const {t} = window.AGARTUU_I18N;
  const bank = window.AGARTUU_SCHOOL22;
  const panel = document.getElementById('schoolPractice');
  const tabs = document.querySelectorAll('[data-track]');
  const key = localId=> 'agartuu-school22:'+localId;
  let track = location.hash==='#olympiad'?'olympiad':'school';
  const levels = {school:1,olympiad:1};
  let profileId = '', exercise = null;

  const label = value=>Array.isArray(value)?t(...value):value;
  function append(parent,tag,value,klass) {
    const node = document.createElement(tag);
    if (value!==undefined) node.textContent = value;
    if (klass) node.className = klass;
    parent.append(node);
    return node;
  }

  function saved() {
    try { return JSON.parse(localStorage.getItem(key(profileId)) || '{}'); }
    catch { return {}; }
  }

  function remember(points, maximum) {
    const previous = saved(), id = track+'-'+levels[track];
    previous[id] = {points:Math.max(previous[id]?.points || 0,points),maximum};
    try { localStorage.setItem(key(profileId),JSON.stringify(previous)); } catch {}
  }

  function aiLink(row) {
    const anchor = document.createElement('a');
    anchor.className = 'ag16-btn ag16-plain';
    anchor.href = '/ai20.html?draft=school';
    anchor.textContent = t('AI жардамчысынан ишарат суроо','Попросить подсказку у AI');
    anchor.onclick = () => {
      if (!profileId) return;
      const message = t('Бул тапшырманы кантип баштасам болот? Даяр жооп айтпа. ',
        'Подскажи, с чего начать решение. Не сообщай готовый ответ. ') + label(row.prompt);
      try { sessionStorage.setItem('ag22-school-ai',JSON.stringify({profileId,at:Date.now(),message})); } catch {}
    };
    return anchor;
  }

  function draw() {
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.track===track));
    panel.replaceChildren();
    const form = append(panel,'form',undefined,'ag16-form');
    const level = append(append(form,'label',track==='school'?t('Класс','Класс'):t('Деңгээл','Уровень')),'select');
    const labels = track==='school' ? Array.from({length:11},(_,index)=>String(index+1)) :
      [t('Баштапкы','Начальный'),t('Орто','Средний'),t('Жогорку','Продвинутый')];
    labels.forEach((value,index)=>level.add(new Option(value,index+1)));
    level.value = levels[track];
    level.onchange = () => { levels[track] = Number(level.value); exercise = null; draw(); };
    const rows = bank[track].filter(row=>row.level===levels[track]);
    const best = saved()[track+'-'+levels[track]];
    if (best) append(panel,'p',t('Мыкты жыйынтык','Лучший результат')+' · '+best.points+'/'+best.maximum);
    const status = append(panel,'p');
    status.setAttribute('role','status');
    if (!exercise) {
      const start = append(panel,'button',t('Баштоо','Начать'),'ag16-btn');
      start.type = 'button';
      start.onclick = async () => {
        start.disabled = level.disabled = true;
        try {
          await window.AGARTUU16.reservePractice('practice',rows.length);
          if (!start.isConnected) return;
          exercise = {choices:Array(rows.length).fill(null),finished:false};
          draw();
        } catch (error) { status.textContent = error.message; }
        finally { start.disabled = level.disabled = false; }
      };
      return;
    }
    const quiz = append(panel,'form');
    rows.forEach((row,index)=>{
      const box = append(quiz,'fieldset');
      append(box,'legend',label(row.topic));
      append(box,'p',label(row.prompt));
      for (const [choice,text] of row.options.entries()) {
        const option = append(box,'label',undefined,'ag-school-choice');
        const radio = append(option,'input');
        radio.type = 'radio';
        radio.name = 'q'+index;
        radio.disabled = exercise.finished;
        radio.checked = exercise.choices[index]===choice;
        radio.onchange = () => { exercise.choices[index] = choice; };
        append(option,'span',label(text));
      }
      if (exercise.finished) {
        append(box,'p',t('Туура жооп','Правильный ответ')+' · '+label(row.options[row.answer]));
        append(box,'p',label(row.solution));
      }
      if (profileId) box.append(aiLink(row));
    });
    if (!exercise.finished) {
      append(quiz,'button',t('Жоопторду текшерүү','Проверить ответы'),'ag16-btn');
      quiz.onsubmit = event => {
        event.preventDefault();
        if (exercise.choices.some(choice=>choice===null)) {
          status.textContent = t('Ар бир суроого жооп бериңиз.','Ответьте на все вопросы.');
          return;
        }
        exercise.finished = true;
        remember(rows.filter((row,i)=>exercise.choices[i]===row.answer).length,rows.length);
        draw();
      };
    } else {
      const again = append(quiz,'button',t('Кайра машыгуу','Повторить тренировку'),'ag16-btn ag16-plain');
      again.type = 'button';
      again.onclick = () => { exercise = null; draw(); };
    }
  }
  for (const tab of tabs) tab.onclick = () => {
    track = tab.dataset.track;
    history.replaceState(null,'',track==='olympiad'?'#olympiad':'#school');
    exercise = null;
    draw();
  };
  window.addEventListener('ag:language',draw);
  window.AGARTUU16.account.then(account=>{profileId=account.profileId || '';draw();}).catch(draw);
})();
