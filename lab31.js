/* Original teaching specimens. Dimensions enlarged relative to parent organs.
   Keep these outside the 76 lesson IDs and the examination renderer. */
((w)=>{
 'use strict';
 const tau=Math.PI*2,{sin,cos,exp}=Math,lessons=[];
 const tip=0xffe0ad,rose=0xd88372,red=0xc8444b,blue=0x407ac2,cream=0xffeac7;
 function specimen(id,parent31,title,info,build,opts={}){
   const [symbol,value,min,max,step,rule,calculate]=opts.measure||['T (s)',5,2,10,1,'f = 1/T',n=>1/n];
   const info31=info.trim().split('\n').map(row=>row.split('|'));
   lessons.push({id:'micro'+id,parent31,subject:opts.subject||'biology',title:title.split('|'),info31,
     moving:true,sectionable:opts.section!==false,vars:[{symbol,value,min,max,step}],
     rule:[rule],value:n=>[calculate(n)],duration:opts.duration||(n=>n),
     note:['Чоңойтулган окуу модели. Бөлүктөрдүн өлчөмү жана кыймылы шарттуу.','Учебная визуализация. Размеры деталей и движение показаны условно.'],
     build(s){for(const [ky,ru,,a,b,c,d] of info31)s.part(ky+' — '+a+'. '+c+'.',ru+' — '+b+'. '+d+'.');
       const r=opts.extent||1.7;s.line([[-r,-r,-r],[r,r,r]],'#fff')},
     detail31(T,add,animate,[n],coarse=false,instances){
       const vector=p=>new T.Vector3(...p);
       // A swept cross-section, welded at the seam. For hollow organs the
       // return contour follows the lumen, closing both annular end faces.
       function shell(part,color,profile,shape=(x,y,z)=>[x,y,z],alpha=1,order=part,around=44){
         if(coarse&&around===44)around=32;
         const vertices=[],tri=[],uv=[],rows=profile.length;
         for(let j=0;j<rows;j++)for(let k=0;k<around;k++){
           const a=k*tau/around,[y,r]=profile[j];
           uv.push(k/around,j/rows);
           vertices.push(...shape(r*cos(a),y,r*sin(a),a,j));
           const a0=j*around+k,b=j*around+(k+1)%around,c=(a0+around)%(rows*around),d=(b+around)%(rows*around);
           tri.push(a0,c,b,b,c,d);
         }
         const g=new T.BufferGeometry();
         g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
         g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(tri);g.computeVertexNormals();
         return add(part,g,color,alpha,order);
       }
       function lobe(part,color,center,radii,distort=(x,y,z)=>[x,y,z],alpha=1,order=part,steps=18){
         if(coarse&&steps>=16)steps=Math.ceil(steps*.75);
         const g=new T.SphereGeometry(1,steps*2,steps);
         const a=g.attributes.position;
         for(let i=0;i<a.count;i++){
           const p=distort(a.getX(i),a.getY(i),a.getZ(i));
           a.setXYZ(i,...p.map((v,k)=>v*radii[k]));
         }
         g.computeVertexNormals();
         const o=add(part,g,color,alpha,order);o.position.copy(vector(center));return o;
       }
       function tube(i,color,path,r,order=i,segments=24,alpha=1){
         if(coarse&&segments===24)segments=18;
         const curve=new T.CatmullRomCurve3(path.map(vector));
         const g=new T.TubeGeometry(curve,segments,r,9,false);
         // Close the two small ends with fans, reusing each end ring.
         const ix=Array.from(g.index.array),end=segments*10;
         for(let j=1;j<8;j++)ix.push(0,j+1,j,end,end+j,end+j+1);
         g.setIndex(ix);
         return add(i,g,color,alpha,order);
       }
       // Batch moving markers by selectable part, so hiding/isolating a
       // structure never leaves its particles floating on the canvas.
       const sets=new Map();
       function marker(i,color,size,position){
         const key=[i,color,size].join();
         if(!sets.has(key))sets.set(key,{i,color,size,positions:[]});
         sets.get(key).positions.push(position);
       }
       function flow(i,color,path,count=4,size=.046,gate=t=>t){
         const spline=new T.CatmullRomCurve3(path.map(vector));
         for(let k=0;k<count;k++)marker(i,color,size,(t,p)=>{
           const f=gate(t);
           return f<0?null:spline.getPointAt((f+k/count)%1,p);
         });
       }
       build({T,add,animate,n,lobe,tube,shell,flow,vector,marker});
       for(const {i,color,size,positions} of sets.values()){
         if(!instances){
           for(const position of positions){
             const dot=lobe(i,color,[0,0,0],[size,size,size],undefined,1,-1,6);
             dot.material.emissive.set(color).multiplyScalar(.46);
             animate(t=>dot.scale.setScalar(position(t,dot.position)?1:0));
           }
           continue;
         }
         const dots=instances(i,color,positions.length,size);
         const p=new T.Vector3(),m=new T.Matrix4();
         animate(t=>{
           let count=0;
           for(const position of positions)if(position(t,p)){
             dots.setMatrixAt(count++,m.makeTranslation(p.x,p.y,p.z));
           }
           dots.count=count;
           dots.instanceMatrix.needsUpdate=true;
           dots.computeBoundingSphere();
         });
       }
     }});
 }
 const cycle=w.AG23_MODELS.find(m=>m.id==='heart').cycle;
 specimen('Valve','heart','Митралдык клапан · чоңойтуу|Митральный клапан · увеличение',`
Жүрөк булчуңу|Миокард|Myocardium|Сол карынчанын дубалында|В стенке левого желудочка|Жыйрылып канды аортага айдайт|Сокращаясь, выталкивает кровь в аорту
Алдыңкы жарма|Передняя створка|Cuspis anterior|Сол дүлөйчө менен карынчанын ортосунда|Между левым предсердием и желудочком|Арткы жарма менен жабышып, кандын артка агышын токтотот|Смыкается с задней створкой и препятствует обратному току
Арткы жарма|Задняя створка|Cuspis posterior|Клапандын арткы четинде|У заднего края отверстия|Карынча толгондо ачылат|Открывается при наполнении желудочка
Тарамыш жипчелери|Сухожильные хорды|Chordae tendineae|Жармалар менен булчуңдардын ортосунда|Между створками и сосочковыми мышцами|Жармаларды дүлөйчөгө оодарылуудан сактайт|Ограничивают выворачивание створок в предсердие
Эмчекче булчуңдар|Сосочковые мышцы|Musculi papillares|Карынчанын ички бетинде|На внутренней поверхности желудочка|Жыйрылганда жипчелерди чыңайт|При сокращении поддерживают натяжение хорд
Кан агымы|Поток крови||Сол дүлөйчөдөн сол карынчага|Из левого предсердия в левый желудочек|Клапан ачылганда карынчаны толтурат|Наполняет желудочек через открытый клапан`,({T,shell,lobe,tube,animate,flow,add,vector})=>{
   const wall=shell(0,0xb65450,[[-1.55,.35],[-1.3,.9],[-.6,1.21],[.3,1.26],[.95,1.05],[1.15,1.19],[1.15,.97],[.95,.9],[.3,1.04],[-.6,.96],[-1.2,.62],[-1.32,.31]],(x,y,z,a)=>[x+.09*sin(3*a),y,z*.85+.07*cos(4*a)],.32);
   animate(t=>wall.scale.set(1-.07*cycle(t).empty,1,1-.07*cycle(t).empty));

   for(const side of [-1,1]){
     const muscle=lobe(4,rose,[side*.52,-.84,0],[.24,.58,.245],(x,y,z)=>[x*(1-.43*y)-side*.23*y,y,z*(1-.44*y)+.06*sin(11*y)]);
     animate(t=>muscle.scale.y=1-.11*cycle(t).empty);

   }
   // Two finite-thickness, opposing leaflets share the same coaptation line.
   for(const sign of [1,-1]){
     const sample=(u,v,h,f)=>{
       const a=u*Math.PI/2,c=cos(a);
       return [.93*sin(a),.94-.11*u*u-v*c*(.44+.42*f)-.09*sin(Math.PI*v)*c+h,
         c*(.06*v+sign*(.81*(1-v)+.56*f*v))];
     };
     const g=new T.BoxGeometry(2,1,.036,26,9,1),a=g.attributes.position;
     const uv=Array.from({length:a.count},(_,i)=>[a.getX(i),a.getY(i)+.5,a.getZ(i)]);
     const valve=add(sign>0?1:2,g,sign>0?cream:tip);
     valve.frustumCulled=false;
     animate(t=>{
       const f=cycle(t).inlet;
       uv.forEach(([u,v,h],i)=>a.setXYZ(i,...sample(u,v,h,f)));
       a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
     });
     for(const side of [-1,1])for(const u of [.15,.31,.52]){
       const chord=tube(3,cream,[[0,0,0],[0,.5,0],[0,1,0]],.011,3,3);
       animate(t=>{
         const beat=cycle(t),p=vector([side*.46,-.29-.065*beat.empty,0]);
         const d=vector(sample(u*side,.94,0,beat.inlet)).sub(p);
         chord.position.copy(p);chord.scale.y=d.length();chord.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
       });
     }
   }
   flow(5,0xff6865,[[0,1.59,0],[0,.63,0],[0,-.8,.08]],6,.062,t=>cycle(t).inlet>.65?(t+.39)*2:-1);
 },{measure:['f (min⁻¹)',72,45,115,1,'T = 60/f',n=>60/n],duration:n=>60/n});
 specimen('Alveoli','lungs','Альвеолалар · газ алмашуу|Альвеолы · газообмен',`
Дем алуу бронхиоласы|Респираторная бронхиола|Bronchiolus respiratorius|Альвеола жолдорунун алдында|Перед альвеолярными ходами|Абаны альвеолаларга өткөрөт|Проводит воздух к альвеолам
Альвеолалар|Альвеолы|Alveoli pulmonis|Бронхиолалардын учунда|На концах дыхательных путей|Ичке тосмо аркылуу газ алмашат|Через тонкую стенку диффундируют газы
Капиллярлар|Капилляры|Vasa capillaria|Альвеоланын сыртында|Вокруг альвеолы|Кан кычкылтек менен байыйт|Кровь насыщается кислородом
Кычкылтек|Кислород|O₂|Аба менен кандын ортосунда|На границе воздуха и крови|Альвеоладан канга өтөт|Переходит из альвеолы в кровь
Көмүр кычкыл газы|Углекислый газ|CO₂|Кан менен абанын ортосунда|На границе крови и воздуха|Кандан альвеолага өтөт|Переходит из крови в альвеолу`,({shell,tube,lobe,flow,animate})=>{
   shell(0,rose,[[.21,.3],[.72,.22],[1.45,.34],[1.45,.26],[.72,.16],[.21,.24]],(x,y,z)=>[x+.1*sin(4*y),y,z]);
   // Open neck, separate inner and outer walls. A cut must leave the air space free.
   function sac(p,r,colour,opacity){
     const levels=Array.from({length:18},(_,j)=>-1.55+2.89*j/17);
     const ring=(a,r)=>[r*sin(a),r*cos(a)];
     const o=shell(1,colour,[...levels.map(a=>ring(a,r)),...levels.reverse().map(a=>ring(a,r*.949))],undefined,opacity,1,24);
     o.position.set(...p);return o;
   }
   for(let k=0;k<6;k++){
     const a=k*2.4;
     const p=[.67*cos(a),.25-k*.185,.52*sin(a)-.25];
     tube(0,rose,[[0,.6,0],[p[0]*.45,.35-k*.1,p[2]*.6],p],.106,0,12);
     const bag=sac(p,.46,0xe99b83,.67);
     animate(t=>bag.scale.setScalar(.95-.08*cos(tau*t)));
   }
   const bag=sac([0,-.32,.55],.71,0xfac9aa,.44);
   animate(t=>bag.scale.setScalar(.95-.08*cos(tau*t)));
   for(let i=-2;i<=2;i++){
     const path=Array.from({length:15},(_,k)=>{
       const a=(k-7)*.21,b=i*.34+.09*sin(k*2+i);
       return [.73*sin(a)*cos(b),-.32+.76*sin(b),.55+.69*cos(a)*cos(b)];
     });
     tube(2,blue,path.slice(0,8),.043);tube(2,red,path.slice(7),.043);
     flow(2,0xf7adac,path,3,.05);
   }
   for(const x of [-.26,.26]){
     flow(3,0xe23137,[[x,.16,.57],[x,.21,.87],[x,.16,1.01]],2,.057);
     flow(4,0x196bee,[[x,-.79,1.04],[x,-.75,.85],[x,-.72,.53]],2,.057);
   }
 },{measure:['f (min⁻¹)',15,8,22,1,'T = 60/f',n=>60/n],duration:n=>60/n});
 specimen('Gut','digestion','Ичеги · перистальтика|Кишечник · перистальтика',`
Булчуң катмары|Мышечный слой|Tunica muscularis|Ичегинин дубалында|В стенке кишки|Толкун сымал жыйрылып тамакты жылдырат|Волна сокращения продвигает содержимое
Былжыр астындагы катмар|Подслизистая основа|Tela submucosa|Былжыр челдин астында|Под слизистой|Тамырлар менен нервдерди камтыйт|Содержит сосуды и нервы
Былжыр чел|Слизистая оболочка|Tunica mucosa|Ичегинин ички бетинде|На внутренней поверхности кишки|Бүктөмдөр сиңирүү аянтын чоңойтот|Складки увеличивают площадь всасывания
Ичеги бүрлөрү|Кишечные ворсинки|Villi intestinales|Былжыр челдин бетинде|На поверхности слизистой|Азык заттардын сиңишин камсыздайт|Участвуют во всасывании питательных веществ`,({shell,animate,lobe})=>{
   const bend=y=>.22*sin(1.8*y);
   function wave(y,t){return 1-.24*exp(-10*(y-2.15+4.3*t)**2)}
   for(const [i,r,b,c] of [[0,1.14,1,0xb6534a],[1,1,.89,0xf0bb86],[2,.89,.76,0xe58e7f]]){
     const row=Array.from({length:35},(_,j)=>-1.42+j*2.84/34);
     const wall=shell(i,c,[...row.map(y=>[y,r]),...row.reverse().map(y=>[y,b])],(x,y,z,a,k)=>{
       const f=i===2&&k>=35?1+.092*cos(14*y+.5*sin(3*a)):1;
       return [x*f,y,z*f];
     });
     const v=wall.geometry.attributes.position,base=v.array.slice();
     animate(t=>{
       for(let k=0;k<v.count;k++){
         const f=wave(base[k*3+1],t);
         v.setXYZ(k,base[k*3]*f+bend(base[k*3+1]),base[k*3+1],base[k*3+2]*f);
       }
       v.needsUpdate=true;wall.geometry.computeVertexNormals();wall.geometry.computeBoundingSphere();
     });
   }
   for(let i=0;i<40;i++){
     const a=i*2.4,y=-1.22+2.5*i/40;
     const o=lobe(3,tip,[0,y,0],[.205,.062,.067],(x,y,z)=>[x,y*(1+.36*x),z*(1+.36*x)],1,3,7);
     o.rotation.y=-a;
     animate(t=>{const d=.56*wave(y,t);o.position.set(bend(y)+d*cos(a),y,d*sin(a))});
   }
 });
 specimen('Nephron','circulation','Нефрон · чыпкалоо|Нефрон · фильтрация',`
Кан тамыр түйдөгү|Клубочек|Glomerulus|Бөйрөк денечегинде|В почечном тельце|Суу жана майда заттар чыпкадан өтөт|Пропускает воду и малые растворённые вещества в капсулу
Боумен капсуласы|Капсула Боумена|Capsula glomeruli|Түйдөктүн айланасында|Вокруг клубочка|Чыпкаланган суюктукту чогултат|Собирает фильтрат
Проксималдык түтүкчө|Проксимальный каналец|Tubulus proximalis|Капсуладан кийин|После капсулы|Суунун жана эриген заттардын көбүн кайра сиңирет|Возвращает большую часть воды и растворённых веществ в кровь
Генле илмеги|Петля Генле|Ansa nephroni|Мээ катмарына багытталат|Спускается в мозговое вещество|Осмостук градиентти түзүүгө катышат|Участвует в создании осмотического градиента
Дисталдык түтүкчө|Дистальный каналец|Tubulus distalis|Илмектен кийин|После петли|Иондордун тең салмагын жөнгө салат|Участвует в регуляции ионного баланса
Чогултуучу түтүк|Собирательная трубочка|Ductus colligens|Бир нече нефрондон кийин|После нескольких нефронов|Заараны бөйрөк бүдүрүнө өткөрөт|Отводит мочу к почечному сосочку`,({tube,lobe,flow})=>{
   const ball=Array.from({length:73},(_,i)=>{
     const a=tau*i/72,r=.22+.105*cos(7*a);
     return [-.85+r*cos(2*a),.87+r*sin(2*a),.22*sin(7*a)];
   });
   tube(0,red,ball,.06,0,135);
   tube(0,0xb53036,[[-1.58,1.36,0],[-1.23,1.13,.12],[-.89,.88,.17]],.095);
   tube(0,red,[[-.9,.71,-.1],[-1.16,.92,-.09],[-1.57,.78,0]],.066);
   lobe(1,0xf8c780,[-.85,.87,0],[.48,.48,.48],undefined,.3);
   const paths=[
     [[-.85,.42,0],[-1,.19,.3],[-.56,.23,.43],[-.67,.52,.49],[-.25,.62,.31],[-.26,.2,0]],
     [[-.26,.2,0],[-.32,-.75,.05],[-.29,-1.33,.05],[-.06,-1.45,.02],[.11,-1.18,.06],[.1,.21,.06]],
     [[.1,.21,.06],[.03,.89,0],[-.34,1.15,0],[.34,1.24,.24],[.63,.79,.29],[.4,.52,.08],[.74,.29,0],[1,.28,0]],
     [[1,1.4,0],[1,.28,0],[1.07,-1.48,0]]
   ];
   paths.forEach((p,k)=>tube(k+2,[0xf2ac50,0xf4cf79,0xda8837,0xc9772e][k],p,[.111,.068,.099,.13][k],k+2,42,.65));
   flow(1,0xfffc9d,[[-.85,.78,0],...paths.slice(0,3).flat(),[1.07,-1.48,0]],10,.063);
 });

 specimen('Kidney','circulation','Бөйрөк · кесилиш|Почка · сечение',`
Кыртыш катмары|Корковое вещество|Cortex renalis|Капсуланын астында|Под капсулой|Бөйрөк денечелерин камтыйт|Содержит почечные тельца
Пирамидалар|Пирамиды|Pyramides renales|Мээ катмарында|В мозговом веществе|Заараны кичине чөйчөкчөлөргө өткөрөт|Направляют мочу к малым чашечкам
Чөйчөкчөлөр|Чашечки|Calices renales|Пирамидалардын учунда|У вершин пирамид|Заараны түбекчөгө чогултат|Собирают мочу в лоханку
Бөйрөк түбекчөсү|Лоханка|Pelvis renalis|Бөйрөк көңдөйүндө|В почечном синусе|Заараны сийдик түтүгүнө өткөрөт|Переходит в мочеточник
Сийдик түтүгү|Мочеточник|Ureter|Түбекчөдөн табарсыкка чейин|От лоханки до мочевого пузыря|Заараны табарсыкка жеткирет|Перемещает мочу в пузырь
Бөйрөк артериясы|Почечная артерия|Arteria renalis|Бөйрөк дарбазасында|В воротах почки|Бөйрөккө кан алып келет|Подводит кровь к почке
Бөйрөк венасы|Почечная вена|Vena renalis|Бөйрөк дарбазасында|В воротах почки|Канды алып кетет|Отводит кровь от почки`,({lobe,tube,flow})=>{
   lobe(0,0x9e4341,[-.24,0,0],[1.1,1.5,.69],(x,y,z)=>[x+.17*y*y-.58*exp(-14*y*y)*Math.max(x,0),y,z*(1-.13*x)],.45,0,32);
   for(let k=-3;k<=3;k++){
     const a=k*.61,c=cos(a),s=sin(a);
     const p=[-.14-.36*c,.57*s,0];
     const cone=lobe(1,0xe78164,[-.14-.63*c,.89*s,0],[.33,.45,.38],(x,y,z)=>[x*(1-.75*y),y,z*(1-.75*y)]);
     cone.rotation.z=Math.atan2(c,-s);
     tube(2,tip,[p,[p[0]+.1,p[1]*.75,0],[.16,0,0]],.105);
   }
   lobe(3,cream,[.25,-.08,0],[.28,.48,.19],(x,y,z)=>[x+.16*sin(6*y),y,z]);
   const drain=[[.31,-.18,0],[.57,-.4,.01],[.88,-.86,.1],[.98,-1.51,.15]];
   tube(4,tip,drain,.107,4,24,.57);flow(4,0xffac39,drain,4,.064);
   for(const i of [5,6]){
     const path=[[1.53,i===5?.28:.02,.24],[.66,i===5?.22:0,.26],[.12,.24,.31]];
     tube(i,i===5?red:blue,path,.115);
     for(const j of [-1,1])tube(i,i===5?red:blue,[path[2],[-.23,.4*j,.3],[-.43,.87*j,.23]],.05);
   }
 });
 specimen('Brain','brain','Жарым шарлар жана мээче|Полушария и мозжечок',`
Боз зат|Кора · серое вещество|Cortex cerebri|Жарым шарлардын бетинде|На поверхности полушарий|Нейрондордун денелери маалыматты иштетет|Тела нейронов участвуют в обработке сигналов
Ак зат|Белое вещество|Substantia alba|Кыртыштын астында|Под корой|Нерв талчалары аймактарды байланыштырат|Проводящие волокна соединяют области мозга
Каптал карынчалар|Боковые желудочки|Ventriculi laterales|Жарым шарлардын тереңинде|В глубине полушарий|Мээ-жүлүн суюктугун камтыйт|Содержат спинномозговую жидкость
Үчүнчү карынча|Третий желудочек|Ventriculus tertius|Ортоңку сызыкта|По средней линии|Каптал карынчалардан суюктукту кабыл алат|Получает ликвор из боковых желудочков
Мээче|Мозжечок|Cerebellum|Чоң мээнин арт жагында|Под затылочными долями|Кыймылдарды координациялайт|Координирует движения
Мээ сөңгөгү|Ствол мозга|Truncus encephali|Жүлүндүн үстүндө|Над спинным мозгом|Дем алууну жөнгө салууга катышат|Участвует в регуляции дыхания
Суу түтүгү жана төртүнчү карынча|Водопровод мозга и четвёртый желудочек|Aqueductus mesencephali|Мээ сөңгөгүнүн жанында|Вдоль ствола мозга|Жүлүн суюктугун өткөрөт|Обеспечивают отток ликвора`,({lobe,tube,flow})=>{
   for(const sign of [-1,1]){
     for(const i of [0,1]){
       lobe(i,i?0xffdbb1:0xb56860,[sign*.665,.08,0],[.67,1.08,1.4],(x,y,z)=>{
         const f=1-(i?.17:0)-.115*exp(-9*sin(10*z+2*sin(4*x)+3*y)**2)-.07*exp(-11*sin(9*y+2*z+3*x)**2);
         return [f*x,y*f+.15*x*sign,z*f];
       },i?.62:.46,i,44);
     }
     const arc=[[.44*sign,-.31,.18],[.53*sign,-.19,-.62],[.41*sign,.2,-.5],[.32*sign,.31,.1],[.34*sign,.14,.62]];
     tube(2,0x588abd,arc,.123,2,42);
     const path=[arc[3],[.16*sign,.14,.15],[0,.06,.09],[0,-.27,0]];
     tube(2,0x588abd,path.slice(0,3),.064);flow(2,0xb2eefa,path,3,.043);
   }
   lobe(3,blue,[0,-.1,.01],[.075,.27,.28]);
   for(const sign of [-1,1]){
     lobe(4,0xb96761,[sign*.39,-.78,-.71],[.46,.39,.57],(x,y,z)=>{
       const f=1-.079*exp(-6*sin(21*y+2*x+z)**2);
       return [x*f,y,z*f];
     },1,4,38);
   }
   tube(5,0xd99a79,[[0,-.34,.06],[0,-.62,-.02],[0,-.95,-.14],[0,-1.6,-.25]],.162,5);
   lobe(5,0xebad83,[0,-.77,.032],[.27,.245,.21]);
   const csf=[[0,-.24,-.06],[0,-.45,-.19],[0,-.76,-.3],[0,-1.09,-.37]];
   tube(6,blue,csf,.05,7);
   lobe(6,blue,[0,-.85,-.326],[.112,.192,.084],undefined,1,7);
   flow(6,0xb2eefa,csf,4,.053);
 });
 specimen('Eye','visualPath','Көз · жарыктын жолу|Глаз · ход лучей',`
Мүйүз чел|Роговица|Cornea|Көздүн алдында|Спереди глаза|Жарыкты сындырат|Преломляет падающие лучи
Түстүү чел жана карек|Радужка и зрачок|Iris et pupilla|Чечекейдин алдында|Перед хрусталиком|Каректин көлөмүн өзгөртөт|Определяет диаметр отверстия для света
Чечекей|Хрусталик|Lens|Каректин артында|За зрачком|Нурлардын багытын өзгөртөт|Уточняет фокусировку лучей
Айнек сымал дене|Стекловидное тело|Corpus vitreum|Чечекейдин артында|За хрусталиком|Жарыкты торчого өткөрөт|Проводит свет к сетчатке
Торчо|Сетчатка|Retina|Көздүн ички бетинде|На внутренней поверхности глаза|Жарыкты нервдик сигналга айландырат|Преобразует свет в нервный сигнал
Көрүү нерви|Зрительный нерв|Nervus opticus|Көздүн артында|Позади глаза|Сигналды мээге жеткирет|Передаёт сигналы к мозгу
Жарык нурлары|Световые лучи||Карек аркылуу|Через зрачок|Торчодо бир чекитке чогулат|Сходятся в точке на сетчатке`,({T,add,lobe,shell,tube,flow})=>{
   // Two curved faces with an aqueous chamber between the cornea and iris.
   // A solid ellipsoid here would cut across the lens and capture its picks.
   const dome=Array.from({length:21},(_,k)=>.002+.811*k/20);
   const arc=(r,d)=>[-.22-Math.sqrt(1.02**2-r*r)+d,r];
   shell(0,0x8ae2fd,[...dome.map(r=>arc(r,0)),...dome.reverse().map(r=>arc(r,.061))],(x,y,z)=>[y,-x,z],.36);
   shell(1,0x249b96,[[-.86,.72],[-.79,.72],[-.79,.31],[-.86,.31]],(x,y,z)=>[y,-x,z]);
   lobe(2,0xaadbf2,[-.62,0,0],[.156,.53,.53],undefined,.6);
   lobe(3,0x97d5fa,[.12,0,0],[1,1.08,1.08],(x,y,z)=>[x<0?x*(.73-.16*exp(-6*(y*y+z*z))):x,y,z],.12);
   const retina=Array.from({length:29},(_,k)=>.011+2.24*k/28);
   shell(4,0xd88d68,[...retina.map(a=>[.12+1.16*cos(a),1.16*sin(a)]).reverse(),...retina.map(a=>[.12+1.09*cos(a),1.09*sin(a)])],(x,y,z)=>[y,-x,z],.31);
   tube(5,cream,[[1.14,-.35,0],[1.44,-.45,.02],[1.81,-.63,-.1]],.138);
   for(const y of [-.33,0,.33]){
     const path=[[-1.83,y,0],[-1.2,y,0],[-.62,.70*y,0],[1.21,0,0]];
     for(let k=1;k<4;k++)tube(6,0xffdc4c,path.slice(k-1,k+1),.012,-1,2);
     for(let k=1;k<4;k++)flow(6,0xffeb65,path.slice(k-1,k+1),1,.034,t=>{
       const x=-1.83+3.04*t;
       return x>=path[k-1][0]&&x<path[k][0]?(x-path[k-1][0])/(path[k][0]-path[k-1][0]):-1;
     });
   }
 },{extent:1.55});

 specimen('Joint','skeleton','Муун · сөөктүн түзүлүшү|Сустав · строение кости',`
Тыгыз зат|Компактное вещество|Substantia compacta|Сөөктүн сырткы бөлүгүндө|Снаружи кости|Жүккө туруштук берет|Противостоит нагрузке
Кемик зат|Губчатое вещество|Substantia spongiosa|Сөөктүн учтарында|В эпифизах|Жүктү сөөк устунчаларына бөлүштүрөт|Распределяет нагрузку по трабекулам
Сөөк чучугу|Костный мозг|Medulla ossium|Сөөктүн көңдөйүндө|В костномозговой полости|Сары чучук майды сактайт|Жёлтый мозг запасает жир
Муун кемирчеги|Суставной хрящ|Cartilago articularis|Муун бетинде|На суставной поверхности|Сүрүлүүнү азайтат|Уменьшает трение
Байламта|Связка|Ligamentum|Муундун капталында|Сбоку сустава|Сөөктөрдү бириктирет|Соединяет кости и направляет движение`,({shell,lobe,tube,animate})=>{
   // Lateral teaching view of a hinge. Rotate about the centre of the head.
   const turn=t=>.47*(1-cos(tau*t));
   function hinge(o){const {x,y}=o.position;animate(t=>{
     const a=turn(t);
     o.position.x=x*cos(a)-y*sin(a);o.position.y=x*sin(a)+y*cos(a);o.rotation.z=a;
   })}
   for(const sign of [-1,1]){
     const edge=sign>0?.18:.55;
     const shaft=shell(0,cream,[[edge,.47],[edge+.18,.43],[.91,.268],[1.6,.245],[1.6,.143],[.95,.143],[edge,.29]],(x,y,z)=>[x,sign*y,z*sign]);
     const marrow=lobe(2,0xedaa49,[0,sign*1.13,0],[.143,.49,.143]);
     const head=lobe(1,0xe9b276,[0,sign*(edge+.03),0],[.436,.29,.421],(x,y,z)=>[x,y+.07*sin(22*x)*sin(25*z),z]);
     if(sign<0){hinge(shaft);hinge(marrow);hinge(head)}
   }
   lobe(3,0xa0d8df,[0,0,0],[.479,.419,.475],undefined,.52,0);
   lobe(1,tip,[0,0,0],[.433,.38,.429],(x,y,z)=>[x,y*(1+.035*sin(15*x)*cos(16*z)),z]);
   const cup=lobe(3,0x70c0cb,[0,-.476,0],[.477,.055,.446],(x,y,z)=>[x,y+3.8*(x*x+z*z),z]);
   hinge(cup);
   for(const z of [-.49,.49]){
     const band=tube(4,0xe2c48c,[[0,.12,z],[0,-.34,z],[0,-.69,z*.86]],.06);
     hinge(band);
   }
 });
 specimen('Impulse','brain','Нерв жана булчуң|Нерв и мышца',`
Дендриттер|Дендриты|Dendrita|Нейрондун денесинде|У тела нейрона|Башка клеткалардан сигнал алат|Принимают сигналы от других клеток
Нейрон денеси|Тело нейрона|Soma|Дендриттер менен аксондун ортосунда|Между дендритами и аксоном|Сигналдарды бириктирет|Интегрирует входящие сигналы
Аксон|Аксон|Axon|Нейрондон булчуңга чейин|От нейрона к мышце|Импульсту өткөрөт|Проводит нервный импульс
Миелин|Миелин|Myelinum|Аксондун айланасында|Вокруг аксона|Сигналдын өтүшүн тездетет|Ускоряет проведение сигнала
Синапс|Нервно-мышечный синапс|Synapsis neuromuscularis|Аксон менен булчуңдун ортосунда|Между аксоном и мышцей|Булчуңга сигнал берет|Передаёт сигнал мышечному волокну
Булчуң талчалары|Мышечные волокна|Fibrae musculares|Булчуңда|В мышце|Козголуудан кийин жыйрылат|После возбуждения укорачиваются`,({lobe,tube,flow,animate})=>{
   for(let i=0;i<7;i++){
     const a=2.9*i/6;
     const tip=[-.88-.54*cos(a),.77+.49*sin(a),.31*cos(3*a)];
     tube(0,0xe6ab67,[[-.86,.71,0],[-.88-.33*cos(a),.77+.39*sin(a),0],tip],.045,0,9);
     for(const j of [-1,1])tube(0,0xd99151,[tip,[tip[0]+j*.14,tip[1]+.23,tip[2]-.1]],.022,0,4);
   }
   lobe(1,0xe6a656,[-.86,.71,0],[.36,.32,.28],(x,y,z)=>[x*(1+.16*sin(y*7)),y,z]);
   const path=Array.from({length:23},(_,i)=>[-.89+i*.088,.65-i*.044-.12*sin(i*.32),0]);
   tube(2,0xeba345,path,.064);
   for(let i=3;i<20;i+=3)tube(3,0xf2e1b2,path.slice(i,i+3),.109,3,8,.76);
   for(let j=-1;j<=1;j++){
     const end=[1+j*.26,-.75,j*.13];
     const branch=[path.at(-1),[1+j*.15,-.52,j*.1],end];
     tube(4,tip,branch,.04);lobe(4,tip,end,[.117,.085,.091]);
     flow(2,0x00e9fb,[...path,...branch.slice(1)],1,.094,t=>t<.52?t/.52:-1);
   }
   for(let j=0;j<9;j++){
     const a=tau*j/9;
     const fibre=lobe(5,j%2?red:rose,[.27,-1.12+.18*cos(a),.18*sin(a)],[1.36,.094,.094],(x,y,z)=>[x,y*(1+.055*sin(80*x)),z],1,5,22);
     animate(t=>{const f=t<.52?0:sin(Math.PI*(t-.52)/.48)**2;fibre.scale.set(1-.23*f,1+.12*f,1+.12*f)});
   }
 },{section:false});
 specimen('Leaf','plant','Жалбырак · фотосинтез|Лист · фотосинтез',`
Эпидермис|Эпидермис|Epidermis|Жалбырактын бетинде|На поверхности листа|Жалбыракты коргойт|Защищает лист
Мезофилл|Мезофилл|Mesophyllum|Эки беттин ортосунда|Между слоями эпидермиса|Аба мейкиндиктери газ алмашууга көмөктөшөт|Воздушные полости способствуют газообмену
Хлоропласттар|Хлоропласты|Chloroplasti|Мезофилл клеткаларында|В клетках мезофилла|Жарык энергиясын химиялык энергияга айландырууга катышат|Преобразуют энергию света в химическую энергию
Оозчо|Устьице|Stoma|Төмөнкү эпидермисте|В нижнем эпидермисе|Газ алмашууну жөнгө салат|Регулирует газообмен
Жарык|Свет||Жалбырактын үстүндө|Над листом|Фотосинтезге энергия берет|Служит источником энергии для фотосинтеза
Газ алмашуу|Газообмен|CO₂ / O₂|Оозчо аркылуу|Через устьице|Жарыкта фотосинтез басымдуу болгондо CO₂ кирип, O₂ чыгат|При преобладании фотосинтеза CO₂ поступает внутрь, O₂ выходит наружу`,({lobe,flow})=>{
   for(let k=-3;k<=3;k++){
     const x=.395*k;
     lobe(0,0xb0d96f,[x,.81,0],[.251,.14,.52]);
     if(k)lobe(Math.abs(k)===1?3:0,k===1||k===-1?0x387b38:0x9ccb66,[x,-.77,0],[.26,.145,.52]);
     lobe(1,0x90bd4a,[x,.32,0],[.195,.43,.26],undefined,.52);
     for(let j=0;j<4;j++)lobe(2,0x296f20,[x+.095*cos(j*3),.074+.17*j,.157],[.071,.086,.044],undefined,1,2,8);
     if(k)lobe(1,0x77a342,[x,-.32,.13*sin(k)],[.232,.237,.28],(x,y,z)=>[x+.3*y,y+.15*cos(x*4),z]);
     if(k%2)flow(4,0xffec3a,[[x+.13,1.48,0],[x,.35,.13]],2,.046);
   }
   flow(5,0x3475da,[[-.11,-1.5,0],[-.07,-.75,0],[-.11,-.17,0]],4);
   flow(5,0xfa6455,[[.11,-.17,0],[.07,-.75,0],[.11,-1.5,0]],4);
 });

 specimen('Breath','lungs','Дем алуу · диафрагма|Дыхание · диафрагма',`
Кекиртек|Трахея|Trachea|Бронхтордун алдында|Над бронхами|Абаны өткөрөт|Проводит воздух
Бронхтор|Бронхи|Bronchi|Өпкөнүн ичинде|Внутри лёгких|Аба майда бутактарга тарайт|Распределяют воздух по ветвям
Бронхиолалар|Бронхиолы|Bronchioli|Бронхтордун уч жагында|В конце бронхиального дерева|Альвеолаларга аба жеткирет|Доставляют воздух к альвеолам
Өпкө|Лёгкие|Pulmones|Көкүрөк көңдөйүндө|В грудной полости|Дем алганда кеңейет|Расширяются на вдохе
Диафрагма|Диафрагма|Diaphragma|Өпкөнүн астында|Под лёгкими|Жыйрылганда төмөн түшүп көкүрөк көңдөйүн кеңейтет|При сокращении опускается и увеличивает объём грудной полости`,({lobe,tube,flow,animate})=>{
   const volume=t=>(1-cos(t*tau))/2;
   tube(0,cream,[[0,1.54,0],[0,.58,.08]],.126,0,10,.64);
   for(const s of [-1,1]){
     const p=[s*.62,.12,.09];
     const lung=lobe(3,rose,[s*.74,.02,0],[.645,1.09,.67],(x,y,z)=>[x*(1-.33*y),y+.15*x*s,z*(1-.28*y)],.31);
     animate(t=>{const v=volume(t);lung.scale.set(1+.065*v,1+.104*v,1+.09*v);lung.position.y=.08-.11*v});
     tube(1,tip,[[0,.58,.08],p],.098);
     for(let k=0;k<4;k++){
       const end=[s*(.8+.18*sin(k*3)),.73-k*.46,.18*cos(k)];
       tube(1,cream,[p,end],.064);
       for(const j of [-1,1]){
         tube(2,cream,[end,[end[0]+.23*s*j,end[1]+.12*j,end[2]+.14]],.034);
       }
     }
     const path=[[0,1.54,.15],[0,.58,.22],[s*.62,.12,.2],[s*1.1,-.63,0]];
     flow(1,0x37d9ff,path,5,.051,t=>.999*(1-cos(t*tau))/2);
   }
   const d=lobe(4,0xba5a47,[0,-1.43,0],[1.53,.48,.87],(x,y,z)=>[x,.105*y+.59*(1-x*x-z*z)+.15*sin(4*x)**2,z]);
   animate(t=>d.scale.y=1-.72*volume(t));
 },{section:false,measure:['f (min⁻¹)',15,8,24,1,'T = 60/f',n=>60/n],duration:n=>60/n});
 specimen('Golgi','cell','Клетка · белок ташуу|Клетка · транспорт белка',`
Эндоплазмалык тор|Шероховатая ЭПС|Reticulum endoplasmaticum|Ядронун жанында|Возле ядра|Рибосомаларда синтезделген белокторду кабыл алат|Принимает белки, синтезированные связанными рибосомами
Транспорттук көбүкчө|Транспортная везикула|Vesicula|Тор менен Гольджи аппаратынын ортосунда|Между ЭПС и аппаратом Гольджи|Белокту цистернага жеткирет|Доставляет белок в цистерну
Гольджи аппараты|Аппарат Гольджи|Complexus golgiensis|Цитоплазмада|В цитоплазме|Белокторду өзгөртүп бөлүштүрөт|Модифицирует и сортирует белки
Секреттик көбүкчө|Секреторная везикула|Vesicula secretoria|Гольджи аппаратынан кийин|После аппарата Гольджи|Белокту клетканын кабыкчасына ташыйт|Переносит белок к плазматической мембране`,({lobe,flow})=>{
   for(let k=0;k<5;k++){
     lobe(2,0xdf9952,[.36,.04-.21*k,0],[.94-.06*k,.087,.55],(x,y,z)=>[x,y+2*x*x+.26*cos(7*x+2*z),z]);
     if(k>2)continue;
     lobe(0,0x528ac7,[-.65,1.3-.23*k,0],[.85,.098,.58],(x,y,z)=>[x,y+.68*sin(4*x),z]);
     for(let j=0;j<7;j++)lobe(0,cream,[-1.31+.211*j,1.31-.23*k,.51-.032*(j-3)**2],[.054,.054,.054],undefined,1,0,7);
   }
   flow(1,0x92e3ff,[[.14,.86,0],[.65,.71,0],[.91,.27,0]],3,.107);
   flow(3,tip,[[.28,-.84,0],[-.11,-1.13,0],[-1.23,-1.26,0]],4,.115);
 },{section:false});
 specimen('Weather','relief','Атмосфера · тоолордогу жаан|Атмосфера · горные осадки',`
Тоо кыркасы|Хребет||Аба агымынын жолунда|На пути воздушной массы|Абаны жогору көтөрүлүүгө мажбурлайт|Вынуждает воздух подниматься
Нымдуу аба|Влажный воздух||Шамал жакта|На наветренном склоне|Көтөрүлгөндө кеңейип муздайт|При подъёме расширяется и охлаждается
Булут|Облако||Шамал жакта|На наветренном склоне|Каныккан абада суу буусу тамчыга айланат|При насыщении пар конденсируется в капли
Жаан|Дождь||Булуттун астында|Под облаками|Чоң тамчылар жерге түшөт|Укрупнившиеся капли выпадают на склон
Кургак аба|Сухой воздух||Шамал тийбеген жакта|На подветренном склоне|Төмөн түшкөндө жылыйт|При спуске сжимается и нагревается`,({lobe,flow})=>{
   lobe(0,0x507e4c,[0,-.89,0],[1.6,1.45,.99],(x,y,z)=>[x,y>0?y*exp(-5*x*x)*(.93+.05*cos(16*z+8*x)):.14*y,z]);
   const wind=[[-1.65,-.24,0],[-.85,.42,0],[0,1,0]];
   flow(1,0x74daff,wind,7);
   flow(4,0xffba59,[[0,1,0],[.72,.51,0],[1.53,-.43,0]],8);
   for(let i=0;i<7;i++){
     const x=-1.22+i*.133;
     lobe(2,0xffffff,[x,.72+.08*sin(4*i),.22*cos(i)],[.274,.19,.23],undefined,.87);
     flow(3,0x409aea,[[x,.58,.18],[x,-.68+1.2*exp(-2*x*x),.18]],3,.028);
   }
 },{section:false,subject:'geography'});

 // Circular teaching orbits, relative sidereal years, rendered radii not to scale.
 const space={subject:'geography',section:false};
 specimen('Orbit','day','Планеталар · орбиталар|Планеты · орбиты',`
Күн|Солнце|Sol|Борбордо|В центре|Тартылуу күчү планеталарды орбитада кармайт|Удерживает планеты на орбитах
Меркурий|Меркурий|Mercurius|Биринчи орбита|Первая орбита|Күндү 88 күндө айланат|Обращается вокруг Солнца за 88 суток
Чолпон|Венера|Venus|Экинчи орбита|Вторая орбита|Өз огунда тескери багытта айланат|Вращается вокруг оси в обратном направлении
Жер|Земля|Terra|Үчүнчү орбита|Третья орбита|Жылдын узактыгын аныктайт|Оборот вокруг Солнца задаёт год
Марс|Марс|Mars|Төртүнчү орбита|Четвёртая орбита|Күндү 687 күндө айланат|Обращается за 687 суток
Юпитер|Юпитер|Iuppiter|Бешинчи орбита|Пятая орбита|Күндү болжол менен 12 жылда айланат|Обращается примерно за 12 лет
Сатурн|Сатурн|Saturnus|Алтынчы орбита|Шестая орбита|Муз бөлүкчөлөрүнөн турган шакектери бар|Окружён кольцами ледяных частиц
Уран|Уран|Uranus|Жетинчи орбита|Седьмая орбита|Айлануу огу орбита тегиздигине жакын|Ось вращения почти лежит в плоскости орбиты
Нептун|Нептун|Neptunus|Сегизинчи орбита|Восьмая орбита|Күндү болжол менен 165 жылда айланат|Обращается примерно за 165 лет`,({T,add,lobe,animate,n})=>{
   const sun=lobe(0,0xffad30,[0,0,0],[.16,.16,.16]);
   sun.userData.light=0xff7f12;
   const colors=[0xaaa6a2,0xffbb6c,0x379be8,0xd66742,0xdfae7d,0xeebd8d,0x9febe8,0x3881e5];
   [87.97,224.7,365.256,686.98,4332.6,10759,30687,60190].forEach((period,i)=>{
     const p=i+1,r=.28+i*.183,s=[.036,.055,.06,.049,.11,.082,.073,.072][i];
     add(p,new T.TorusGeometry(r,.003,5,96),0x5085ae,.53);
     const planet=lobe(p,colors[i],[0,0,0],[s,s,s],undefined,1,p,13);
     const mark=lobe(p,0xe7e0c6,[0,0,0],[.024,.016,.014],undefined,1,p,6);
     const ring=i===5?add(p,new T.RingGeometry(.105,.142,44),tip):null;
     if(ring)ring.rotation.x=1.07;
     animate(t=>{
       const a=i*2.4+t*tau*365.256*n/period;
       planet.position.set(r*cos(a),r*sin(a),0);
       if(ring)ring.position.copy(planet.position);
       // Surface marker is deliberately slowed independently from orbital time.
       const b=t*tau*(i===1||i===6?-1:1);
       mark.position.copy(planet.position);mark.position.z=s*cos(b);
       if(i===6)mark.position.y+=s*sin(b);else mark.position.x+=s*sin(b);
     });
   });
 },{...space,measure:['N (yr)',1,1,12,1,'t (d) ≈ 365.256 N',n=>365.256*n],duration:n=>12*n});
 const orbitModel=lessons.at(-1);
 orbitModel.oneShot=true;
 orbitModel.note=['Орбиталар тегерек деп алынган. Масштаб жана октук айлануу ылдамдыгы шарттуу.','Орбиты приняты круговыми. Расстояния, размеры и скорость осевого вращения условны.'];
 const moon=(t,node)=>{
   const a=tau*t,h=sin(a-node*tau/360)*sin(5.145*tau/360);
   const x=cos(a)*Math.sqrt(1-h*h),y=sin(a)*Math.sqrt(1-h*h);
   return {x,y,h,fraction:(1-x)/2,separation:Math.acos(Math.abs(x))*360/tau};
 };
 specimen('Luna','day','Ай · фазалар жана тутулуу|Луна · фазы и затмения',`
Жер|Земля|Terra|Орбитанын борборунда|В центре схемы|Жердин көлөкөсүнө киргенде Ай тутулат|В тени Земли происходит лунное затмение
Ай|Луна|Luna|Жердин айланасында|Вокруг Земли|Көрүнгөн жарык бөлүгү фазага жараша өзгөрөт|Доля видимой освещённой части определяет фазу
Күн нурлары|Солнечные лучи||Оңдон солго|Справа налево|Ай Күндү жапканда Күн тутулат|Солнечное затмение возможно при перекрытии Солнца Луной
Жерден көрүнүшү|Вид с Земли||Төмөнкү оң бурчта|Справа внизу|Жарык бөлүгү чагылдырылган нурду көрсөтөт|Светлая часть показывает отражённый свет`,({T,add,lobe,flow,animate,n})=>{
   const earth=lobe(0,0x3385db,[0,0,0],[.36,.36,.36]);
   const body=lobe(1,0xe4e6ec,[0,0,0],[.143,.143,.143]);
   add(1,new T.TorusGeometry(1.05,.005,5,104),0x829ace,.52);
   const view=lobe(3,0xffffff,[1.07,-1.12,0],[.327,.327,.327],undefined,1,3,42);
   for(const o of [earth,body,view]){
     const pos=o.geometry.attributes.position;
     const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3);
     o.geometry.setAttribute('color',rgb);o.material.vertexColors=true;
     animate(t=>{
       const {x,y,h,separation}=moon(t,n);
       body.position.set(1.05*x,1.05*y,1.05*h);
       const shaded=x<0&&separation<.45;
       for(let j=0;j<pos.count;j++){
         const dot=o===view?pos.getX(j)*Math.sqrt(1-x*x)*Math.sign(y)-pos.getZ(j)*x:pos.getX(j);
         const lit=dot>0;
         const k=lit?1:.034;
         if(o!==earth&&shaded&&lit)rgb.setXYZ(j,.45,.05,.011);
         else rgb.setXYZ(j,k,k,k);
       }
       rgb.needsUpdate=true;
     });
   }
   for(const y of [-.47,0,.47])flow(2,0xffd468,[[1.59,y,0],[1.21,y,0]],3,.029,t=>t*6);
 },{...space,measure:['Ω (°)',0,0,180,5,'|β₀| = asin(|sin Ω sin i|)',n=>moon(0,n).separation],duration:()=>20});
 const lunar=lessons.at(-1);
 lunar.readouts=lunar.instrument=(t,n)=>{
   const {x,fraction,separation}=moon(t,n);
   return [['t',29.53*t,'d'],['F',100*fraction,'%'],['δ',separation,'°'],[x>=0?'☉':'☾',separation<.45?1:0,'']];
 };
 lunar.note=['Оңдо Күн, төмөндө Айдын фазасы. Ω — түйүндүн багыты, i = 5,145°. δ < 0,45° болгондо тутулуу белгиси 1 болот. Бул болжолдуу схема.','Солнце справа, фаза внизу. Ω — направление узла, i = 5,145°. При δ < 0,45° индикатор затмения равен 1. Условный порог, не прогноз затмений.'];

 w.AG32_BUILD?.(specimen,lessons);
 w.AG31_DETAILS=lessons;
})(globalThis);

