import {tracePlane,tissueRegions} from '/lab23-webgl.js';
import * as T from '/assets/three-r180/three.module.min.js';
const slugs='bones muscle heart lung gut nerve renal hormone lymph sense'.split(' ');
const systems=['Скелет|Скелет','Булчуңдар|Мышцы','Жүрөк жана кан тамырлар|Сердце и сосуды','Дем алуу|Дыхание','Тамак сиңирүү|Пищеварение','Нерв системасы|Нервная система','Заара бөлүп чыгаруу|Мочевыделение','Ички секреция|Эндокринная система','Лимфа системасы|Лимфатическая система','Сезүү органдары|Органы чувств'];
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
  if(system===9){
    for(const [name,c,y,h] of [['Эпидермис|Эпидермис',0xd69877,6,1],['Дерма|Дерма',0xb9665e,3,5],['Май катмары|Подкожная клетчатка',0xe7b452,-3,7]]){
      add('skin',new T.BoxGeometry(.026,h*.001,.018).translate(.23,1.1+y*.001,.035),c,name);
    }
  }
}

export function showAtlas(stamp){
  const lang=document.documentElement.lang==='ru'?1:0;
  const t=s=>s.split('|')[lang], name=r=>t(r.label),note=r=>notes[r.note][lang];
  const dialog=document.createElement('dialog');
  dialog.id='atlas27';
  dialog.innerHTML=`<div class="atlasGrid"><header><strong>AGARTUU · ${t('Анатомия|Анатомия')}</strong><button id="aClose">${t('Жабуу|Закрыть')} ×</button></header>
   <main><canvas tabindex="0" aria-label="${t('Анатомия модели|Анатомическая модель')}"></canvas><div role="status" id="aStatus"></div><div class="bar" id="aTools"></div></main>
   <aside><select id="aSystem" aria-label="${t('Система|Система')}"></select>
   <input type="search" id="aSearch" placeholder="${t('Сөөктү же органды издөө|Найти кость или орган')}">
   <select id="aQuiz" aria-label="${t('Режим|Режим')}"></select>
   <p id="aAsk" aria-live="polite"></p><div id="aChoices" class="bar"></div>
   <h2 id="aName"></h2><p id="aInfo"></p><div class="bar" id="aActions"></div>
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
  const controller=new AbortController(),groups=new Map(),loading=new Map(),hidden=new Set();
  let companion=null,system=0,current=null,isolated=false,layer=-1,token=0,task=null,frame,disposed=false;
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
    const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.57,side:T.DoubleSide}));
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
  function sections(normal,mid,radius){
    const stamp=[...normal.toArray(),mid].join();
    if(stamp===signature)return;
    discard();signature=stamp;
    const u=new T.Vector3(-normal.y,normal.x,0),identity=new T.Matrix4();
    for(const [original] of halves){
      const g=original.geometry;
      const loops=tracePlane(g.attributes.position,g.index,identity,normal,mid,radius*1e-6,true);
      for(const {ring,holes} of tissueRegions(loops)){
        const cells=T.ShapeUtils.triangulateShape(ring,holes);
        if(!cells.length)continue;
        const path=[ring,...holes].flat().map(({x,y})=>normal.clone().multiplyScalar(mid).addScaledVector(u,x).setZ(y));
        const geometry=new T.BufferGeometry().setFromPoints(path);
        geometry.setIndex(cells.flat());geometry.computeVertexNormals();
        const color=original.material.color.clone().lerp(new T.Color(0xffc69b),.27);
        const cap=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.88}));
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
    if(!halves.length)for(const obj of group.children){
      if(!obj.visible)continue;
      const copy=new T.Mesh(obj.geometry,obj.material.clone());
      scene.add(copy);halves.push([obj,copy]);
    }
    const theta=(direction.selectedIndex===2?Number(degrees.value):90*direction.selectedIndex)*Math.PI/180;
    const normal=axis=new T.Vector3(Math.cos(theta),Math.sin(theta),0);
    const bounds=new T.Box3();
    for(const [o] of halves){
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox);
    }
    if(bounds.isEmpty())return;
    const radius=bounds.getSize(new T.Vector3()).dot(normal.clone().setX(Math.abs(normal.x)))*.5;
    const mid=bounds.getCenter(new T.Vector3()).dot(normal)+(Number(cut.value)/50-1)*radius;
    const distance=Number(gap.value)*radius*.0035;
    sections(normal,mid,radius);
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
      g.visible=(isolated?(selected||paired):(system===-1||system===r.system))&&!hidden.has(key);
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
    const matches=items.filter(r=>term?r.label.toLowerCase().includes(term):system===-1||r.system===system);
    matches.sort((a,b)=>name(a).localeCompare(name(b),'ru',{numeric:true}));
    for(const r of matches){
      const b=button('List',(hidden.has(r.key)&&!task?'○ ':'')+name(r),()=>choose(r));
      b.dataset.key=r.key;b.setAttribute('aria-pressed',String(r===current&&!task));
    }
    if(!matches.length)q('List').textContent=t('Табылган жок|Нет совпадений');
  }
  const info=()=>{
    whole();q('Actions').replaceChildren();
    q('Name').textContent=current&&!task?name(current):'';
    q('Info').textContent=current&&!task?note(current)+' · '+(current.source==='study'?t('Окуу схемасы|Учебная реконструкция'):current.source):'';
    const neighbors=q('Neighbors');
    neighbors.hidden=!!task||!current||current.system!==0;
    q('Pairs').replaceChildren();
    if(neighbors.hidden)neighbors.open=false;
    if(!current||task)return;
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
        q('Actions').append(direction,label,degrees,gap,half);
        button('Actions',t('Кесилишке тик кароо|Вид на срез'),()=>{
          if(!+cut.value||+cut.value===100)cut.value=50;
          if(!half.selectedIndex)half.selectedIndex=2;
          slice();
          if(!axis)return;
          const look=axis.clone().multiplyScalar(half.selectedIndex===1?-1:1);
          pitch=Math.asin(look.y);yaw=Math.atan2(look.x,look.z);
          view();
        });
        button('Actions',t('Ажыратуу|Раздвинуть'),()=>travel(90));
        button('Actions',t('Бириктирүү|Собрать'),()=>travel(0));
        q('Actions').append(note);
      }
      if(isolated&&!companion&&children.length>1){
        const select=document.createElement('select');
        select.add(new Option(t('Бардык бөлүктөр|Все части'),'-1'));
        children.forEach((c,i)=>select.add(new Option(c.userData.label.includes('|')?t(c.userData.label):t('Бөлүк |Часть ')+(i+1)+' · '+c.userData.label,i)));
        select.onchange=()=>{layer=+select.value;cut.value=100;sync(true)};q('Actions').append(select);
      }
    }
  };
  async function load(n,r=null){
    const mine=++token;system=n;q('System').value=n;
    companion=null;current=r;isolated=!!r;layer=-1;
    q('Status').textContent=renderer?t('Жүктөлүүдө…|Загрузка…'):t('2D · Маалымдама|2D · Справочник');
    q('List').replaceChildren();info();
    try{
      if(n===-1){for(let s=0;s<slugs.length;s++){await ensure(s);if(mine!==token)return}}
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
    if(r.system!==system&&system!==-1)return load(r.system,r);
    companion=null;current=r;layer=-1;
    if(q('Search').value)isolated=true;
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
    clearTask();current=r;list();info();sync(true);
    q('Ask').textContent=t('Туура! |Верно! ')+name(r);
  }
  q('Quiz').onchange=async()=>{
    const mode=+q('Quiz').value;clearTask();q('Quiz').value=mode;
    hidden.clear();q('Search').value='';
    if(!mode)return load(system);
    const bones=items.filter(x=>!x.system), organs=items.filter(x=>x.system&&x.source!=='study');
    const target=shuffled(mode<=2?bones:mode===5?bones.filter(x=>['femur','tibia','humerus','hip','scapula','ulna','radius'].includes(x.note)):organs)[0];
    const n=target.system;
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
