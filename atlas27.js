import {tracePlane,tissueRegions} from '/lab23-webgl.js';
import * as T from '/assets/three-r180/three.module.min.js';
const slugs='bones muscle heart lung gut nerve renal hormone lymph sense'.split(' ');
const systems=['Скелет|Скелет','Булчуңдар|Мышцы','Жүрөк жана кан тамырлар|Сердце и сосуды','Дем алуу|Дыхание','Тамак сиңирүү|Пищеварение','Нерв системасы|Нервная система','Заара бөлүп чыгаруу|Мочевыделение','Ички секреция|Эндокринная система','Лимфа системасы|Лимфатическая система','Сезүү органдары|Органы чувств','Тери|Кожа'];
// Skin is a procedural explant, independent of the sense-organ GLB.
const channel=r=>r?.key==='skin'?10:r?.system;
const items=globalThis.AG_ATLAS27;
const notes=globalThis.AG_ATLAS27_NOTES;
const links=globalThis.AG_ATLAS27_LINKS;
const find=key=>items.find(r=>r.key===key);

// The atlas exporter emits one primitive per node, contiguous float vectors and uint16 indices.
function unpack(buffer,add){
  const header=new DataView(buffer);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==buffer.byteLength)throw Error('atlas GLB');
  const len=header.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len)));
  function acc(i){
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
    return new T.BufferAttribute(new (n===3?Float32Array:Uint16Array)(buffer,28+len+v.byteOffset,n*a.count),n);
  }
  for(const node of gltf.nodes){
    const primitive=gltf.meshes[node.mesh].primitives[0];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',acc(primitive.attributes.POSITION));
    geo.setAttribute('normal',acc(primitive.attributes.NORMAL));
    geo.setIndex(acc(primitive.indices));
    const color=new T.Color(...gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor.slice(0,3));
    add(node.extras.key,geo,color,node.name);
  }
}
// Original teaching reconstructions. Coordinates in mm. These are always identified separately from atlas data.
function studyMeshes(system,add){
  function tube(key,c,points,r){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v).multiplyScalar(.001)));
    add(key,new T.TubeGeometry(path,40,r*.001,14),c);
  }
  function loft(key,c,rows){
    const p=[],faces=[],sides=36;
    rows.forEach(([x,y,z,rx,rz],i)=>{
      for(let j=0;j<sides;j++){
        const a=j*Math.PI*2/sides;
        p.push((x+rx*Math.cos(a))*.001,y*.001,(z+rz*Math.sin(a))*.001);
        const n=i*sides+j,m=i*sides+(j+1)%sides;
        if(i)faces.push(n-sides,n,m,m,m-sides,n-sides);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(faces);g.computeVertexNormals();add(key,g,c);
  }
  if(system===0)for(const [side,sign] of [['с',1],['о',-1]]){
    const col=0xf2dab4;
    const point=(x,y,z)=>[sign*(58+x),1585+y,-12+z];
    loft('hammer'+side,col,[[...point(1,-4,0),0,0],[...point(1,-3,0),.48,.42],[...point(0,1,0),.46,.5],[...point(0,2,0),1.2,1.1],[...point(0,3,0),1.3,1.3],[...point(0,4,0),0,0]]);
    tube('anvil'+side,col,[point(-2,-2,0),point(-1.8,1,0),point(-1.7,2.5,0),point(-1.5,2.4,-2.5)],.57);
    for(const s of [1,-1])tube('stirrup'+side,col,[point(-2,-2,0),point(-3,-2,s*.9),point(-5,-2,s*1.1)],.21);
    tube('stirrup'+side,col,[point(-5,-2,-1.2),point(-5,-2,0),point(-5,-2,1.2)],.34);
  }
  if(system===7){
    for(const side of [-1,1])loft('thyroid',0xa74749,[[15*side,1430,1,0,0],[17*side,1437,2,8,10],[16*side,1453,2,9,11],[15*side,1467,-1,6,7],[14*side,1478,-4,0,0]]);
    tube('thyroid',0xa74749,[[-13,1446,8],[0,1446,11],[13,1446,8]],3.6);
  }
  if(system===10){
    for(const [name,c,y,h] of [['Эпидермис|Эпидермис',0xd69877,6,1],['Дерма|Дерма',0xb9665e,3,5],['Май катмары|Подкожная клетчатка',0xe7b452,-3,7]]){
      add('skin',new T.BoxGeometry(.026,h*.001,.018).translate(.23,1.1+y*.001,.035),c,name);
    }
  }
}

// Translate the component names carried by the GLBs. The catalogue supplies
// the organ or muscle name and the source metadata supplies the subdivision.
const subdivisions={
  'manubrium':'Төш сабы|Рукоятка грудины','body of sternum':'Төш сөөгүнүн тулкусу|Тело грудины',
  'xiphoid process':'Кылыч сымал өсүндү|Мечевидный отросток',
  'proximal part':'Баштапкы бөлүк|Проксимальная часть','middle part':'Ортоңку бөлүк|Средняя часть',
  'distal part':'Акыркы бөлүк|Дистальная часть','ileocecal junction':'Илеоцекалдык өтмөк|Илеоцекальный переход',
  'ascending colon':'Жогору көтөрүлүүчү бөлүк|Восходящая ободочная кишка',
  'descending colon':'Төмөн түшүүчү бөлүк|Нисходящая ободочная кишка',
  'transverse colon':'Туурасынан кеткен бөлүк|Поперечная ободочная кишка',
  'caudate lobe of liver':'Боордун куйруктуу бөлүгү|Хвостатая доля печени',
  'common hepatic duct':'Боордун жалпы түтүгү|Общий печёночный проток','cystic duct':'Өт баштыкчасынын түтүгү|Пузырный проток',
  'wall of atrium':'Дүлөйчөнүн дубалы|Стенка предсердия','cavity of atrium':'Дүлөйчөнүн көңдөйү|Полость предсердия',
  'cavity of ventricle':'Карынчанын көңдөйү|Полость желудочка',
  'anterior papillary muscle of ventricle':'Алдыңкы үрпчө булчуң|Передняя сосочковая мышца',
  'posterior papillary muscle of ventricle':'Арткы үрпчө булчуң|Задняя сосочковая мышца',
  'septal papillary muscle of ventricle':'Тосмодогу үрпчө булчуң|Перегородочная сосочковая мышца',
  'anterolateral head of lateral papillary muscle of ventricle':'Каптал үрпчө булчуңдун алдыңкы каптал башы|Переднебоковая головка латеральной сосочковой мышцы',
  'lateral papillary muscle of ventricle':'Каптал үрпчө булчуң|Латеральная сосочковая мышца',
  'arch of aorta':'Аортанын жаасы|Дуга аорты','ascending aorta':'Өйдө кеткен аорта|Восходящая аорта',
  'descending aorta':'Ылдый кеткен аорта|Нисходящая аорта','pulmonary trunk':'Өпкө сөңгөгү|Лёгочный ствол',
  'pulmonary artery':'Өпкө артериясы|Лёгочная артерия','superior pulmonary vein':'Өпкөнүн жогорку венасы|Верхняя лёгочная вена',
  'inferior pulmonary vein':'Өпкөнүн төмөнкү венасы|Нижняя лёгочная вена',
  'inferior vena cava':'Төмөнкү көңдөй вена|Нижняя полая вена','lung hilus':'Өпкө дарбазасы|Ворота лёгкого',
  'lateral head':'Каптал башы|Латеральная головка','medial head':'Ички башы|Медиальная головка',
  'long head':'Узун башы|Длинная головка','short head':'Кыска башы|Короткая головка',
  'vastus intermedius':'Аралык кең булчуң|Промежуточная широкая мышца',
  'vastus lateralis':'Латералдык кең булчуң|Латеральная широкая мышца',
  'vastus medialis':'Медиалдык кең булчуң|Медиальная широкая мышца',
  'acromial part':'Акромион бөлүгү|Акромиальная часть','clavicular part':'Акырек бөлүгү|Ключичная часть',
  'spinal part':'Күрөктүн кырына бекиген бөлүк|Остистая часть',
  'abdominal part':'Курсак бөлүгү|Брюшная часть','sternocostal part':'Төш-кабырга бөлүгү|Грудино-рёберная часть',
  'ascending part':'Жогору багытталган бөлүк|Восходящая часть','descending part':'Төмөн багытталган бөлүк|Нисходящая часть',
  'transverse part':'Туурасынан кеткен бөлүк|Поперечная часть',
  'inferior frontal gyrus':'Маңдайдын төмөнкү ийрими|Нижняя лобная извилина',
  'middle frontal gyrus':'Маңдайдын ортоңку ийрими|Средняя лобная извилина',
  'superior frontal gyrus':'Маңдайдын жогорку ийрими|Верхняя лобная извилина',
  'orbital gyrus':'Көз чарасы тушундагы ийрим|Глазничная извилина',
  'precentral gyrus':'Борбордук жылганын алдындагы ийрим|Предцентральная извилина',
  'postcentral gyrus':'Борбордук жылганын артындагы ийрим|Постцентральная извилина',
  'angular gyrus':'Бурчтук ийрим|Угловая извилина','superior parietal lobule':'Төбөнүн жогорку бөлүкчөсү|Верхняя теменная долька',
  'supramarginal gyrus':'Кыр үстүндөгү ийрим|Надкраевая извилина',
  'inferior temporal gyrus':'Чыкыйдын төмөнкү ийрими|Нижняя височная извилина',
  'fusiform gyrus':'Ийик сымал ийрим|Веретенообразная извилина',
  'parahippocampal gyrus':'Гиппокамп жанындагы ийрим|Парагиппокампальная извилина',
  'middle temporal gyrus':'Чыкыйдын ортоңку ийрими|Средняя височная извилина',
  'anterior part of superior temporal gyrus':'Чыкыйдын жогорку ийриминин алдыңкы бөлүгү|Передняя часть верхней височной извилины',
  'posterior part of superior temporal gyrus':'Чыкыйдын жогорку ийриминин арткы бөлүгү|Задняя часть верхней височной извилины',
  'occipital lobe':'Желке бөлүгү|Затылочная доля','white matter of cerebral hemisphere':'Жарым шардын ак заты|Белое вещество полушария',
  'internal capsule':'Ички капсула|Внутренняя капсула','corpus callosum':'Сөөлдүү дене|Мозолистое тело'
};
function componentLabel(label,parent,t){
  if(label.includes('|'))return t(label);
  const side=/\bleft\b/i.test(label)?t('сол|слева'):/\bright\b/i.test(label)?t('оң|справа'):'';
  const s=label.toLowerCase().replace(/\b(left|right) /g,'');
  let title=subdivisions[s]||subdivisions[s.split(' of ')[0]];
  if(s.startsWith('hepatovenous segment'))title='Боор сегменти|Сегмент печени';
  let result=title?t(title):parent;
  if(s.startsWith('hepatovenous segment'))result+=' '+s.split(' ').at(-1).toUpperCase();
  if(s.endsWith(' valve')){
    const type={'aortic':'Аорта клапаны|Аортальный клапан','pulmonary':'Өпкө клапаны|Лёгочный клапан','mitral':'Митралдык клапан|Митральный клапан','tricuspid':'Үч жармалуу клапан|Трёхстворчатый клапан'};
    result=t(type[s.split(' ').at(-2)])+' · '+t(s.startsWith('anterior')?'алдыңкы жарма|передняя створка':s.startsWith('posterior')?'арткы жарма|задняя створка':'тосмо жарма|перегородочная створка');
  }
  if(s.endsWith('bronchopulmonary segment')){
    const terms={apical:'чоку|верхушечный',anterior:'алдыңкы|передний',posterior:'арткы|задний',superior:'жогорку|верхний',inferior:'төмөнкү|нижний',lingular:'тилче|язычковый',lateral:'каптал|латеральный',medial:'ички|медиальный',basal:'базалдык|базальный'};
    result=t('Сегмент|Сегмент')+' · '+s.split(' ').slice(0,-2).map(k=>t(terms[k])).join(' ');
  }
  if(s.includes('spinal cord')){
    const ord='first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ');
    const [n,where]=s.split(' ');
    result=t('Жүлүн сегменти|Сегмент спинного мозга')+' '+(n.startsWith('c')?n.toUpperCase():where[0].toUpperCase()+(1+ord.indexOf(n)));
  }
  if(s.endsWith(' tooth')){
    const tooth=s.includes('premolar')?'кичине азуу|премоляр':s.includes('molar')?'чоң азуу|моляр':s.includes('canine')?'ит тиш|клык':'күрөк тиш|резец';
    const pos=s.split(' ')[1],nums={first:'I',second:'II',lateral:'II',central:'I'};
    result=t(s.startsWith('upper')?'Үстүңкү жаак|Верхняя челюсть':'Астыңкы жаак|Нижняя челюсть')+' · '+t(tooth)+(nums[pos]?' '+nums[pos]:'');
  }
  return side?result+' · '+side:result;
}

export function showAtlas(stamp){
  const {latin,route}=globalThis.AG32_ATLAS;
  const lang=document.documentElement.lang==='ru'?1:0;
  const t=s=>s.split('|')[lang], name=r=>t(r.label),note=r=>notes[r.note][lang];
  const dialog=document.createElement('dialog');
  dialog.id='atlas27';
  dialog.innerHTML=`<div class="atlasGrid"><header><strong>AGARTUU · ${t('Анатомия|Анатомия')}</strong><button id="aClose">${t('Жабуу|Закрыть')} ×</button></header>
   <main><canvas tabindex="0" aria-label="${t('Анатомия модели|Анатомическая модель')}"></canvas><div role="status" id="aStatus"></div><div class="bar" id="aTools"></div></main>
   <aside><select id="aSystem" aria-label="${t('Система|Система')}"></select>
   <details id="aCombine"><summary>${t('Системаларды бириктирүү|Совместить системы')}</summary><div id="aLayers"></div></details>
   <input type="search"  id="aSearch" placeholder="${t('Сөөктү же органды издөө|Найти кость или орган')}">
   <select id="aQuiz" aria-label="${t('Режим|Режим')}"></select>
   <p id="aAsk" aria-live="polite"></p><div id="aChoices" class="bar"></div>
   <h2 id="aName"></h2><p id="aInfo"></p><a id="aStudy" hidden></a><div class="bar" id="aActions"></div>
   <details id="aNeighbors" hidden><summary></summary><div class="bar" id="aPairs"></div></details>
   <div id="aList"></div><small>${t('Чоң адамдын скелети · адатта 206 сөөк. Жеке айырмалар бар.|Скелет взрослого · обычно 206 костей. Возможны индивидуальные различия.')}
   <br>BodyParts3D © DBCLS · HRA / HuBMAP © K. Browne, H. Schlehlein · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · AGARTUU
   <br>${t('Эки атластын дал келиши болжолдуу. Окуу модели.|Совмещение двух атласов приблизительное. Учебная модель.')}</small></aside></div>`;
  document.body.append(dialog);dialog.showModal();
  const q=id=>dialog.querySelector('#a'+id),canvas=dialog.querySelector('canvas');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.00001,20);
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.2:1.65))}
  catch{q('Status').textContent=t('3D үчүн WebGL 2 керек. Тизмеден тандаңыз.|Для 3D нужен WebGL 2. Доступен справочник.')}
  const keyLight=new T.DirectionalLight(0xffefda,2.25),rim=new T.DirectionalLight(0xb5dfff,2.1);
  keyLight.position.set(3,5,4);rim.position.set(-2,2,-4);
  scene.add(new T.HemisphereLight(0xfff6ea,0x99b6d8,1.55),keyLight,rim);
  const regions=[
    ['Баш сөөгү|Череп','nose frontal orbit maxilla palate skull temporal cheek jaw occipital septum'],
    ['Омуртка тутуму|Позвоночник','cervical atlas axis thoracic lumbar sacrum coccyx'],
    ['Көкүрөк клеткасы|Грудная клетка','thoracic sternum rib falseRib floating'],
    ['Ийин муундары|Плечевые суставы','clavicle scapula humerus'],
    ['Чыканак муундары|Локтевые суставы','humerus radius ulna'],
    ['Жамбаш муундары|Тазобедренные суставы','hip sacrum femur'],
    ['Тизе муундары|Коленные суставы','femur patella tibia fibula']
  ];
  const region=document.createElement('select');
  region.setAttribute('aria-label',t('Скелеттин бөлүгү|Область скелета'));
  region.add(new Option(t('Бардык сөөктөр|Все кости'),'-1'));
  regions.forEach(([title],i)=>region.add(new Option(t(title),i)));
  q('System').after(region);
  const relevant=r=>region.hidden||region.value==='-1'||regions[+region.value][1].split(' ').includes(r.note);
  region.onchange=()=>{
    q('Search').value='';hidden.clear();companion=current=null;isolated=false;layer=-1;
    info();list();sync(true);
  };
  const controller=new AbortController(),groups=new Map(),loading=new Map(),hidden=new Set();
  let companion=null,system=0,current=null,isolated=false,layer=-1,token=0,task=null,frame,disposed=false;
  const overlays=new Set();
  const belongs=r=>system===-1||channel(r)===system&&relevant(r)||overlays.has(channel(r));
  function checkLayers(){
    q('Combine').hidden=system<0||q('Quiz').value!=='0';
    for(const input of q('Layers').querySelectorAll('input')){
      input.disabled=system===+input.value;
      input.checked=input.disabled||overlays.has(+input.value);
    }
  }
  systems.forEach((title,i)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=i;label.append(input,t(title));q('Layers').append(label);
    input.onchange=async()=>{
      const mine=token;
      if(input.checked){
        input.disabled=true;
        try{await ensure(i)}catch{
          if(mine===token){q('Status').textContent=t('Кайра тандаңыз|Повторите загрузку');checkLayers()}
          return;
        }finally{if(mine===token)input.disabled=false}
        if(disposed||mine!==token)return;
        overlays.add(i);
      }else{
        overlays.delete(i);
        if(channel(current)===i)current=null;
      }
      isolated=false;companion=null;layer=-1;q('Search').value='';
      info();list();checkLayers();sync(true);
    };
  });
  const draw=()=>{
    if(frame||!renderer||disposed)return;
    frame=requestAnimationFrame(()=>{frame=0;renderer.render(scene,camera)});
  };
  function button(parent,title,fn){
    const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;q(parent).append(b);return b;
  }
  function add(key,geo,color,label=''){
    if(!groups.has(key)){
      const g=new T.Group();g.visible=false;scene.add(g);groups.set(key,g);
    }
    const n=find(key)?.system;
    const roughness=[.76,.57,.41,.69,.54,.52,.47,.54,.56,.28][n]??.57;
    const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide}));
    obj.userData={key,label};groups.get(key).add(obj);
  }
  const center=new T.Vector3();
  let yaw=0,pitch=0,distance=3,base=3;
  function view(){
    pitch=T.MathUtils.clamp(pitch,-1.54,1.54);
    distance=T.MathUtils.clamp(distance,base*.09,base*4);
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(center);
    camera.lookAt(center);camera.far=Math.max(12,distance+5);camera.near=distance/1500;camera.updateProjectionMatrix();draw();
  }
  function fit(){
    const bounds=new T.Box3();
    for(const g of groups.values())if(g.visible)for(const c of g.children)if(c.visible)bounds.expandByObject(c);
    if(bounds.isEmpty())return draw();
    bounds.getCenter(center);
    const size=bounds.getSize(new T.Vector3());
    base=distance=Math.max(.0005,Math.max(size.x/camera.aspect,size.y)*1.92+size.z*.55);
    yaw=pitch=0;view();
  }
  const resize=new ResizeObserver(()=>{
    if(!renderer||!canvas.clientWidth||!canvas.clientHeight)return;
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);fit();
  });resize.observe(canvas);
  async function ensure(n){
    if(!renderer)return;
    if(!loading.has(n))loading.set(n,(async()=>{
      if(n===10){studyMeshes(n,add);return}
      const res=await fetch('/artwork/atlas27-'+slugs[n]+'.glb'+stamp,{signal:controller.signal});
      if(!res.ok)throw Error('atlas');
      const buf=await res.arrayBuffer();if(disposed)return;
      unpack(buf,add);studyMeshes(n,add);
    })().catch(e=>{loading.delete(n);throw e}));
    return loading.get(n);
  }
  // Only organs with a meaningful internal outline. Surface meshes do not
  // describe cancellous bone. Never invent a solid cap or a tissue measurement.
  const sectionKeys=new Set('wall stomach kidney cerebrum cerebellum bladder liver lu ll ru rm rl'.split(' '));
  const cut=document.createElement('input'),gap=document.createElement('input');
  const direction=document.createElement('select');
  direction.setAttribute('aria-label',t('Кесилиш багыты|Плоскость сечения'));
  for(const label of ['Тик|Вертикальная','Туурасынан|Горизонтальная','Кыйгач|Косая'])
    direction.add(new Option(t(label),String(direction.length)));
  for(const control of [cut,gap]){
    control.type='range';control.min=0;control.max=100;control.value=0;control.style.width='112px';
    control.setAttribute('aria-label',control===cut?t('Кесилиш|Сечение'):t('Аралык|Зазор'));
  }
  const degrees=document.createElement('input');
  degrees.type='range';degrees.min=0;degrees.max=180;degrees.value=45;
  degrees.setAttribute('aria-label',t('Бурч|Угол среза'));
  const bearing=document.createElement('input');
  bearing.type='range';bearing.min=0;bearing.max=180;bearing.value=0;
  bearing.setAttribute('aria-label',t('Азимут|Азимут'));
  const half=document.createElement('select');
  half.setAttribute('aria-label',t('Бөлүктөр|Половины'));
  for(const title of ['Эки бөлүк|Обе части','Биринчи|Первая','Экинчи|Вторая'])half.add(new Option(t(title)));
  let halves=[],pending=0,signature='',faces=[],axis;
  function discard(){
    for(const [mesh,copy] of faces){copy.removeFromParent();mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()}
    faces=[];signature='';delete canvas.dataset.sections;
  }
  // Mesh coordinates are already in metres in the atlas frame. Cache the
  // topology while the halves travel, recompute when the plane moves.
  function sections(normal,mid,radius,phi){
    const stamp=[...normal.toArray(),mid].join();
    if(stamp===signature)return;
    discard();signature=stamp;
    const v=new T.Vector3(-Math.sin(phi),0,Math.cos(phi)),u=v.clone().cross(normal);
    const identity=new T.Matrix4();
    for(const [original] of halves){
      const g=original.geometry;
      const loops=tracePlane(g.attributes.position,g.index,identity,normal,mid,radius*1e-6,true,phi);
      for(const {ring,holes} of tissueRegions(loops)){
        const cells=T.ShapeUtils.triangulateShape(ring,holes);
        if(!cells.length)continue;
        const path=[ring,...holes].flat().map(({x,y})=>normal.clone().multiplyScalar(mid).addScaledVector(u,x).addScaledVector(v,y));
        const geometry=new T.BufferGeometry().setFromPoints(path);
        geometry.setIndex(cells.flat());geometry.computeVertexNormals();
        const color=original.material.color.clone().lerp(new T.Color(0xffc69b),.27);
        const cap=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.88}));
        if(original.userData.key==='pyramids'){
          cap.material.polygonOffset=true;cap.material.polygonOffsetFactor=-1;cap.material.polygonOffsetUnits=-2;
          cap.renderOrder=2;
        }
        const other=cap.clone();scene.add(cap,other);faces.push([cap,other]);
      }
    }
    canvas.dataset.sections=String(faces.length);
  }
  function whole(){
    cancelAnimationFrame(pending);pending=0;
    discard();half.selectedIndex=0;
    for(const [original,copy] of halves){
      original.visible=true;
      original.position.set(0,0,0);original.material.clippingPlanes=null;
      scene.remove(copy);copy.material.dispose();
    }
    halves=[];cut.value=0;gap.value=0;direction.value='0';
  }
  function slice(){
    if(!current||!isolated||companion||task||!sectionKeys.has(current.key))return;
    if(!+cut.value||+cut.value===100){const d=direction.value;whole();direction.value=d;draw();return}
    const group=groups.get(current.key);
    // The medullary pyramids are separate source meshes in the same frame.
    const extra=current.key==='kidney'&&layer===-1&&!hidden.has('pyramids')?groups.get('pyramids')?.children||[]:[];
    if(!halves.length)for(const obj of [...group.children,...extra]){
      if(!obj.visible)continue;
      const copy=new T.Mesh(obj.geometry,obj.material.clone());
      scene.add(copy);halves.push([obj,copy]);
    }
    const theta=(direction.selectedIndex===2?Number(degrees.value):90*direction.selectedIndex)*Math.PI/180;
    const phi=Number(bearing.value)*Math.PI/180;
    const normal=axis=new T.Vector3(Math.cos(theta)*Math.cos(phi),Math.sin(theta),Math.cos(theta)*Math.sin(phi));
    const bounds=new T.Box3();
    for(const [o] of halves){
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox);
    }
    if(bounds.isEmpty())return;
    const radius=bounds.getSize(new T.Vector3()).dot(new T.Vector3(Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)))*.5;
    const mid=bounds.getCenter(new T.Vector3()).dot(normal)+(Number(cut.value)/50-1)*radius;
    const distance=Number(gap.value)*radius*.0035;
    sections(normal,mid,radius,phi);
    for(const pair of faces)for(const [i,o] of pair.entries()){
      o.visible=!half.selectedIndex||half.selectedIndex===i+1;
      o.position.copy(normal).multiplyScalar((i?-1:1)*(distance-radius*.00002));
    }
    for(const pair of halves)for(const [i,o] of pair.entries()){
      o.visible=!half.selectedIndex||half.selectedIndex===i+1;
      const sign=i?-1:1;
      o.position.copy(normal).multiplyScalar(sign*distance);
      o.material.clippingPlanes=[new T.Plane(normal.clone().multiplyScalar(sign),-sign*mid-distance)];
      o.material.clipShadows=true;
    }
    draw();
  }
  function travel(to){
    cancelAnimationFrame(pending);
    if(!+cut.value)cut.value=50;
    const start=performance.now(),from=Number(gap.value);
    const instant=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(now){
      const u=instant?1:Math.min(1,Math.max(0,(now-start)/460));
      gap.value=from+(to-from)*u*u*(3-2*u);slice();
      if(u<1)pending=requestAnimationFrame(tick);
      else if(!to){whole();draw()}
    }
    pending=requestAnimationFrame(tick);
  }
  bearing.oninput=()=>{if(!+cut.value)cut.value=50;slice()};
  degrees.oninput=()=>{direction.selectedIndex=2;if(!+cut.value)cut.value=50;slice()};
  half.onchange=()=>{if(!+cut.value)cut.value=50;slice()};
  cut.oninput=gap.oninput=direction.onchange=()=>{
    cancelAnimationFrame(pending);
    if(!+cut.value&&+gap.value&&document.activeElement!==cut)cut.value=50;
    slice();
  };
  function sync(auto=false){
    whole();
    for(const [key,g] of groups){
      const r=find(key),selected=current===r;
      const paired=companion===r;
      g.visible=(isolated?(selected||paired):belongs(r))&&!hidden.has(key);
      if(isolated&&layer===-1&&current?.key==='kidney'&&key==='pyramids'&&!hidden.has(key))g.visible=true;
      for(const [i,m] of g.children.entries()){
        m.material.clippingPlanes=null;
        m.visible=layer===-1||!selected||layer===i;
        const faded=!!current&&!isolated&&!selected&&!task;
        m.material.transparent=faded;
        m.material.opacity=faded?.14:1;
        m.material.depthWrite=!faded;
        m.material.emissive.set(selected&&(!isolated||companion)?0x995116:paired?0x125b83:0);
      }
    }
    if(auto)fit();else draw();
  }
  function list(){
    const term=q('Search').value.trim().toLowerCase();q('List').replaceChildren();
    const matches=items.filter(r=>term?(r.label+' '+latin(r)).toLowerCase().includes(term):belongs(r));
    matches.sort((a,b)=>name(a).localeCompare(name(b),'ru',{numeric:true}));
    for(const r of matches){
      const b=button('List',(hidden.has(r.key)&&!task?'○ ':'')+name(r),()=>choose(r));
      b.dataset.key=r.key;b.setAttribute('aria-pressed',String(r===current&&!task));
    }
    if(!matches.length)q('List').textContent=t('Табылган жок|Нет совпадений');
  }
  const info=()=>{
    whole();bearing.value=0;q('Actions').replaceChildren();
    q('Name').textContent=current&&!task?name(current):'';
    q('Info').textContent=current&&!task?note(current)+' · '+(current.source==='study'?t('Окуу схемасы|Учебная реконструкция'):current.source):'';
    const neighbors=q('Neighbors');
    neighbors.hidden=!!task||!current||current.system!==0;
    q('Pairs').replaceChildren();
    if(neighbors.hidden)neighbors.open=false;
    const study=q('Study');
    study.hidden=true;study.removeAttribute('href');
    if(!current||task)return;
    if(!current.system){
      const side=lang?0:1;
      q('Info').prepend(current.label.split('|')[side]+' · '+latin(current)+' — ');
    }
    const id=route(current);
    const related=[...globalThis.AG23_MODELS,...globalThis.AG31_DETAILS].find(m=>m.id===id);
    if(related&&renderer){
      study.href='#'+id;study.hidden=false;
      study.textContent=t('Изилдөө|Исследовать')+' · '+related.title[lang]+' →';
      study.onclick=()=>{dialog.close();requestAnimationFrame(()=>document.querySelector('#scene').scrollIntoView({block:'center'}))};
    }
    if(current.system===0){
      const linked=links.get(current.key);
      neighbors.querySelector('summary').textContent=t('Негизги биригүүлөр|Основные соединения')+' · '+linked.size;
      if(!linked.size)q('Pairs').textContent=t('Тил алдындагы сөөк башка сөөк менен түздөн-түз бирикпейт.|Подъязычная кость не сочленяется напрямую с другими костями.');
      for(const key of linked){
        const other=find(key);
        const b=button('Pairs',name(other),()=>{
          if(!renderer){choose(other);return}
          companion=companion===other?null:other;
          hidden.delete(key);isolated=true;layer=-1;info();list();sync(true);
        });
        if(renderer)b.setAttribute('aria-pressed',String(companion===other));
      }
      if(companion){
        button('Pairs',t('Өтүү · |Перейти · ')+name(companion),()=>choose(companion));
      }
      if((linked.has('b1819')&&current.note==='rib')||current.key==='b1819'){
        const note=document.createElement('small');
        note.textContent=t('I–VII кабыргалар төш сөөгүнө кемирчек аркылуу биригет.|I–VII рёбра соединены с грудиной через хрящи.');
        q('Pairs').append(note);
      }
    }
    if(renderer){
      button('Actions',isolated?t('Ордуна|В организме'):t('Өзүнчө|Отдельно'),()=>{companion=null;isolated=!isolated;layer=-1;info();sync(true)});
      button('Actions',t('Жашыруу|Скрыть'),()=>{companion=null;hidden.add(current.key);current=null;layer=-1;isolated=false;info();list();sync(true)});
      const children=groups.get(current.key)?.children||[];
      if(isolated&&!companion&&sectionKeys.has(current.key)&&children.length){
        const label=document.createElement('label');label.textContent=t('Кесилиш |Сечение ');label.append(cut);
        const note=document.createElement('small');
        note.textContent=t('Жабык контурлар гана толтурулат. Түстөр шарттуу.|Заполнены только замкнутые контуры. Цвета условные.');
        const az=document.createElement('label');
        az.append(t('Азимут |Азимут '),bearing);
        q('Actions').append(direction,label,degrees,az,gap,half);
        button('Actions',t('Кесилишке тик кароо|Вид на срез'),()=>{
          if(!+cut.value||+cut.value===100)cut.value=50;
          if(!half.selectedIndex)half.selectedIndex=2;
          slice();
          if(!axis)return;
          const look=axis.clone().multiplyScalar(half.selectedIndex===1?-1:1);
          pitch=Math.asin(look.y);yaw=Math.atan2(look.x,look.z);
          view();
        });
        button('Actions',t('Чоңойтуу ×3|Макро ×3'),()=>{distance=distance<base*.45?base:base/3;view()});
        button('Actions',t('Ажыратуу|Раздвинуть'),()=>travel(90));
        button('Actions',t('Бириктирүү|Собрать'),()=>travel(0));
        q('Actions').append(note);
      }
      if(isolated&&!companion&&children.length>1){
        const select=document.createElement('select');
        select.add(new Option(t('Бардык бөлүктөр|Все части'),'-1'));
        select.setAttribute('aria-label',t('Түзүлүштөр|Структуры'));select.dataset.component='true';
        children.forEach((c,i)=>select.add(new Option((i+1)+' · '+componentLabel(c.userData.label,name(current),t),i)));
        select.value=String(layer);
        select.onchange=()=>{layer=+select.value;cut.value=100;sync(true)};q('Actions').append(select);
      }
    }
  };
  async function load(n,r=null){
    region.hidden=n!==0||!!task||q('Quiz').value!=='0';region.value='-1';
    const mine=++token;system=n;q('System').value=n;overlays.clear();checkLayers();
    companion=null;current=r;isolated=!!r;layer=-1;
    q('Status').textContent=renderer?t('Жүктөлүүдө…|Загрузка…'):t('2D · Маалымдама|2D · Справочник');
    q('List').replaceChildren();info();
    try{
      if(n===-1){for(let s=0;s<systems.length;s++){await ensure(s);if(mine!==token)return}}
      else await ensure(n);
      if(mine!==token)return;
      if(renderer)q('Status').textContent=n<0?t('Жалпы көрүнүш|Общий вид'):t(systems[n]);
      sync(true);list();info();canvas.dataset.loaded=String(n);
    }catch{
      if(mine===token){q('Status').textContent=t('Жүктөлгөн жок. Системаны кайра тандаңыз.|Ошибка загрузки. Выберите систему снова.');list()}
    }
  }
  function clearTask(){
    task=null;q('List').hidden=false;q('Quiz').value='0';q('Choices').replaceChildren();q('Ask').textContent='';
  }
  function choose(r){
    if(task)return answer(r);
    hidden.delete(r.key);
    if(channel(r)!==system&&system!==-1&&!overlays.has(channel(r)))return load(channel(r),r);
    companion=null;current=r;layer=-1;
    if(q('Search').value){isolated=true;region.value='-1'}
    info();list();sync(isolated);
  }
  q('System').add(new Option(t('Адамдын организми|Весь организм'),'-1'));
  systems.forEach((label,i)=>q('System').add(new Option(t(label),i)));
  q('System').onchange=()=>{clearTask();hidden.clear();q('Search').value='';load(+q('System').value)};
  q('Search').oninput=list;
  for(const [label,zoom] of [['−',1.28],['+',.78]])button('Tools',label,()=>{distance*=zoom;view()});
  button('Tools',t('Камера|Камера'),fit);
  button('Tools',t('Кайтаруу|Вернуть всё'),()=>{clearTask();hidden.clear();q('Search').value='';load(system)});
  const ray=new T.Raycaster(),pointers=new Map();
  let origin,spread=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);origin=pointers.size===1?e:null;spread=0};
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    pointers.set(e.pointerId,e);
    if(pointers.size===2){
      const [a,b]=pointers.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      if(spread&&d)distance*=spread/d;spread=d;
    }else{yaw-=(e.clientX-old.clientX)*.012;pitch+=(e.clientY-old.clientY)*.012}
    view();
  };
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onpointerup=e=>{
    if(!origin||Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>6)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
    const hit=ray.intersectObjects([...groups.values()].filter(g=>g.visible).flatMap(g=>g.children.filter(c=>c.visible)))[0];
    if(hit&&isolated&&!task&&!companion&&!halves.length&&hit.object.userData.key===current?.key){
      const menu=q('Actions').querySelector('[data-component]');
      if(menu){
        const i=groups.get(current.key).children.indexOf(hit.object);
        menu.value=String(layer===i?-1:i);menu.onchange();
      }
    }
    if(hit&&!isolated){
      const r=find(hit.object.userData.key);
      if(task&&task.mode!==1)return;
      choose(r);
    }
  };
  canvas.onwheel=e=>{e.preventDefault();distance*=Math.exp(e.deltaY*.001);view()};
  canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0);pitch+=(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0);view()}};
  const modes=['Окуу|Изучение','Сөөктү тап|Найти кость','Скелетти чогулт|Собрать скелет','Органды ата|Назвать орган','Кызматын аныкта|Определить функцию','Эмне жетишпейт?|Найти недостающую часть'];
  modes.forEach((m,i)=>{if(renderer||!i||i===4)q('Quiz').add(new Option(t(m),i))});
  const shuffled=rows=>{const a=[...rows];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  function answer(r){
    if(!task)return;
    if(r!==task.target){q('Ask').textContent=t('Дагы аракет кыл. |Попробуйте ещё. ')+task.prompt;return}
    hidden.delete(r.key);
    if(task.mode===2&&hidden.size){
      task.prompt=name(task.target);q('Ask').textContent=t('Туура. Калганы |Верно. Осталось ')+hidden.size+' · '+task.prompt;list();sync(true);return;
    }
    clearTask();region.hidden=system!==0;current=r;list();info();sync(true);
    q('Ask').textContent=t('Туура! |Верно! ')+name(r);
  }
  q('Quiz').onchange=async()=>{
    const mode=+q('Quiz').value;region.hidden=true;region.value='-1';clearTask();q('Quiz').value=mode;
    hidden.clear();q('Search').value='';
    if(!mode)return load(system);
    const bones=items.filter(x=>!x.system), organs=items.filter(x=>x.system&&x.source!=='study');
    const target=shuffled(mode<=2?bones:mode===5?bones.filter(x=>['femur','tibia','humerus','hip','scapula','ulna','radius'].includes(x.note)):organs)[0];
    const n=channel(target);
    await load(n);
    if(+q('Quiz').value!==mode||system!==n)return;
    const prompt=[null,name(target),t('Көрсөтүлгөн сөөктү ордуна кой|Верните кость на место'),t('Бул кайсы түзүлүш?|Какая структура показана?'),name(target),t('Кайсы сөөк жок?|Какой кости не хватает?')][mode];
    task={mode,target,prompt};q('Ask').textContent=prompt;
    if(mode===2){
      // Place one bone per step. Every index is used once.
      const queue=shuffled(bones);queue.forEach(r=>hidden.add(r.key));hidden.delete(queue[0].key);
      Object.defineProperty(task,'target',{get:()=>queue.find(r=>hidden.has(r.key))});
      task.prompt=prompt+' · '+name(task.target);q('Ask').textContent=task.prompt;
    }
    if(mode===5)hidden.add(target.key);
    if(mode===3||mode===4){current=target;isolated=true}
    if(mode>=3){
      const alternatives=shuffled(mode===5?bones:organs).filter(r=>r!==target).slice(0,3);
      for(const r of shuffled([target,...alternatives]))button('Choices',mode===4?note(r):name(r),()=>answer(r));
    }
    q('List').hidden=mode>=3;info();list();sync(true);
  };
  q('Close').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    whole();disposed=true;controller.abort();token++;resize.disconnect();cancelAnimationFrame(frame);
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer?.dispose();dialog.remove();
  };
  load(0);
}
