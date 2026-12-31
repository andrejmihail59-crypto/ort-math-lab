// Standalone, schematic enlargements. Local coordinates are diagram units.
// A shell follows a section out and back so a lumen survives an oblique cut.
globalThis.AG32_BUILD=(register,lessons)=>{
 const {sin,cos,PI,exp}=Math,tau=2*PI,ivory=0xffe6b6,ochre=0xde9b53,red=0xcf434d,blue=0x4387db,teal=0x46c7c1,rose=0xd47a70;
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
 function add(id,parent,title,labels,build,options={}){
   register(id,parent,title,labels,build,options);
   const m=lessons.at(-1);
   m.note=options.caption?.split('|')||['Окуу схемасы. Өлчөмдөр жана убакыт шарттуу.','Учебная схема. Масштаб и время условны.'];
   m.stageLabels=options.stages?.map(s=>s.split('|'));
 }
 add('Tooth','digestion','Азуу тиш · кесилиш|Коренной зуб · срез',`
Эмаль|Эмаль|Enamelum|Таажынын сыртында|Снаружи коронки|Тишти сүрүлүүдөн коргойт|Защищает коронку от истирания
Дентин|Дентин|Dentinum|Эмалдын астында|Под эмалью|Тиштин негизин түзөт|Образует основу зуба
Пульпа|Пульпа|Pulpa dentis|Таажынын көңдөйүндө|В полости коронки|Тишти азыктандырат|Обеспечивает питание тканей
Кан тамырлар|Кровеносные сосуды|Vasa sanguinea|Тамыр каналдарында|В корневых каналах|Пульпага кан жеткирет|Снабжают пульпу кровью`,({shell,lobe,tube,flow})=>{
   const cusp=(x,y,z,a)=>[x,y+Math.max(0,y-.74)*.28*cos(4*a),z*.86];
   shell(0,0xfff8e6,[[.04,.68],[.32,.91],[.83,1],[1.18,.87],[1.3,.62],[1.22,.39],[1.07,.008],[.88,.008],[1.03,.5],[.92,.72],[.45,.75],[.04,.64]],cusp,.64);
   shell(1,ivory,[[-.35,.61],[.08,.65],[.53,.73],[.93,.68],[1.02,.5],[.87,.01],[.6,.01],[.58,.41],[.14,.42],[-.35,.31]],cusp);
   lobe(2,rose,[0,.17,0],[.43,.5,.34]);
   for(const side of [-1,1]){
     const axis=y=>side*(.32-.16*y+.04*sin(4*y));
     shell(1,ochre,[[-1.5,.078],[-1.23,.16],[-.48,.31],[-.05,.39],[-.05,.12],[-.6,.081],[-1.5,.047]],(x,y,z)=>[x+axis(y),y,z]);
     const path=seq(8,u=>{const y=-1.56+1.78*u;return [axis(y),y,0]});
     tube(3,red,path,.037);flow(3,0xffab94,path,4,.026,t=>t);
   }
 });
 add('Skin','visualPath','Тери · катмарлар|Кожа · слои',`
Эпидермис|Эпидермис|Epidermis|Сыртында|На поверхности|Тосмо түзөт|Образует защитный барьер
Дерма|Дерма|Dermis|Эпидермистин астында|Под эпидермисом|Териге бекемдик берет|Придаёт прочность коже
Май катмары|Подкожная клетчатка|Tela subcutanea|Дерманын астында|Под дермой|Жылуулукту сактайт|Ограничивает потерю тепла
Тер бези|Потовая железа|Glandula sudorifera|Дерманын тереңинде|В глубине дермы|Терди сыртка чыгарат|Выводит пот на поверхность
Кыл тамырлар|Капилляры|Vasa capillaria|Дермада|В дерме|Тканды азыктандырат|Питают ткань
Түк|Волос|Pilus|Фолликулда|В фолликуле|Тийүүнү сезүүгө катышат|Участвует в осязании`,({T,add,lobe,tube,flow})=>{
   for(const [i,y,h,c] of [[0,.79,.2,0xefba92],[1,.11,1.16,rose],[2,-.83,.72,ochre]]){
     const g=new T.BoxGeometry(2.7,h,1.42,24,4,12),p=g.attributes.position;
     for(let k=0;k<p.count;k++){
       const a=p.getY(k)+y;
       p.setY(k,a+.065*sin(p.getX(k)*9)*cos(p.getZ(k)*6)*exp(-9*(a-.69)**2));
     }
     g.computeVertexNormals();add(i,g,c,.43);
   }
   for(let k=0;k<9;k++)lobe(2,0xffd35c,[-1.18+.294*k,-.81+.07*sin(k),.47],[.163,.22,.207],undefined,1,3,8);
   const duct=seq(80,u=>[.63+.22*cos(9*PI*u),-.52+.43*u,.2*sin(9*PI*u)]).concat([[.85,.2,0],[.67,.49,0],[.74,.93,0]]);
   tube(3,teal,duct,.055,5,140);flow(3,0xc4fcff,duct,8,.058,t=>t);
   for(const d of [0,.27])tube(4,d?red:blue,seq(85,u=>[2.58*u-1.29,-.32+.81*Math.pow(sin(6*PI*u),8),-.2+d]),.033,6,144);
   tube(5,0x7c4840,[[-.46,-.42,.16],[-.52,.42,.1],[-.84,1.24,.04],[-1.02,1.56,.04]],.061);
   lobe(5,0x9a5543,[-.46,-.42,.16],[.132,.22,.13]);
 });
 add('Ear','visualPath','Кулак · үн|Ухо · передача звука',`
Угуу жолу|Слуховой проход|Meatus acusticus externus|Кулактын сырткы бөлүгүндө|В наружном ухе|Үндү тарсылдакка жеткирет|Проводит звук к перепонке
Тарсылдак|Барабанная перепонка|Membrana tympanica|Угуу жолунун аягында|На конце прохода|Үн басымынан термелет|Колеблется под действием звука
Угуу сөөкчөлөрү|Слуховые косточки|Ossicula auditus|Ортоңку кулакта|В среднем ухе|Термелүүнү сүйрү терезеге өткөрөт|Передают колебания к овальному окну
Үлүл|Улитка|Cochlea|Ички кулакта|Во внутреннем ухе|Термелүүнү нерв сигналына айландырат|Преобразует колебания в нервные сигналы
Жарым тегерек каналдар|Полукружные каналы|Canales semicirculares|Ички кулакта|Внутри височной кости|Баштын бурулушун сезүүгө катышат|Участвуют в восприятии вращения головы`,({shell,lobe,tube,flow,animate})=>{
   shell(0,rose,[[-1.65,.4],[-1.1,.31],[-.65,.35],[-.65,.29],[-1.1,.25],[-1.65,.34]],(x,y,z)=>[y,x+.09*sin(5*y),z],.5);
   const drum=lobe(1,ivory,[-.61,0,0],[.044,.36,.34]);drum.rotation.z=.26;
   animate(t=>drum.position.x=-.61+.032*sin(6*PI*t));
   [[[-.57,-.12,0],[-.46,.4,0],[-.3,.46,0]],[[-.31,.46,0],[-.16,.48,0],[-.09,.14,0]],[[0,.14,0],[.21,.26,0],[.23,.06,0],[0,.14,0]]].forEach((p,k)=>{
     const bone=tube(2,ivory,p,k===2?.035:.073);animate(t=>bone.position.x=(.03-.006*k)*sin(t*6*PI));
   });
   const spiral=seq(92,u=>[.86+(.56-.54*u)*cos(5*PI*u+PI),-.16+(.56-.54*u)*sin(5*PI*u+PI),.4*u]);
   tube(3,teal,spiral,.094,4,140);flow(3,0xffdf7f,spiral,4,.095,t=>t*2);
   for(let i=0;i<3;i++)tube(4,blue,seq(38,u=>[.55+.43*sin(tau*u)*cos(i*2),.26+.48*(1-cos(tau*u)),.43*sin(tau*u)*sin(i*2)]),.052,3,45);
   flow(0,0xffdd6e,[[-1.68,0,0],[-1.13,0,0],[-.7,0,0]],5,.044,t=>t*3);
 },{section:false});
 add('Stomach','digestion','Ашказан · бүктөмдөр|Желудок · складки',`
Булчуң дубалы|Мышечная стенка|Tunica muscularis|Былжыр челдин сыртында|Снаружи слизистой|Тамакты аралаштырат|Перемешивает пищу
Бүктөмдөр|Складки|Plicae gastricae|Ички бетинде|На внутренней поверхности|Кеңейүүгө мүмкүндүк берет|Позволяют стенке растягиваться
Чыга бериш|Привратник|Pylorus|Он эки эли ичегинин алдында|Перед двенадцатиперстной кишкой|Тамактын өтүшүн жөнгө салат|Регулирует опорожнение желудка`,({shell,animate})=>{
   const profile=[[-1.2,.21],[-.9,.34],[-.5,.67],[0,.92],[.51,.98],[.91,.78],[1.09,.4],[1.15,.23],[1.55,.21]];
   const rings=seq(42,u=>{
     const t=u*(profile.length-1),i=Math.min(profile.length-2,Math.floor(t));
     return profile[i].map((v,j)=>v+(profile[i+1][j]-v)*(t-i));
   });
   const shape=(x,y,z)=>[x+.46*sin(2.2*y)-.27*y*y,y,z*.8];
   const wall=shell(0,0xc05c59,[...rings,...rings.slice().reverse().map(([y,r])=>[y,r-.08])],shape,.43);
   const inner=([y,r],d)=>[y,r-d];
   const folds=shell(1,0xee9786,[...rings.map(p=>inner(p,.08)),...rings.slice().reverse().map(p=>inner(p,.115))],(x,y,z,a,i)=>{
     const k=i<rings.length?1:1-.055*(1+cos(13*a+.7*y));return shape(x*k,y,z*k);
   },1,3,90);
   shell(2,ochre,[[-1.33,.264],[-1.1,.25],[-1.1,.105],[-1.33,.105]],shape);
   for(const o of [wall,folds])animate(t=>o.scale.z=.96+.04*cos(tau*t));
 });
 add('Liver','digestion','Боор · бөлүкчө|Печень · долька',`
Гепатоциттер|Гепатоциты|Hepatocyti|Бөлүкчөнүн ичинде|В пластинках дольки|Зат алмашууга катышат|Участвуют в обмене веществ
Борбордук вена|Центральная вена|Vena centralis|Бөлүкчөнүн ортосунда|В центре дольки|Синусоиддерден кан алат|Собирает кровь синусоидов
Синусоиддер|Синусоиды|Vasa sinusoidea|Пластинкалардын ортосунда|Между пластинками|Канды борборго жеткирет|Проводят кровь к центру
Өт түтүкчөсү|Жёлчный проток|Ductulus bilifer|Бөлүкчөнүн четинде|На периферии дольки|Өттү кабыл алат|Собирает желчь`,({lobe,shell,tube,flow})=>{
   shell(1,blue,[[-.75,.22],[.75,.22],[.75,.14],[-.75,.14]]);
   for(let i=0;i<6;i++){
     const a=i*PI/3,point=(r,b=a)=>[r*cos(b),0,r*sin(b)];
     const path=[point(1.36),point(.86,a+.12),point(.22)];
     tube(2,red,path,.068);flow(2,0xff9875,path,4,.07,t=>t);
     for(let j=0;j<4;j++)lobe(0,0xcd805d,point(.38+.25*j,a+.52),[.14+.05*j,.34,.14+.05*j],undefined,.78,0,9);
     tube(3,0x7aae44,[point(1.46,a+.17),[1.46*cos(a+.17),.6,1.46*sin(a+.17)]],.072);
   }
 });
 // Articulation studies: passive single-plane range, not individual joint limits.
 for(const [id,title,arc] of [['Knee','Тизе · бүгүү|Колено · сгибание',115],['Elbow','Чыканак · бүгүү|Локоть · сгибание',135],['Shoulder','Ийин · алыстатуу|Плечо · отведение',80]]){
   add(id,'skeleton',title,`
Сөөк кабыгы|Надкостница|Periosteum|Сөөктүн сыртында|На поверхности диафиза|Кан тамырларды алып жүрөт|Содержит питающие сосуды
Тыгыз зат|Компактная кость|Substantia compacta|Диафиздин дубалында|В стенке диафиза|Ийилүүгө туруштук берет|Сопротивляется изгибу
Кемик зат|Губчатая кость|Substantia spongiosa|Сөөктүн учунда|В эпифизе|Күчтү устунчаларга бөлүштүрөт|Распределяет нагрузку по трабекулам
Сөөк чучугу|Костный мозг|Medulla ossium|Ички көңдөйдө|В костномозговой полости|Сары чучук май топтойт|Жёлтый мозг запасает липиды
Кемирчек|Хрящ|Cartilago articularis|Муун бетинде|На суставных поверхностях|Сүрүлүүнү азайтат|Снижает трение
Кан тамыр|Питающий сосуд|Arteria nutricia|Сөөктүн ичинде|Внутри кости|Чучукту кан менен камсыздайт|Снабжает костный мозг кровью`,({shell,lobe,tube,animate,n,T})=>{
     const knee=id==='Knee',ball=id==='Shoulder';
     const swing=o=>{
       const rest=o.position.clone(),q=o.quaternion.clone(),axis=new T.Vector3(0,0,1);
       animate(t=>{
         const a=n*PI/180*(1-cos(tau*t))/2*(knee?-1:1);
         o.position.copy(rest).applyAxisAngle(axis,a);
         o.quaternion.setFromAxisAngle(axis,a).multiply(q);
       });
     };
     function shaft(sign,x,r,move,z=0){
       const put=o=>{o.position.x+=x;o.position.z+=z;if(move)swing(o)};
       const bent=(x,y,z)=>[r*x+.035*sin(y*3),y*sign,r*z];
       put(shell(1,ivory,[[.24,1.48],[.47,1.15],[.88,.82],[1.67,.88],[1.67,.54],[.75,.52],[.28,.82]],bent));
       put(shell(0,rose,[[.56,1.1],[.88,.85],[1.67,.91],[1.67,.88],[.88,.82],[.56,1.06]],bent,.45));
       put(lobe(3,0xf3ad3c,[0,sign*1.04,0],[r*.49,.62,r*.49]));
       put(tube(5,red,[[0,sign*1.68,.04],[0,sign*.9,.04],[r*.37,sign*.49,.06]],.023,7));
       // Open cancellous struts between the cortex and medullary cavity.
       for(let j=0;j<6;j++){
         const p=j*PI/3;
         put(tube(2,ochre,[[0,sign*.67,0],[r*.61*cos(p),sign*.46,r*.61*sin(p)],[r*cos(p+.4),sign*.29,r*sin(p+.4)]],.024,3,10));
       }
     }
     if(ball){
       const socket=seq(16,u=>PI*(.72+.56*u));
       shell(4,teal,[...socket.map(a=>[.428*cos(a),Math.abs(.428*sin(a))]).slice(0,8),...socket.slice(0,8).reverse().map(a=>[.47*cos(a),.47*sin(a)])],(x,y,z)=>[y,x,z]);
       lobe(1,ivory,[-.81,.1,0],[.51,.66,.13],(x,y,z)=>[x*(.78-y*.34),y,z+.24*x*x]);
       swing(lobe(2,ochre,[0,0,0],[.397,.38,.37]));
       swing(lobe(4,teal,[0,0,0],[.416,.405,.396],undefined,.36));
       shaft(-1,.09,.24,true);
     }else{
       shaft(1,0,knee?.27:.206,false);
       for(const z of [-1,1]){
         const r=knee?.25:.19;
         lobe(2,ochre,[0,.1,z*r*.7],[r*1.22,r,r*.89],(x,y,z)=>[x-.19*y*y,y,z]);
         lobe(4,teal,[0,.1,z*r*.7],[r*1.29,r*1.07,r*.95],(x,y,z)=>[x-.19*y*y,y,z],.49);
       }
       if(knee){
         shaft(-1,0,.247,true);shaft(-1,-.09,.078,true,-.398);
         swing(lobe(4,teal,[0,-.205,0],[.36,.047,.41]));
         const patella=lobe(1,ivory,[.405,.1,0],[.11,.21,.18],(x,y,z)=>[x,y,z*(.9+.3*y)]);
         animate(t=>{const a=.77*(1-cos(tau*t))*.5;patella.position.set(.405*cos(a),.1-.42*sin(a),0);patella.rotation.z=-a});
       }else{
         shaft(-1,-.126,.117,true);shaft(-1,.154,.102,true);
         swing(tube(4,teal,[[-.16,-.28,0],[-.31,-.09,0],[-.255,.154,0]],.079));
       }
     }
   },{extent:1.88,measure:['α (°)',Math.min(70,arc),10,arc,5,'α (rad) = α° · π / 180',v=>v*PI/180],duration:()=>6,
     caption:'Бир тегиздиктеги кыймыл схемасы. Бурчту өзгөртүп, кесилишти салыштырыңыз.|Схема движения в одной плоскости. Сравните срезы при разных углах.'});
   lessons.at(-1).readouts=(t,a)=>[['α',a*(1-cos(tau*t))/2,'°']];
 }
 add('Spine','skeleton','Омуртка · бел бөлүгү|Поясничный отдел',`
Омуртка денеси|Тело позвонка|Corpus vertebrae|Алдыңкы бөлүгүндө|Спереди|Салмак көтөрөт|Несёт нагрузку
Омуртка жаасы|Дуга позвонка|Arcus vertebrae|Дененин артында|Позади тела|Омуртка каналын чектейт|Ограничивает позвоночный канал
Омуртка аралык диск|Межпозвонковый диск|Discus intervertebralis|Эки дененин ортосунда|Между телами|Күчтү бөлүштүрөт|Распределяет нагрузку
Нерв тамырчалары|Нервные корешки|Radices nervorum spinalium|Каналда|В позвоночном канале|Импульс өткөрөт|Проводят импульсы`,({lobe,tube,animate})=>{
   for(let i=-2;i<=2;i++){
     const y=.61*i,z=.08*i*i;
     const part=o=>{o.position.y+=y;animate(t=>o.position.z=z+.075*i*sin(tau*t))};
     part(lobe(0,ivory,[0,0,0],[.6,.245,.46],(x,y,z)=>[x*(1-.12*z),.86*y+.12*y**3,z]));
     part(tube(1,ivory,[[-.38,0,-.17],[-.43,.04,-.66],[0,.04,-.91],[.43,.04,-.66],[.38,0,-.17]],.118));
     part(tube(1,ivory,[[0,0,-.88],[0,-.03,-1.09],[0,-.13,-1.36]],.104));
     if(i!==2)part(lobe(2,teal,[0,.305,0],[.57,.09,.44]));
   }
   for(const side of [-1,1])tube(3,0xffcd69,seq(20,u=>[side*.075,2.8*u-1.4,-.59+1.28*(u-.5)**2]),.042);
 });
};