// Bilingual landmarks for the standalone organ atlas. The model still owns
// both names and the explanation. Lookup by label survives a change of mesh order.
(()=>{
 const landmarks=new Map(`
Правое предсердие|Atrium dextrum|Көңдөй веналар менен оң карынчанын ортосунда|Между полыми венами и правым желудочком
Правый желудочек|Ventriculus dexter|Оң дүлөйчө менен өпкө сөңгөгүнүн ортосунда|Между правым предсердием и лёгочным стволом
Левое предсердие|Atrium sinistrum|Өпкө веналары ачылган жүрөктүн арткы бөлүгүндө|Сзади у основания сердца, у устьев лёгочных вен
Левый желудочек|Ventriculus sinister|Сол дүлөйчөнүн астында, жүрөктүн учуна чейин созулат|Под левым предсердием, образует верхушку сердца
Миокард|Myocardium|Жүрөктүн ички жана сырткы кабыктарынын ортосунда|Между эндокардом и эпикардом
Трёхстворчатый клапан|Valva tricuspidalis|Оң дүлөйчө менен оң карынчанын ортосунда|Между правыми предсердием и желудочком
Митральный клапан|Valva mitralis|Сол дүлөйчө менен сол карынчанын ортосунда|Между левыми предсердием и желудочком
Аортальный клапан|Valva aortae|Сол карынчадан аортага чыга бериште|На выходе из левого желудочка в аорту
Клапан лёгочного ствола|Valva trunci pulmonalis|Оң карынчадан өпкө сөңгөгүнө чыга бериште|У перехода правого желудочка в лёгочный ствол
Аорта|Aorta|Сол карынчадан башталып, көкүрөк жана курсак көңдөйлөрү аркылуу өтөт|От левого желудочка через грудную и брюшную полости
Лёгочные артерии|Arteriae pulmonales|Өпкө сөңгөгүнөн эки өпкөгө тарайт|От лёгочного ствола к корням обоих лёгких
Лёгочные вены|Venae pulmonales|Өпкөдөн сол дүлөйчөгө келет|От лёгких к левому предсердию
Верхняя полая вена|Vena cava superior|Оң дүлөйчөгө жогору жактан ачылат|Впадает в правое предсердие сверху
Коронарные сосуды|Vasa coronaria|Жүрөктүн бетинде жана миокарддын ичинде|На поверхности сердца и в толще миокарда
Нижняя полая вена|Vena cava inferior|Көкөттөн өтүп, оң дүлөйчөгө төмөн жактан ачылат|Через диафрагму к правому предсердию снизу
Ветви дуги аорты|Rami arcus aortae|Аорта жаасынан баш жана кол тарапка кетет|От дуги аорты в сторону головы и рук
Притоки верхней полой вены||Баш, кол жана көкүрөктөн жогорку көңдөй венага келет|От головы, рук и грудной клетки к верхней полой вене
Дыхательные пути||Кекиртектен бронхтор аркылуу өпкөгө өтөт|От трахеи через бронхи внутрь лёгких
Правое лёгкое|Pulmo dexter|Көкүрөктүн оң жагында, көкөттүн үстүндө|Справа от средостения над диафрагмой
Левое лёгкое|Pulmo sinister|Көкүрөктүн сол жагында, жүрөккө жанаша|Слева от средостения, рядом с сердцем
Сосуды лёгких|Vasa pulmonalia|Өпкө тамырынан альвеолалардын айланасына чейин|От корня лёгкого до капилляров вокруг альвеол
Трахея|Trachea|Кекиртек капкагынан төмөн, кызыл өңгөчтүн алдында|Под гортанью, спереди от пищевода
Бронхи|Bronchi|Кекиртектен эки өпкөгө бутактанат|Ветвятся от трахеи в правое и левое лёгкое
Правая верхняя доля|Lobus superior pulmonis dextri|Оң өпкөнүн горизонталдуу жаракасынын үстүндө|Над горизонтальной щелью правого лёгкого
Правая средняя доля|Lobus medius pulmonis dextri|Оң өпкөнүн эки жаракасынын ортосунда|Между горизонтальной и косой щелями справа
Правая нижняя доля|Lobus inferior pulmonis dextri|Оң өпкөнүн кыйгач жаракасынын астында|Под косой щелью справа
Левая верхняя доля|Lobus superior pulmonis sinistri|Сол өпкөнүн кыйгач жаракасынын үстүндө|Над косой щелью слева
Левая нижняя доля|Lobus inferior pulmonis sinistri|Сол өпкөнүн кыйгач жаракасынын астында|Под косой щелью слева
Лобные доли|Lobi frontales|Борбордук жылганын алдында|Кпереди от центральной борозды
Мозжечок|Cerebellum|Мээ сөңгөгүнүн артында, желке бөлүктөрүнүн астында|Позади ствола мозга под затылочными долями
Ствол мозга|Truncus encephali|Жүлүн менен аралык мээнин ортосунда|Между спинным и промежуточным мозгом
Теменные доли|Lobi parietales|Борбордук жылганын артында|Кзади от центральной борозды
Височные доли|Lobi temporales|Каптал жылганын астында|Под латеральной бороздой
Затылочные доли|Lobi occipitales|Чоң мээнин жарым шарларынын арткы бөлүгүндө|В задней части полушарий большого мозга
Белое вещество|Substantia alba|Жарым шарлардын кыртышынын астында|В глубине полушарий под корой
Внутренние структуры||Жарым шарлардын тереңинде, карынчаларга жакын|В глубине полушарий, вблизи желудочков
Череп|Cranium|Омуртка тутумунун үстүндө, атлантка туташат|Над позвоночником, соединяется с атлантом
Позвоночник|Columna vertebralis|Баш сөөгүнүн негизинен жамбашка чейин|От основания черепа до таза
Грудная клетка|Thorax|Кабыргалар омурткалардан төш тарапка ийилет|Рёбра огибают грудную полость от позвоночника к грудине
Тазовые кости|Ossa coxae|Куймулчактын эки жагында, сан сөөктөрүнө туташат|По бокам крестца, сочленяются с бедренными костями
Плечевой пояс|Cingulum pectorale|Колду тулку бойго туташтырган далы жана акырек сөөктөрү|Лопатки и ключицы между туловищем и свободной частью руки
Плечи и предплечья||Ийин муунунан билек муунуна чейин|От плечевого до лучезапястного сустава
Кисти|Manus|Билектен манжалардын учуна чейин|От запястья до кончиков пальцев
Бёдра и голени||Жамбаш муунунан кызыл ашыкка чейин|От тазобедренного до голеностопного сустава
Стопы|Pedes|Кызыл ашык муунунун төмөн жагында|Ниже голеностопных суставов
Пищевод|Oesophagus|Кулкундан көкөт аркылуу ашказанга өтөт|От глотки через диафрагму к желудку
Желудок|Gaster|Кызыл өңгөч менен он эки эли ичегинин ортосунда|Между пищеводом и двенадцатиперстной кишкой
Двенадцатиперстная кишка|Duodenum|Ашказандан кийин, уйку безинин башын айланта жайгашат|За желудком, огибает головку поджелудочной железы
Тощая кишка|Jejunum|Он эки эли ичегиден кийин, ичке ичегинин ортоңку бөлүгүндө|Средний отдел тонкой кишки после двенадцатиперстной
Подвздошная кишка|Ileum|Ичке ичегинин акыркы бөлүгү, сокур ичегиге ачылат|Конечный отдел тонкой кишки, впадает в слепую
Ободочная кишка|Colon|Сокур ичегиден түз ичегиге чейин|Между слепой и прямой кишкой
Прямая кишка|Rectum|Кичи жамбашта, сигма сымал ичегиден кийин|В малом тазу после сигмовидной кишки
Аппендикс|Appendix vermiformis|Сокур ичегиден башталат|Отходит от слепой кишки
Поджелудочная железа|Pancreas|Ашказандын артында, он эки эли ичеги менен көк боордун ортосунда|Позади желудка, между двенадцатиперстной кишкой и селезёнкой
Печень|Hepar|Көкөттүн астында, көбүнчө оң тарапта|Под диафрагмой, преимущественно справа
Жёлчный пузырь|Vesica biliaris|Боордун төмөнкү бетинде|На нижней поверхности печени
Сетчатка|Retina|Көз алмасынын ички бетинде|Выстилает глазное яблоко изнутри
Зрительные нервы|Nervi optici|Көздөн көрүү нервдеринин кайчылашына чейин|От глаз до зрительного перекрёста
Хиазма|Chiasma opticum|Мээнин түбүндө, гипофиздин үстүндө|У основания мозга над гипофизом
Зрительные тракты|Tractus optici|Кайчылаштан каптал тизече сымал денелерге чейин|От перекрёста к латеральным коленчатым телам
Латеральные коленчатые тела|Corpora geniculata lateralia|Таламустун арткы бөлүгүнө жанаша|У задней части таламуса
`.trim().split('\n').map(line=>{const [ru,...rest]=line.split('|');return [ru,rest]}));
 globalThis.AG31_LANDMARKS=m=>m.atlasParts?.map(pair=>{
   const [ky,ru]=pair.split('|').map(text=>text.split(' — '));
   const [latin,placeKy,placeRu]=landmarks.get(ru[0])||[];
   return [ky[0],ru[0],latin,placeKy,placeRu,ky.slice(1).join(' — ').replace(/\.$/,''),ru.slice(1).join(' — ').replace(/\.$/,'')];
 });
})();
