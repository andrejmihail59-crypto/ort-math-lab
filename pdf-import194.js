(() => {
  'use strict';

  const revision = new URL(document.currentScript.src).searchParams.get('v') || '';
  const fileLimit = 20*1024*1024;
  const imported = '/api/account/admin/pdf-source';
  const textLines = text=>text.split('\n').map(line=>line.trim()).filter(Boolean);
  const encodeHeader = value=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  function extracts(text) {
    const items=[];
    let part=null;
    for (const line of textLines(text)) {
      const numbered=line.match(/^\d{1,3}\s*[.)]\s+(.+)$/u);
      const option=line.match(/^[(（]?([АБВГДA-E])[).）]\s*(.+)$/u);
      if (numbered) {
        part={question:numbered[1],options:[]};
        items.push(part);
      } else if (part && option) part.options.push(option[2]);
      else if (part && !part.options.length) part.question+=' '+line;
    }
    return items.filter(item=>[4,5].includes(item.options.length)).slice(0,50);
  }

  function mount(parent,{t,el,field,dropdown,form,button,api,openMain,refresh}) {
    const select=(parent,label,choices,value)=>{
      const control=dropdown(parent,label,choices,value);
      control.setAttribute('aria-label',label);
      return control;
    };
    const details=el('details',undefined,'ag194-import');
    details.append(el('summary',t('PDF импорт','Импорт PDF')));
    parent.append(details);
    let initialized=false;
    details.ontoggle=async()=>{
      if (!details.open || initialized) return;
      initialized=true;
      try { await setup(); }
      catch { details.append(el('p',t('Импорт жеткиликсиз. Баракты жаңылаңыз.','Импорт недоступен. Обновите страницу.'))); }
    };

    async function setup() {
      const { topics }=await api('/topic-lessons');
      const source=form(details);
      const input=field(source,t('PDF файл · 20 МБ чейин','Файл PDF · до 20 МБ'));
      input.type='file';
      input.accept='application/pdf,.pdf';
      const title=field(source,t('Булактын аталышы','Название источника'));
      const author=field(source,t('Автор же укук ээси','Автор или правообладатель'));
      const license=select(source,t('Лицензия','Лицензия'),[
        ['',t('Тандаңыз','Выберите')],['AGARTUU-ORIGINAL',t('Өз материалыбыз','Собственный материал')],
        ['CC0-1.0','CC0 1.0'],['CC-BY-4.0','CC BY 4.0'],['CC-BY-SA-4.0','CC BY-SA 4.0']
      ]);
      const rights=field(source,t('Лицензия далилинин HTTPS шилтемеси','HTTPS-ссылка на подтверждение лицензии'));
      const attested=field(source,t('Бул материалды жарыялоого укугум бар','У меня есть право публиковать материал'));
      attested.type='checkbox';
      const status=el('p',undefined,'ag16-muted');
      status.setAttribute('role','status');
      source.append(status);
      const workspace=el('div');
      details.append(workspace);
      let pdf, file, sourceId, batch=[];
      input.onchange=()=>{if (!title.value) title.value=input.files[0]?.name.replace(/\.pdf$/i,'') || '';};
      button(source,t('PDFти ачуу','Открыть PDF'),async()=>{
        const selected=input.files[0];
        if (!selected || selected.size>fileLimit || !title.value.trim() || !author.value.trim() || !license.value ||
          !attested.checked || (license.value!=='AGARTUU-ORIGINAL' && !rights.value.trim())) {
          status.textContent=t('PDF, автор, лицензия жана ырастоону текшериңиз.','Укажите PDF, автора, лицензию и подтверждение права.');
          return;
        }
        if (batch.length && !confirm(t('Бул партияны тазалоо керекпи?','Очистить текущую партию?'))) return;
        status.textContent=t('PDF ачылууда…','Открытие PDF…');
        const root='/assets/pdfjs/';
        const version='?v='+encodeURIComponent(revision);
        const library=await import(root+'pdf.mjs'+version);
        library.GlobalWorkerOptions.workerSrc=root+'pdf.worker.mjs'+version;
        let parsed;
        try {
          const job=library.getDocument({data:new Uint8Array(await selected.arrayBuffer()),
            isEvalSupported:false,enableXfa:false,stopAtErrors:true,maxImageSize:12000000,
            cMapUrl:root+'cmaps/',cMapPacked:true,standardFontDataUrl:root+'standard_fonts/'});
          parsed=await job.promise;
          if (parsed.numPages>500) throw new Error();
        } catch {
          await parsed?.destroy();
          status.textContent=t('PDF ачылган жок. Файл кулпуланган, бузулган же 500 беттен ашат.','PDF не открылся. Файл защищён, повреждён или содержит более 500 страниц.');
          return;
        }
        await pdf?.destroy();
        pdf=parsed;
        file=selected;
        sourceId=null;
        batch=[];
        status.textContent=file.name+' · '+pdf.numPages+' '+t('бет','стр.');
        await showEditor();
      });

      async function showEditor() {
        workspace.replaceChildren();
        const editor=form(workspace);
        const controls=el('div',undefined,'ag16-actions');
        const pageNo=field(controls,t('Бет','Страница'),'input','1');
        pageNo.type='number'; pageNo.min='1'; pageNo.max=String(pdf.numPages);
        editor.append(controls);
        const canvas=el('canvas');
        canvas.setAttribute('aria-label',t('Басылган беттин көрүнүшү','Изображение страницы PDF'));
        editor.append(canvas,el('p',t('Чиймени сактоо үчүн беттин керектүү бөлүгүн чычкан же манжа менен белгилеңиз.',
          'Выделите мышью или пальцем область страницы, чтобы сохранить рисунок.'),'ag16-muted'));
        const figure=el('img');
        figure.hidden=true;
        figure.alt=t('Чийменин үзүндүсү','Вырезанный рисунок');
        editor.append(figure);
        const extracted=field(editor,t('Беттен алынган текст','Текст со страницы'),'textarea');
        const candidates=select(editor,t('Табылган тапшырма','Распознанное задание'),[]);
        const locale=select(editor,t('Тил','Язык'),[['ky','Кыргызча'],['ru','Русский']]);
        const sec=select(editor,t('Бөлүм','Раздел'),[
          ['A',t('A · Математикалык колонкалар','A · Математические колонки')],
          ['B',t('B · Математикалык маселелер','B · Математические задачи')],
          ['C',t('C · Аналогия жана сүйлөмдөр','C · Аналогии и предложения')],
          ['D',t('D · Окуп түшүнүү','D · Понимание текста')],
          ['E',t('E · Практикалык грамматика','E · Практическая грамматика')]
        ],'B');
        const topic=select(editor,t('Тема','Тема'),[]);
        const difficulty=select(editor,t('Татаалдык','Сложность'),[
          ['easy',t('Жеңил','Лёгкая')],['medium',t('Орто','Средняя')],['hard',t('Татаал','Сложная')]
        ],'medium');
        const prompt=field(editor,t('Суроонун шарты','Условие'),'textarea');
        const columns=field(editor,t('А жана Б колонкалары (эки сап)','Колонки А и Б (две строки)'),'textarea');
        const passageTitle=field(editor,t('Окулуучу тексттин аталышы','Заголовок текста'));
        const passage=field(editor,t('Окулуучу текст','Текст для чтения'),'textarea');
        const options=field(editor,t('Жооп варианттары (өзүнчө саптар)','Варианты ответа (по одному на строку)'),'textarea');
        const answer=field(editor,t('Туура жооп · 1–5','Правильный ответ · 1–5'));
        answer.type='number';answer.min='1';answer.max='5';
        const explanation=field(editor,t('Чыгарылышы же түшүндүрмөсү','Решение или пояснение'),'textarea');
        const preview=el('div');
        const queue=el('ol');
        let page=1, choices=[], png='', start=null, lastRender=null, loadedTask=null;
        function topicsForSection() {
          const current=topic.value;
          topic.replaceChildren(new Option(t('Теманы тандаңыз','Выберите тему'),''),
            ...topics.filter(row=>row.section===sec.value && row.status!=='merged').map(row=>new Option(row.title,row.id)));
          topic.value=topics.some(row=>row.id===current && row.section===sec.value)?current:'';
          columns.parentElement.hidden=sec.value!=='A';
          passageTitle.parentElement.hidden=passage.parentElement.hidden=sec.value!=='D';
          answer.max=sec.value==='B'?'5':'4';
        }
        sec.onchange=topicsForSection;
        topicsForSection();
        function showCandidates() {
          choices=extracts(extracted.value);
          candidates.replaceChildren(new Option(t('Кол менен киргизүү','Ввести вручную'),''),
            ...choices.map((choice,index)=>new Option(choice.question.slice(0,96),String(index))));
        }
        extracted.oninput=showCandidates;
        candidates.onchange=()=>{
          if (candidates.value==='') return;
          const current=choices[Number(candidates.value)];
          prompt.value=current.question;
          options.value=current.options.join('\n');
          answer.value='';
          if (current.options.length===5) { sec.value='B'; topicsForSection(); }
        };
        function drawQueue() {
          queue.replaceChildren();
          for (const [index,row] of batch.entries()) {
            const item=el('li',row.language.toUpperCase()+' · '+row.sec+' · '+row.question.slice(0,140));
            button(item,t('Алуу','Убрать'),()=>{batch.splice(index,1);drawQueue();});
            queue.append(item);
          }
        }
        function clearFigure() {
          png='';
          figure.hidden=true;
          figure.removeAttribute('src');
        }
        async function showPage() {
          const task=pdf;
          const target=Math.max(1,Math.min(pdf.numPages,Number(pageNo.value)||1));
          pageNo.value=String(target);
          const ticket={};
          loadedTask=ticket;
          const selected=await task.getPage(target);
          if (loadedTask!==ticket) return;
          if (lastRender) {
            lastRender.cancel();
            try { await lastRender.promise; } catch {}
            if (loadedTask!==ticket) return;
          }
          const base=selected.getViewport({scale:1});
          const viewport=selected.getViewport({scale:Math.min(1.6,950/Math.max(base.width,base.height))});
          canvas.width=Math.round(viewport.width);
          canvas.height=Math.round(viewport.height);
          lastRender=selected.render({canvasContext:canvas.getContext('2d'),viewport,annotationMode:0});
          try { await lastRender.promise; }
          catch (error) { if (loadedTask!==ticket) return; throw error; }
          const data=await selected.getTextContent();
          if (loadedTask!==ticket) return;
          page=target;
          clearFigure();
          let y;
          extracted.value=data.items.map(item=>{
            const newLine=y!==undefined && Math.abs((item.transform?.[5] ?? y)-y)>3;
            y=item.transform?.[5];
            return (newLine?'\n':'')+(item.str || '')+(item.hasEOL?'\n':' ');
          }).join('').replace(/\n{2,}/g,'\n').trim();
          extracted.placeholder=t('Текст табылган жок. Сүрөттөн кол менен жазыңыз.','Текст не найден. Перенесите его с изображения вручную.');
          showCandidates();
        }
        const point=event=>{
          const bounds=canvas.getBoundingClientRect();
          return [Math.min(canvas.width,Math.max(0,Math.round((event.clientX-bounds.left)*canvas.width/bounds.width))),
            Math.min(canvas.height,Math.max(0,Math.round((event.clientY-bounds.top)*canvas.height/bounds.height)))];
        };
        canvas.onpointerdown=event=>{
          if (event.button!==0) return;
          start=point(event); canvas.setPointerCapture(event.pointerId);
        };
        canvas.onpointercancel=()=>{start=null;};
        canvas.onpointerup=event=>{
          if (!start) return;
          const end=point(event), w=Math.abs(end[0]-start[0]), h=Math.abs(end[1]-start[1]);
          if (w>=12 && h>=12) {
            const crop=document.createElement('canvas');
            const scale=Math.min(1,520/Math.max(w,h));
            crop.width=Math.round(w*scale); crop.height=Math.round(h*scale);
            crop.getContext('2d').drawImage(canvas,Math.min(start[0],end[0]),Math.min(start[1],end[1]),w,h,0,0,crop.width,crop.height);
            const next=crop.toDataURL('image/png');
            if (next.length<=110000) { png=next;figure.src=png;figure.hidden=false; }
            else status.textContent=t('Чийме чоң. Кичирээк бөлүктү тандаңыз.','Рисунок слишком большой. Выберите меньшую область.');
          }
          start=null;
        };
        button(controls,t('Баракты көрсөтүү','Показать страницу'),showPage);
        button(controls,t('Чиймени тазалоо','Убрать рисунок'),clearFigure);
        const compare=code=>code==='ky'?['А чоң','Б чоң','Экөө тең','Маалымат жетишсиз']:
          ['А больше','Б больше','Величины равны','Недостаточно данных'];
        const optionValues=()=>sec.value==='A'?compare(locale.value):textLines(options.value);
        button(editor,t('Формулаларды алдын ала көрүү','Предпросмотр формул'),()=>{
          preview.replaceChildren();
          for (const line of [prompt.value,...textLines(columns.value),...optionValues(),explanation.value]) {
            const node=el('p');
            if (window.AGARTUU_MATH) window.AGARTUU_MATH.text(node,line);
            else node.textContent=line;
            preview.append(node);
          }
        });
        button(editor,t('Партияга кошуу','Добавить в партию'),()=>{
          const row={page,language:locale.value,sec:sec.value,topicId:topic.value,difficulty:difficulty.value,
            question:prompt.value.trim(),columns:textLines(columns.value),passageTitle:passageTitle.value,
            passage:passage.value,options:optionValues(),answer:Number(answer.value)-1,explanation:explanation.value.trim(),png};
          if (batch.length>=50 || !row.topicId || !row.question || !row.explanation ||
              row.options.length!==(row.sec==='B'?5:4) || row.answer<0 || row.answer>=row.options.length ||
              (row.sec==='A' && row.columns.length!==2) || (row.sec==='D' && !row.passage.trim())) {
            status.textContent=t('Тема, жооп жана түшүндүрмөнү текшериңиз. Бир партияга 50 суроого чейин.','Проверьте тему, ответ и пояснение. В партии до 50 вопросов.');
            return;
          }
          batch.push(row);
          drawQueue();
          status.textContent=t('Партиядагы суроолор','Вопросов в партии')+' · '+batch.length;
        });
        workspace.append(preview,queue);
        const saved=el('ul');
        button(workspace,t('Долбоорлорду сактоо','Сохранить черновики'),async()=>{
          if (!batch.length || !attested.checked || !confirm(t('Партияны кароого сактайсызбы?','Сохранить партию на проверку?'))) return;
          if (!sourceId) {
            const response=await fetch(imported,{method:'POST',headers:{'Content-Type':'application/pdf',
              'X-AGARTUU-Import-Confirm':'yes','X-AGARTUU-PDF-Source':encodeHeader({
                filename:file.name,title:title.value,author:author.value,license:license.value,rightsUrl:rights.value,attested:attested.checked
              })},body:file});
            const data=await response.json().catch(()=>null);
            if (!response.ok) { status.textContent=t('Булак же лицензия жараксыз.','Источник или лицензия недействительны.');return; }
            sourceId=data.source.sha256;
            if (data.duplicate) {
              status.textContent=t('Бул PDF мурун жүктөлгөн. Мурдагы булак жана лицензия колдонулат.',
                'Этот PDF уже загружался. Используются прежние источник и лицензия.')+' · '+data.source.title+' · '+data.source.license;
              return;
            }
          }
          let data;
          try { data=await api('/pdf-imports',{sourceId,rows:batch,confirmation:'ЫРАСТАЙМ'}); }
          catch (error) {
            status.textContent=t('Партия сакталган жок. Кайталанган же жараксыз суроону текшериңиз.',
              'Партия не сохранена. Проверьте повтор или неверные поля.')+(error.index?' · №'+error.index:'');
            return;
          }
          batch=[];drawQueue();saved.replaceChildren();
          for (const {id,language} of data.items) {
            const item=el('li');
            button(item,t('Долбоорду кароо','Открыть черновик')+' · '+id,()=>openMain(id,language));
            saved.append(item);
          }
          status.textContent=t('Кароо үчүн сакталды','Сохранено на проверку')+' · '+data.items.length;
          await refresh();
        });
        workspace.append(saved);
        await showPage();
      }
    }
  }

  window.AGARTUU_PDF_IMPORT194={mount};
})();
