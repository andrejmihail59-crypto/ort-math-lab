(function (global) {
  'use strict';

  const ranks = [
    { floor:0, ky:'Изденүүчү',ru:'Исследователь', tint:'#b7d9fe', ink:'#23508b',mark:'I' },
    { floor:50,ky:'Тапкыч',ru:'Знаток', tint:'#bdebdc', ink:'#126754',mark:'II' },
    { floor:75,ky:'Билим чемпиону',ru:'Чемпион знаний', tint:'#ffdf9b', ink:'#8d5911',mark:'III' },
    { floor:90,ky:'Гений',ru:'Гений', tint:'#e5d1ff', ink:'#65439a',mark:'IV' }
  ];
  const labels = {
    ky: { title:'Ыкчам тесттин жыйынтыгы',student:'Окуучу',correct:'Туура жооп',record:'Жеке рекорд',
      first:'Алгачкы жыйынтык',growth:'Мурунку окшош тесттен',series:'Катар туура жооп',goal:'Кийинки максат',
      repeat:'Катасыз жыйынтыкты кайталаңыз',next:'туура жооп',personalBest:'Жаңы жеке рекорд',
      motivation:['Ар бир аракет — алдыга кадам.','Бүгүнкү аракет эртең ишеним берет.','Ыргагыңызды сактаңыз.','Тактыгыңызды кийинки тестте да сактаңыз.'],
      secret:'Жашыруун жетишкендиктер',unlocked:'Жаңы ачылды',png:'PNG жүктөө',story:'Instagram Stories · 9:16',
      exam:'Толук сынамык ОРТ',error:'Сүрөттү даярдоо мүмкүн болгон жок.' },
    ru: { title:'Результат короткого теста',student:'Ученик',correct:'Верные ответы',record:'Личный рекорд',
      first:'Первый результат',growth:'К предыдущему сопоставимому тесту',series:'Верных ответов подряд',goal:'Следующая цель',
      repeat:'Повторить результат без ошибок',next:'верных ответов',personalBest:'Новый личный рекорд',
      motivation:['Каждая попытка помогает продвинуться.','Практика сегодня добавляет уверенности завтра.','Сохраняйте свой темп.','Сохраните эту точность в следующем тесте.'],
      secret:'Скрытые достижения',unlocked:'Только что открыто',png:'Скачать PNG',story:'Instagram Stories · 9:16',
      exam:'Полный пробный ОРТ',error:'Не удалось подготовить изображение.' }
  };
  const achievements = [
    { id:'perfect',ky:'Тактык чебери',ru:'Мастер точности', earned:row=>row.total>=5 && row.correct===row.total },
    { id:'five-in-row',ky:'Бешөө катары менен',ru:'Пять подряд', earned:row=>longest(row)>=5 },
    { id:'breakthrough',ky:'Ири кадам',ru:'Большой шаг', earned:(row,previous)=>previous && row.correct-previous.correct>=2 },
    { id:'focus',ky:'Туруктуу аракет',ru:'Стабильный темп', earned:(row,_previous,comparable)=>
      row.total>=5 && row.correct/row.total>=.8 && comparable.length>=2 &&
      comparable.slice(-2).every(test=>test.correct/test.total>=.8) }
  ];
  const short = row => ['quick','short-exam'].includes(row?.mode);
  const valid = row => short(row) && Number.isInteger(row.total) && row.total>0 && Number.isInteger(row.correct) &&
    row.correct>=0 && row.correct<=row.total && Number.isInteger(row.score) &&
    Number.isInteger(row.maxScore) && row.maxScore>0 && row.score>=0 && row.score<=row.maxScore;
  const time = row => Date.parse(row.completedAt || '');
  const order = (a,b) => time(a)-time(b) || String(a.id).localeCompare(String(b.id));
  const shape = row => Array.isArray(row.breakdown) ? row.breakdown.filter(part=>part.total>0)
    .map(part=>part.id+':'+part.total).sort().join('|') : '';
  const comparable = (a,b) => Boolean(shape(a) && a.language && a.shortLevel &&
    b.mode===a.mode && b.language===a.language && b.shortLevel===a.shortLevel &&
    b.total===a.total && b.maxScore===a.maxScore && shape(a)===shape(b));

  function longest(row) {
    if (Array.isArray(row.items) && row.items.length===row.total) {
      let run=0, best=0;
      for (const item of row.items) {
        run=Number.isInteger(item.chosen) && item.chosen===item.answer ? run+1 : 0;
        best=Math.max(best,run);
      }
      return best;
    }
    return Number.isInteger(row.shortStreak) && row.shortStreak>=0 && row.shortStreak<=row.correct ? row.shortStreak : null;
  }

  function calculate(row, history) {
    if (!valid(row)) return null;
    const seen = new Map();
    for (const item of history || []) if (valid(item) && item.id!==row.id &&
      Number.isFinite(time(row)) && Number.isFinite(time(item)) && order(item,row)<0)
      seen.set(String(item.id),item);
    const prior=[...seen.values()].sort(order);
    const priorComparable=prior.filter(item=>comparable(row,item));
    const previous=priorComparable.at(-1);
    const previousBest=priorComparable.reduce((best,item)=>Math.max(best,item.score),-1);
    const percent=Math.floor(row.correct*100/row.total);
    const rank=ranks.findLast(item=>percent>=item.floor);
    const unlocked=new Map();
    const earlier=[];
    for (const item of [...prior,row]) {
      const peers=earlier.filter(other=>comparable(item,other));
      for (const achievement of achievements) if (!unlocked.has(achievement.id) && achievement.earned(item,peers.at(-1),peers))
        unlocked.set(achievement.id,{...achievement,new:item.id===row.id});
      earlier.push(item);
    }
    return {score:row.score,maximum:row.maxScore,correct:row.correct,total:row.total,percent,rank,
      record:Math.max(previousBest,row.score),delta:previous ? row.score-previous.score : null,
      newRecord:previousBest>=0 && row.score>previousBest, hasPrevious:previousBest>=0,
      streak:longest(row),goal:row.correct<row.total?row.correct+1:null,achievements:[...unlocked.values()]};
  }

  function view(data,lang) {
    const t=labels[lang];
    const signed=data.delta>0?'+'+data.delta:String(data.delta);
    return {
      metrics: [
        [t.correct,`${data.correct} / ${data.total}`],
        [t.record,data.record+' / '+data.maximum],
        [t.growth,data.delta===null?'—':signed],
        [t.series,data.streak===null?'—':String(data.streak)]
      ],
      goal:data.goal===null?t.repeat:`${data.goal} / ${data.total} ${t.next}`,
      motivation:t.motivation[ranks.indexOf(data.rank)],
      record:data.newRecord?t.personalBest:!data.hasPrevious?t.first:''
    };
  }

  const logo = doc => doc.documentElement.classList.contains('ag21-season') ?
    '/icons/agartuu-winter.png' : '/icons/agartuu-standard.png';

  function drawMedal(ctx,x,y,r,rank) {
    ctx.fillStyle=rank.ink;
    ctx.beginPath();
    ctx.moveTo(x-r*.65,y+r*.26);
    ctx.lineTo(x-r*.78,y+r*1.28);
    ctx.lineTo(x,y+r*.91);
    ctx.lineTo(x+r*.78,y+r*1.28);
    ctx.lineTo(x+r*.65,y+r*.26);
    ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fillStyle=rank.tint;ctx.fill();
    ctx.beginPath();ctx.arc(x,y,r*.78,0,2*Math.PI);
    ctx.strokeStyle=rank.ink;ctx.lineWidth=r*.055;ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=rank.ink;
    ctx.font=`800 ${r*.62}px system-ui,sans-serif`;
    ctx.fillText(rank.mark,x,y);
  }

  async function png(doc,row,data,lang,story) {
    const canvas=doc.createElement('canvas');
    const width=canvas.width=story?1080:1440;
    const height=canvas.height=story?1920:960;
    const ctx=canvas.getContext('2d');
    const center=width/2, shift=story?310:0;
    const image=doc.createElement('img');
    image.src=logo(doc);
    await image.decode();
    const bg=ctx.createLinearGradient(0,0,width,height);
    bg.addColorStop(0,'#102442');bg.addColorStop(1,'#203966');
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle=data.rank.tint;ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(54,54,width-108,height-108,38);ctx.stroke();
    function text(value,y,size,weight=600,color='#fff',x=center,max=width-160) {
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`${weight} ${size}px system-ui,sans-serif`;
      ctx.fillText(value,x,y,max);
    }
    const t=labels[lang], display=view(data,lang);
    ctx.drawImage(image,center-40,104+shift,80,80);
    text('AGARTUU',213+shift,30,800,data.rank.tint);
    text(t.title,264+shift,33,700);
    drawMedal(ctx,center,359+shift,59,data.rank);
    text(data.rank[lang],463+shift,42,800,data.rank.tint);
    text(String(row.student || t.student),527+shift,49,760);
    text(`${data.score} / ${data.maximum}   ·   ${data.percent}%`,599+shift,59,800);
    display.metrics.forEach(([label,value],i)=>{
      const x=width*(i%2===0?.29:.71), y=682+Math.floor(i/2)*67+shift;
      text(label,y,22,600,'#cedcf3',x,width*.38);
      text(value,y+28,28,800,'#fff',x,width*.38);
    });
    text(t.goal+' · '+display.goal,840+shift,25,700,data.rank.tint);
    text(display.motivation,story?height-235:886,22,600);
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG export failed')),'image/png'));
  }

  function mount(root,row,history) {
    if (!root) return;
    const data=calculate(row,history);
    if (!data) return;
    const doc=root.ownerDocument;
    const lang=doc.documentElement.lang==='ru'?'ru':'ky';
    const t=labels[lang], display=view(data,lang);
    const node=(tag,content,className)=>{
      const el=doc.createElement(tag);
      if (content!==undefined) el.textContent=content;
      if (className) el.className=className;
      return el;
    };
    const card=node('article',undefined,'exam21-result-card short213-card');
    card.style.setProperty('--short213-accent',data.rank.tint);
    const head=node('div',undefined,'short213-head');
    const mark=node('img');
    mark.src=logo(doc);mark.alt='AGARTUU';mark.width=38;mark.height=38;
    head.append(mark,node('h2',t.title));
    const medal=node('canvas',undefined,'short213-medal');
    medal.width=160;medal.height=170;medal.setAttribute('aria-hidden','true');
    drawMedal(medal.getContext('2d'),80,72,49,data.rank);
    card.append(head,medal,node('p',data.rank[lang],'short213-rank'),
      node('h3',row.student||t.student),node('strong',`${data.score} / ${data.maximum} · ${data.percent}%`,'short213-score pt-result'));
    if(display.record) card.append(node('p',display.record,'short213-record'));
    const metrics=node('dl',undefined,'short213-metrics');
    for(const [title,value] of display.metrics) {
      const item=node('div');
      item.append(node('dt',title),node('dd',value));
      metrics.append(item);
    }
    card.append(metrics,node('p',t.goal+' · '+display.goal,'short213-goal'),node('p',display.motivation,'short213-motivation'));
    if(data.achievements.length) {
      const section=node('section',undefined,'short213-secret');
      const list=node('ul');
      for(const item of data.achievements) list.append(node('li',item[lang]+(item.new?' · '+t.unlocked:'')));
      section.append(node('h3',t.secret),list);card.append(section);
    }
    const actions=node('div',undefined,'short213-actions');
    const status=node('p');
    status.setAttribute('role','status');
    for(const [story,label] of [[false,t.png],[true,t.story]]) {
      const button=node('button',label,'ag16-btn ag16-plain');
      button.type='button';
      button.dataset.shortImage=story?'story':'png';
      button.onclick=async()=>{
        button.disabled=true;
        status.textContent='';
        try {
          const blob=await png(doc,row,data,lang,story);
          const url=URL.createObjectURL(blob);
          const link=node('a');
          link.href=url;
          link.download=story?'agartuu-short-story.png':'agartuu-short-result.png';
          doc.body.append(link);
          link.click();link.remove();
          setTimeout(()=>URL.revokeObjectURL(url),10000);
        } catch { status.textContent=t.error; }
        finally { button.disabled=false; }
      };
      actions.append(button);
    }
    const exam=node('a',t.exam,'ag16-btn ag16-primary');
    exam.href='/assessment17.html';
    actions.append(exam);
    card.append(actions,status);
    root.replaceChildren(card);
  }

  const api={short,longest,calculate,mount};
  if (typeof module==='object' && module.exports) module.exports=api;
  else global.AGARTUU_SHORT213=api;
})(typeof window==='object'?window:globalThis);
