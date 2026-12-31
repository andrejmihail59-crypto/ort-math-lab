/* Parametric scenes in world coordinates. The camera and rasterizer are shared by all disciplines. */
((w)=>{
  'use strict';
  const studio=typeof module==='object'?require('./geometry23'):w.AG_GEOMETRY;
  const {PI:pi,sin,cos,sqrt,hypot}=Math, rad=pi/180, g=9.81;
  const items=[], mint='#28dcc4',gold='#ffbf59',blue='#57adff',red='#fa737d',white='#e6f6ff';
  const origin=[0,0,0], param=(symbol,value,min=1,max=6,step=1)=>({symbol,value,min,max,step});
  let subject='math';
  function add(id,title,vars,rule,value,build){
    items.push({id,subject,title:title.split('|'),vars,rule:rule.split('|'),value,build});
  }
  const path=(count,fn)=>Array.from({length:count},(_,i)=>fn(i/(count-1)));
  const circle=(r,z)=>path(49,u=>[r*cos(2*pi*u),r*sin(2*pi*u),z]);
  const [a,b,h,r]=['a','b','h','r'].map((s,i)=>param(s,[3,2,4,2][i]));
  function solid(s,shape,x,y,z){
    const faces=studio.models[shape]();
    for(let [i,face] of faces.entries())s.face(face.map(([u,v,w])=>[x*u,y*v,z*w]),i<2?gold:mint);
  }
  add('cube','Куб|Куб',[a],'V = a³ · S = 6a²',a=>[a**3,6*a*a],(s,a)=>solid(s,'cube',a/2,a/2,a/2));
  add('box','Тик бурчтуу параллелепипед|Прямоугольный параллелепипед',[a,b,h],'V = abh · S = 2(ab + ah + bh)',(a,b,h)=>[a*b*h,2*(a*b+a*h+b*h)],(s,a,b,h)=>solid(s,'cube',a/2,b/2,h/2));
  add('pyramid','Туура төрт бурчтуу пирамида|Правильная четырёхугольная пирамида',[a,h],'V = a²h/3 · S = a² + 2a√(h² + a²/4)',(a,h)=>[a*a*h/3,a*a+2*a*hypot(h,a/2)],(s,a,h)=>solid(s,'pyramid',a/2,a/2,h/2));
  add('prism','Тең жактуу үч бурчтуу түз призма|Прямая призма с равносторонним основанием',[a,h],'V = √3 a²h/4 · S = √3 a²/2 + 3ah',(a,h)=>[sqrt(3)*a*a*h/4,sqrt(3)*a*a/2+3*a*h],(s,a,h)=>solid(s,'prism',a/sqrt(3),a/sqrt(3),h/2));
  add('cylinder','Цилиндр|Цилиндр',[r,h],'V = πr²h · S = 2πr(r+h)',(r,h)=>[pi*r*r*h,2*pi*r*(r+h)],(s,r,h)=>solid(s,'cylinder',r,r,h/2));
  add('cone','Конус|Конус',[r,h],'V = πr²h/3 · S = πr(r+√(h²+r²))',(r,h)=>[pi*r*r*h/3,pi*r*(r+hypot(r,h))],(s,r,h)=>solid(s,'cone',r,r,h/2));
  add('sphere','Шар|Шар',[r],'V = 4πr³/3 · S = 4πr²',r=>[4*pi*r**3/3,4*pi*r*r],(s,r)=>{s.ball(origin,r,blue);s.line(circle(r,0),gold);s.line([origin,[r,0,0]],white)});
  add('section','Шардын кесилиши|Сечение шара',[r,param('d/r (%)',50,0,100,5)],'S = π(r² − d²)',(r,p)=>[pi*r*r*(1-(p/100)**2)],(s,r,p)=>{
    for(let i=0;i<6;i++)s.line(circle(r,0).map(([x,y])=>[x*cos(i*pi/6),x*sin(i*pi/6),y]),blue,1);
    s.face(circle(r*sqrt(1-(p/100)**2),r*p/100),gold);
  });
  const xyz=['x','y','z'].map((k,i)=>param(k,i+1,-4,4));
  function axes(s){for(let i=0;i<3;i++){const end=origin.map((_,j)=>i===j?4:0);s.line([end.map(n=>-n),end],[red,mint,blue][i]);s.label(end,'xyz'[i]);}}
  add('point','Мейкиндиктеги чекит|Координаты точки',xyz,'d(O,P) = √(x²+y²+z²)',(...p)=>[hypot(...p)],(s,x,y,z)=>{
    axes(s);s.line([origin,[x,0,0],[x,y,0],[x,y,z]],gold);s.ball([x,y,z],.18,gold);
  });
  add('vector','Векторлорду кошуу|Сложение векторов',xyz,'‖v + (1,2,0)‖ = √((x+1)²+(y+2)²+z²)',(x,y,z)=>[hypot(x+1,y+2,z)],(s,x,y,z)=>{
    const end=[x+1,y+2,z];s.line([origin,[x,y,z],end],mint);s.line([origin,end],gold);s.label(end,'v + u');s.label([x,y,z],'v');s.ball(end,.13,gold);
  });
  add('net','Кубдун жайылмасы|Развёртка куба',[a,param('φ°',30,0,90,5)],'S = 6a² · φ ∈ [0°, 90°]',a=>[6*a*a],(s,a,p)=>{
    const base=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[x*a/2,y*a/2,0]);s.face(base,gold);
    const t=rad*p;
    for(let i=0;i<4;i++){
      const edge=[base[i],base[(i+1)%4]];
      const shift=([x,y,z],angle)=>[x+a*sin(i*pi/2)*cos(angle),y-a*cos(i*pi/2)*cos(angle),z+a*sin(angle)];
      const outer=edge.map(v=>shift(v,t));s.face([...edge,...outer.slice().reverse()],mint);
      if(!i)s.face([...outer,...outer.map(v=>shift(v,2*t)).reverse()],blue);
    }
  });
  subject='physics';
  const mass=param('m (kg)',2,1,8),force=param('F (N)',6,1,16),speed=param('v (m/s)',8,2,16),angle=param('α°',35,5,85,5);
  const bead=(s,p)=>s.ball(p,.18,gold);
  function track(s,fn){s.line(path(51,fn),mint);bead(s,fn(s.time));}
  function carriageState(t,f,m){
    const a=f/m;
    return {a,v:a*t,x:a*t*t/2,weight:m*g};
  }
  function bobState(phase,l){
    // Small-angle harmonic model. Tension is radial, speed is tangential.
    const angle=.15*cos(2*pi*phase);
    const v=-.15*sqrt(g*l)*sin(2*pi*phase);
    return {angle,v,tensionPerMass:g*cos(angle)+v*v/l};
  }
  add('newton','Ньютондун II мыйзамы|Второй закон Ньютона',[force,mass],'a = F/m (m/s²)',(f,m)=>[f/m],(s,f,m)=>{
    const x=-2+carriageState(s.time,f,m).x;s.line([[-2,0,0],[6,0,0]],blue);s.ball([x,0,0],.23*Math.cbrt(m),mint);s.line([[x,0,0],[x+f/5,0,0]],gold);s.label([x+f/5,0,0],'F');
  });
  add('gravity','Оордук күчү|Сила тяжести',[mass,param('g (m/s²)',9.8,1,25,.1)],'F = mg (N)',(m,g)=>[m*g],(s,m,g)=>{
    const r=.28*Math.cbrt(m),length=m*g/28;
    s.ball([0,0,1],r,blue);
    // Offset the vector so that even the smallest force remains outside the mass.
    const x=r+.28,end=[x,0,1-length];
    s.line([[0,0,1],[x,0,1]],white,1);
    s.line([[x,0,1],end],gold,4);s.label([x,0,end[2]-.17-r*.2],'mg ↓');
  });
  add('fall','Эркин түшүү|Свободное падение',[h],'t = √(2h/g) (s) · v = √(2gh) (m/s) · g = 9.81 m/s²',h=>[sqrt(2*h/g),sqrt(2*g*h)],(s,h)=>{s.face(circle(1,-.18),blue);
    track(s,t=>[0,0,h*(1-t*t)]);
    // Equal time steps on a separate scale so the bob never covers a tick.
    for(let i=0;i<=4;i++){
      const z=h*(1-(i/4)**2);
      s.line([[.38,0,z],[.68,0,z]],i%2?mint:white,3);
    }
    s.line([[.53,0,h],[.53,0,0]],blue,1);
    s.label([.7+.18*h,0,h*.59],'Δt = T/4');
  });
  add('slope','Сүрүлүүсүз жантык тегиздик|Наклонная плоскость без трения',[angle],'a = g sin α (m/s²) · g = 9.81 m/s²',a=>[g*sin(rad*a)],(s,a)=>{
    const x=2*cos(rad*a),z=2*sin(rad*a);
    s.face([[-x,-1,z],[x,-1,-z],[x,1,-z],[-x,1,z]],blue);
    track(s,t=>[x*(2*t*t-1)+.18*sin(rad*a),0,z*(1-2*t*t)+.18*cos(rad*a)]);
  });
  add('throw','Бурч менен ыргытуу, абасыз|Бросок под углом в вакууме',[speed,angle],'L = v² sin(2α)/g (m) · g = 9.81 m/s²',(v,a)=>[v*v*sin(2*rad*a)/g],(s,v,a)=>{
    const t=2*v*sin(rad*a)/g,range=v*cos(a*rad)*t,peak=g*t*t/8;
    const point=u=>[range*u,0,4*peak*u*(1-u)];
    const scale=Math.max(range,peak);
    s.line(path(51,point),mint);
    s.ball(point(s.time),scale*.023,gold);
    s.line([[0,0,0],[range,0,0]],blue,1);
    s.line([[range/2,0,0],point(.5)],white,1);
    s.label([range/2,0,peak+scale*.11],'H');
    s.label([range/2,0,-scale*.11],'L');
  });
  const volts=param('U (V)',12,1,24),ohm=param('R₁ (Ω)',4,1,12),other=param('R₂ (Ω)',6,1,12);
  function circuit(s,u,a,b,parallel){
    const loop=[[-2,0,-1],[-2,0,1],[2,0,1],[2,0,-1],[-2,0,-1]];
    s.line(loop,mint);s.label([0,0,-1.31],u+' V');s.ball([0,0,-1],.24,gold);
    if(parallel)s.line([[-2,0,0],[2,0,0]],mint);
    [[parallel?0:-1,0,1],[parallel?0:1,0,parallel?0:1]].forEach((p,i)=>{s.ball(p,.25,red);s.label([p[0],0,p[2]+.32],(i?b:a)+' Ω')});
    // Conventional current flows out of the right (+) terminal. Markers trace paths,
    // not charge speed. Distances are in model units along the rectangular loop.
    function trace(z,t){
      const height=z+1,d=(t%1)*(8+2*height);
      if(d<height)return [2,0,d-1];
      if(d<height+4)return [2-d+height,0,z];
      if(d<2*height+4)return [-2,0,z-(d-height-4)];
      return [-2+d-2*height-4,0,-1];
    }
    bead(s,trace(1,s.time));
    if(parallel)bead(s,trace(0,s.time+.5));
  }
  add('series','Удаалаш туташуу|Последовательная цепь',[volts,ohm,other],'I = U/(R₁+R₂) (A)',(u,a,b)=>[u/(a+b)],(s,...p)=>circuit(s,...p,false));
  add('parallel','Жарыш туташуу|Параллельная цепь',[volts,ohm,other],'I = U/R₁ + U/R₂ (A)',(u,a,b)=>[u/a+u/b],(s,...p)=>circuit(s,...p,true));
  add('field','Түз зымдын магнит талаасы|Поле длинного прямого провода',[param('I (A)',4),param('r (cm)',2)],'B = 20I/r (µT) · r (cm)',(i,r)=>[20*i/r],(s,i,r)=>{
    s.line([[0,0,-3],[0,0,3]],gold,5);s.label([0,0,3],'I ↑');
    for(let j=1;j<=6;j++)s.line(circle(j,0),j===r?gold:blue,1+i/j);
    bead(s,[r*cos(2*pi*s.time),r*sin(2*pi*s.time),0]);
  });
  add('pendulum','Кичине термелүүлөр|Малые колебания маятника',[param('L (m)',2)],'T ≈ 2π√(L/g) (s) · g = 9.81 m/s²',l=>[2*pi*sqrt(l/g)],(s,l)=>{
    const {angle:a}=bobState(s.time,l),p=[l*sin(a),0,-l*cos(a)];s.line([origin,p],mint);bead(s,p);s.ball(origin,.09,white);
  });
  function springState(phase,m,k){
    // Axis positive down. Keep the hanging spring under tension even for m=1, k=50.
    const sag=m*g/k,amplitude=Math.min(.5,.8*sag);
    const x=amplitude*cos(2*pi*phase);
    return {length:2+sag+x,x,v:-amplitude*sqrt(k/m)*sin(2*pi*phase),force:k*(sag+x)};
  }
  add('spring','Пружинадагы жүк|Груз на пружине',[mass,param('k (N/m)',20,5,50,5)],'T = 2π√(m/k) (s)',(m,k)=>[2*pi*sqrt(m/k)],(s,m,k)=>{
    const {length}=springState(s.time,m,k);
    const radius=.3*Math.cbrt(m);
    // Taper to the suspension axis at both ends. Keep the last turn above the mass.
    const coil=path(145,t=>{
      const r=.27*Math.min(1,24*t,24*(1-t));
      return [r*cos(18*pi*t),r*sin(18*pi*t),-(length-radius)*t];
    });
    s.line(coil,mint);
    s.ball([0,0,-length],radius,gold);
  });
  add('mirror','Күзгүдөн чагылуу|Отражение от зеркала',[angle],'∠ = 2α (°) · α ⟂|∠ = 2α (°) · α от нормали',a=>[2*a],(s,a)=>{
    s.face([[-3,-1,0],[3,-1,0],[3,1,0],[-3,1,0]],blue);
    s.line([origin,[0,0,3]],white,1);s.line([[-3*sin(a*rad),0,3*cos(a*rad)],origin,[3*sin(a*rad),0,3*cos(a*rad)]],gold);
  });
  add('refraction','Абадан чөйрөгө өтүү|Преломление из воздуха',[angle,param('n',1.5,1,2,.05)],'β = arcsin(sin α/n) (°)',(a,n)=>[Math.asin(sin(a*rad)/n)/rad],(s,a,n)=>{
    const b=Math.asin(sin(a*rad)/n);s.face(path(65,u=>[2.55*cos(pi*u),0,-2.55*sin(pi*u)]),blue);s.line([[0,0,-3],[0,0,3]],white,1);
    s.line([[-3*sin(a*rad),0,3*cos(a*rad)],origin,[3*sin(b),0,-3*cos(b)]],gold);
  });
  add('pressure','Суудагы басым|Давление толщи воды',[h],'p = ρgh (Pa) · ρ = 1000 kg/m³ · g = 9.81 m/s²',h=>[1000*g*h],(s,h)=>{
    // Fixed seven metre column. The zero of depth is the free surface.
    const top=circle(1,0),base=circle(1,-7);
    s.face(top,blue);s.face(base,blue);
    for(let i=0;i<48;i+=4)s.line([top[i],base[i]],mint,1);
    for(let i=0;i<=7;i++)s.line([[1,0,-i],[1.19,0,-i]],white,2);
    s.label([1.42,0,-h],h+' m');bead(s,[0,0,-h]);s.line([[0,0,0],[0,0,-h]],gold);
  });
  items.at(-1).instrument=depth=>{
    // Dial centre is 35 kPa, 270° full scale, zero at lower left.
    const kPa=g*depth,angleAt=p=>(p/70-.5)*1.5*pi;
    return {kPa,angle:angleAt(kPa),angleAt};
  };
  add('buoyancy','Сууда калкуу|Плавание в воде',[param('ρ (kg/m³)',700,100,1000,50)],'V↓ / V = ρ / 1000',d=>[d/1000],(s,d)=>{
    s.face(circle(2.5,0),blue);
    for(const f of studio.models.cube())s.face(f.map(([x,y,z])=>[x,y,z+1-2*d/1000]),mint);
  });
  items.at(-1).instrument=d=>{
    const ratio=d/1000,depth=2*ratio;
    return {ratio,depth,center:1-depth,lift:-depth/2};
  };
  subject='chemistry';
  const symbols=['','H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar'];
  add('atom','Нейтралдуу атом · катмарлар|Нейтральный атом · оболочки',[param('Z',8,1,18)],'e⁻ = Z · K ≤ 2, L ≤ 8, M ≤ 8 (Z ≤ 18)',z=>[z],(s,z)=>{
    s.ball(origin,.48,red);s.label(origin,symbols[z]);
    [Math.min(z,2),Math.min(Math.max(z-2,0),8),Math.max(0,z-10)].forEach((n,j)=>{
      if(!n)return;
      s.line(circle(j+1,0),blue,1);
      for(let k=0;k<n;k++)s.ball([(j+1)*cos(2*pi*k/n),(j+1)*sin(2*pi*k/n),0],.12,mint);
    });
  });
  items.at(-1).config=z=>{
    const mass=[0,1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35,40][z];
    const orbitals=[];
    for(const [row,name] of ['1s','2s','2p','3s','3p'].entries()){
      const [level,sub]=name,boxes=sub==='s'?1:3;
      // Fill equal-energy orbitals singly before pairing.
      for(let j=0;j<2*boxes&&orbitals.length<z;j++)
        orbitals.push({level:Number(level),sub,row,box:j%boxes,up:j<boxes});
    }
    return {mass,symbol:symbols[z],orbitals};
  };
  add('isotope','Көмүртектин изотоптору|Изотопы углерода',[param('A',12,12,14)],'N = A − Z · Z = 6',a=>[a-6],(s,a)=>{
    // Schematic packing. Keep the six protons fixed when A changes.
    const points=[[0,0,0],[1,1,0],[-1,0,1],[0,-1,-1],[-1,1,0],[1,0,1],
      [0,1,1],[1,-1,0],[0,1,-1],[-1,0,-1],[0,-1,1],[1,0,-1],[-1,-1,0],[2,0,0]];
    points.slice(0,a).forEach((p,i)=>s.ball(p.map(x=>.60*x),.42,i<6?red:blue));
    s.label([0,0,1.43],['¹²C','¹³C','¹⁴C'][a-12]);
  });
  const colors={O:red,C:'#6f8aa7',H:white,N:blue,Cl:mint};
  function molecule(s,center,ends,outer,offset=0,multiple=1){
    const c=[offset,0,0];
    s.ball(c,.43,colors[center]);s.label(c,center);
    for(const [x,y,z] of ends){
      const p=[x+offset,y,z];
      for(let j=0;j<multiple;j++)s.line([[offset,(j-(multiple-1)/2)*.15,0],[p[0],p[1]+(j-(multiple-1)/2)*.15,p[2]]],white,4);
      s.ball(p,outer==='H'?.26:.4,colors[outer]);s.label(p,outer);
    }
  }
  function groups(s,count,draw){for(let i=0;i<count;i++)draw((i-(count-1)/2)*4)}
  const count=param('N',1,1,3);
  const bent=angle=>[-1,1].map(i=>[i*1.25*sin(rad*angle/2),0,1.25*cos(rad*angle/2)]);
  add('water','Суу · бурчтуу молекула|Вода · угловая молекула',[count],'H = 2N · H₂O · ∠HOH ≈ 104.5°',n=>[2*n],(s,n)=>groups(s,n,x=>molecule(s,'O',bent(104.5),'H',x)));
  add('co2','Көмүр кычкыл газы|Диоксид углерода',[count],'O = 2N · O=C=O · 180°',n=>[2*n],(s,n)=>groups(s,n,x=>molecule(s,'C',[[-1.2,0,0],[1.2,0,0]],'O',x,2)));
  add('methane','Метан · тетраэдр|Метан · тетраэдр',[count],'H = 4N · CH₄ · ∠HCH ≈ 109.5°',n=>[4*n],(s,n)=>groups(s,n,x=>molecule(s,'C',[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],'H',x)));
  add('ammonia','Аммиак · пирамида|Аммиак · пирамида',[count],'H = 3N · NH₃ · ∠HNH ≈ 107°',n=>[3*n],(s,n)=>groups(s,n,x=>molecule(s,'N',[0,1,2].map(i=>[1.2*cos(i*2*pi/3),1.2*sin(i*2*pi/3),-1.2*sqrt((.5+cos(107*rad))/(1-cos(107*rad)))]),'H',x)));
  add('salt','NaCl · иондук тор|NaCl · ионная решётка',[param('n',2,1,3)],'N(NaCl) = (2n)³ / 2 · Na⁺ + Cl⁻',n=>[4*n**3],(s,n)=>{
    for(let x=0;x<2*n;x++)for(let y=0;y<2*n;y++)for(let z=0;z<2*n;z++){
      const cl=(x+y+z)%2;s.ball([x-n+.5,y-n+.5,z-n+.5],cl?.48:.27,cl?mint:gold);
    }
  });
  add('reaction','Суунун пайда болушу|Образование воды',[param('H₂',4,1,6),param('O₂',2,1,4)],'N(H₂O) = 2 min(⌊H₂/2⌋, O₂) · 2H₂ + O₂ → 2H₂O',(a,b)=>[2*Math.min(Math.floor(a/2),b)],(s,a,b)=>{
    const made=s.time>.5?Math.min(Math.floor(a/2),b):0;
    for(let j=0;j<2*made;j++)molecule(s,'O',bent(104.5),'H',3*(j-made+.5));
    for(let i=0;i<a-2*made;i++){const x=1.8*(i-(a-2*made-1)/2);s.ball([x,0,2],.26,white);s.ball([x+.82,0,2],.26,white);s.line([[x,0,2],[x+.82,0,2]],white,4)}
    for(let i=0;i<b-made;i++){const x=2*(i-(b-made-1)/2);s.ball([x,0,-2],.4,red);s.ball([x+1.18,0,-2],.4,red);for(const y of [-.078,.078])s.line([[x,y,-2],[x+1.18,y,-2]],red,4)}
  });
  const reaction=items.at(-1);
  reaction.states=(...args)=>[0,1].map(time=>{
    const result=[];
    reaction.build({time,ball:(p,size,color)=>result.push({kind:'ball',points:[p],size,color}),
      line:points=>result.push({kind:'line',points}),label(){}},...args);
    return result;
  });
  subject='biology';
  function part(s,ky,ru,draw){s.part(ky,ru);draw();s.part();}
  add('cell','Жаныбар клеткасы|Животная клетка',[param('r (µm)',5,4,10)],'V ≈ 4πr³/3 (µm³)',r=>[4*pi*r**3/3],(s,r)=>{
    part(s,'Мембрана заттардын өтүшүн жөнгө салат.','Мембрана регулирует перенос веществ.',()=>{for(let z=-3;z<4;z++)s.line(circle(sqrt(1-z*z/16)*r,z*r/4),mint,1)});
    part(s,'Ядродо тукум куучулук маалымат сакталат.','Ядро хранит генетическую информацию.',()=>s.ball(origin,r*.36,blue));
    part(s,'Митохондриянын ички мембранасы бүктөлүп, кристаларды түзөт. Ал жерде АТФ синтезделет.','Складки внутренней мембраны митохондрии образуют кристы. На мембране работают ферменты синтеза АТФ.',()=>{
      for(let i=0;i<5;i++)for(const j of [-.12,0,.12])s.ball([r*.65*cos(i*1.25),r*.65*sin(i*1.25),r*j],r*.12,gold);
    });
    part(s,'Эндоплазмалык тор белок жана липид синтезине катышат.','Эндоплазматическая сеть участвует в синтезе белков и липидов.',()=>{
      for(let i=0;i<4;i++)s.line(Array.from({length:36},(_,j)=>[r*(.36+.07*i)*cos(j*pi/35),r*(.36+.07*i)*sin(j*pi/35),r*(-.25+i*.04)]),blue,3);
    });
    part(s,'Гольджи аппараты заттарды өзгөртүп, иргеп жана таңгактайт.','Аппарат Гольджи модифицирует, сортирует и упаковывает вещества.',()=>{
      for(let i=0;i<5;i++)s.line(Array.from({length:25},(_,j)=>[r*(-.54+.22*cos(j*pi/24)),r*(-.40+.17*sin(j*pi/24)),r*(.16+i*.04)]),red,4);
    });
    part(s,'Рибосомалар белок синтездейт.','Рибосомы синтезируют белки.',()=>{
      for(let i=0;i<16;i++)s.ball([r*.78*cos(i*2.4),r*.78*sin(i*2.4),r*.25*sin(i)],r*.018,white);
    });
    part(s,'Ядрочо — рибосоманын бөлүктөрү ушул жерде чогулат.','Ядрышко — здесь собираются субъединицы рибосом.',()=>s.ball([0,-.1*r,.1*r],.12*r,red));
    part(s,'Цитозоль — цитоплазманын органоиддерди курчаган суюк бөлүгү. Анда зат алмашуунун көптөгөн реакциялары жүрөт.','Цитозоль — жидкая часть цитоплазмы вокруг органелл. Здесь протекают многие реакции обмена веществ.',()=>s.ball([.37*r,.24*r,-.19*r],.05*r,mint));
    part(s,'Лизосомалар — Кычкыл чөйрөдө ферменттер эскирген клетка бөлүктөрүн жана башка заттарды ажыратат.','Лизосомы — В их кислой среде ферменты расщепляют изношенные части клетки и другие вещества.',()=>{
      for(const [x,y,z] of [[0,-.41,.53],[-.39,.04,-.54],[.35,.23,.55],[.38,-.56,0]])s.ball([x*r,y*r,z*r],.09*r,red);
    });
    part(s,'Центриолдор — Клетка борборунда бири-бирине тик жайгашкан жуп. Ар биринин дубалын тогуз топ микротүтүкчө түзөт. Ар бир топто үчтөн түтүкчө бар. Клетка борбору микротүтүкчөлөрдү уюштурат.','Центриоли — Пара в составе клеточного центра. В стенке каждой центриоли девять троек микротрубочек. Клеточный центр организует сеть микротрубочек.',()=>{
      s.line([[.22*r,-.51*r,-.347*r],[.22*r,-.51*r,-.103*r]],mint,4);
      s.line([[.292*r,-.51*r,-.35*r],[.536*r,-.51*r,-.35*r]],mint,4);
    });
    part(s,'Ядро кабыкчасы — Эки мембрана ядрону цитоплазмадан бөлүп турат. Ядролук тешикчелер аркылуу молекулалар тандалып өткөрүлөт.','Ядерная оболочка — Две мембраны отделяют ядро от цитоплазмы. Через поры избирательно проходят молекулы.',()=>{
      s.line(circle(.40*r,.08*r),blue);
    });
  });
  // A second specimen in the cell lesson. The prism gives an upper bound on
  // volume, not the volume of the rounded, irregular mesh.
  items.at(-1).specimen={
    id:'plantCell',subject:'biology',title:['Жалбырактын клеткасы','Клетка листа'],
    vars:[param('a (µm)',40,30,60,5)],sectionable:true,
    rule:['Vₘₐₓ = a × 28 × 24 (µm³)'],value:a=>[a*28*24],
    instrument:(_,a)=>[['a',a,'µm'],['b',24,'µm'],['h',28,'µm'],['Vₘₐₓ',a*28*24,'µm³']],
    note:['Жалбырактын клеткасында чоң вакуоль ядрону четке сүрөт. Хлоропласттар цитоплазмада жайгашат. Клетканын узундугу a, бийиктиги 28 мкм, туурасы 24 мкм. Бурчтары жумуру болгондуктан, көлөмү аны сыртынан камтыган тик бурчтуу параллелепипеддин көлөмүнөн кичине.',
      'В клетке мякоти листа крупная вакуоль смещает ядро к краю. Хлоропласты лежат в цитоплазме. Длина клетки a, высота 28 мкм, ширина 24 мкм. Из-за скруглений её объём меньше объёма описанного прямоугольного параллелепипеда.'],
    build(s,a){
      const x=a/2;
      s.part('Клетка дубалы — курамындагы целлюлоза клеткага бекемдик берет.','Клеточная стенка — волокна целлюлозы придают клетке прочность.');
      s.line([[-x,-12,-14],[x,12,14]],mint);
      s.part('Мембрана — заттардын клеткага киришин жана андан чыгышын жөнгө салат.','Мембрана — избирательно пропускает вещества в клетку и из неё.');
      s.part('Цитозоль — органоиддерди курчап турган суюк чөйрө.','Цитозоль — жидкая среда вокруг органелл.');
      s.part('Вакуоль — клетка ширеси топтолот. Ага суу киргенде клетка дубалына болгон басым жогорулайт.','Вакуоль — содержит клеточный сок. Поступление воды в вакуоль повышает давление содержимого клетки на стенку.');
      s.part('Тонопласт — вакуолду курчап, заттардын өтүшүн жөнгө салган мембрана.','Тонопласт — мембрана, регулирующая обмен веществ между вакуолью и цитозолем.');
      s.part('Ядро — тукум куучулук маалыматтын негизги бөлүгү ушул жерде сакталат.','Ядро — хранит основную часть наследственной информации.');
      s.part('Хлоропласттар — фотосинтез жүрүүчү органоиддер.','Хлоропласты — органеллы, в которых идёт фотосинтез.');
      s.part('Граналар — тилакоиддердин үймөктөрү. Тилакоиддердин мембраналарында жарык энергиясы сиңирилет.','Граны — стопки тилакоидов. В мембранах тилакоидов поглощается энергия света.');
      s.part('Митохондриялар — клеткалык дем алууда АТФ синтезделет.','Митохондрии — синтезируют АТФ в ходе клеточного дыхания.');
    }
  };
  add('plant','Өсүмдүктөгү суу|Транспорт воды в растении',[param('h (cm)',30,10,50,5),param('v (cm/h)',5)],'t = h/v (h)',(h,v)=>[h/v],(s,h,v)=>{
    const top=h/10;
    part(s,'Тамыр суу менен туздарды сиңирет.','Корни поглощают воду и соли.',()=>{for(let i=0;i<8;i++)s.line([origin,[cos(i),sin(i),-1]],gold,4)});
    part(s,'Ксилема суу өткөрөт.','Ксилема проводит воду.',()=>{s.line([origin,[0,0,top]],mint,9);s.ball([0,0,top*s.time],.16,blue)});
    part(s,'Жалбырактан суу бууланат.','Через устьица листа испаряется вода.',()=>{for(let i=0;i<5;i++){
      const a=i*2,z=top*(1-i*.13);s.face([[0,0,z],[cos(a)-.36*sin(a),sin(a)+.36*cos(a),z+.1],[1.7*cos(a),1.7*sin(a),z+.5],[cos(a)+.36*sin(a),sin(a)-.36*cos(a),z+.1]],mint);
    }});
  });
  add('heart','Жүрөктүн камералары|Камеры сердца',[param('f (min⁻¹)',72,50,150),param('V (ml)',70,40,100,5)],'Q = fV/1000 (L/min)',(f,v)=>[f*v/1000],(s,f,v)=>{
    for(let i of [-1,1]){
      const color=i<0?blue:red;
      part(s,i<0?'Оң дүлөйчө денеден кан алат.':'Сол дүлөйчө өпкөдөн кан алат.',i<0?'Правое предсердие принимает кровь из тела.':'Левое предсердие принимает кровь из лёгких.',()=>s.ball([i*.71,0,.78],.54,color));
      part(s,i<0?'Оң карынча канды өпкөгө айдайт.':'Сол карынча канды денеге айдайт.',i<0?'Правый желудочек направляет кровь в лёгкие.':'Левый желудочек направляет кровь в большой круг.',()=>s.ball([i*.71,0,-.58],.63+.07*cos(2*pi*s.time),color));
      s.line([[i*.71,0,.78],[i*.71,0,-.58],[i*1.7,.2,.1],[i*1.7,.2,1.7]],color,6);
    }
  });
  add('lungs','Өпкөнүн желдетилиши|Вентиляция лёгких',[param('f (min⁻¹)',14,8,30),param('V (ml)',500,300,900,50)],'Vₘ = fV/1000 (L/min)',(f,v)=>[f*v/1000],(s,f,v)=>{
    part(s,'Кекиртек абаны бронхторго өткөрөт.','Трахея проводит воздух к бронхам.',()=>s.line([[0,0,2],origin],white,9));
    part(s,'Бронхтор абаны эки өпкөгө бөлүштүрөт.','Бронхи распределяют воздух по лёгким.',()=>{for(const i of [-1,1])s.line([origin,[i,0,-.5]],gold,6)});
    part(s,'Альвеолаларда газ алмашуу жүрөт.','В альвеолах происходит газообмен.',()=>{for(let i of [-1,1])for(let j=-1;j<=1;j++)s.ball([i*(1-j*.18),.15,-.7+j*.7],.72+v/6000*sin(2*pi*s.time),red)});
    part(s,'Оң өпкө үч бөлүктөн турат.','Правое лёгкое состоит из трёх долей.',()=>{
      for(let j=-1;j<=1;j++)s.ball([-1.02,0,j*.65],.66,red);
    });
    part(s,'Сол өпкө эки бөлүктөн турат жана жүрөккө орун калтырат.','Левое лёгкое состоит из двух долей и оставляет место для сердца.',()=>{
      for(let j of [-.55,.55])s.ball([1.08,0,j],.69,red);
    });
  });
  add('circulation','Кан айлануу|Два круга кровообращения',[param('V (L)',5,3,7),param('Q (L/min)',5,3,10)],'t = 60 V/Q (s)',(v,q)=>[60*v/q],s=>{
    // Non-WebGL contingency. Display direction and gas exchange in two
    // labelled paths, with no implication of anatomical geometry.
    for(const sign of [-1,1]){
      const lung=sign>0;
      part(s,lung?'Кичине айлампа':'Чоң айлампа',lung?'Малый круг':'Большой круг',()=>{
        const xy=t=>[sign*1.4*sin(pi*t),0,sign*(2*t-1)];
        s.line(path(24,t=>xy(t/2)),lung?blue:red,5);
        s.line(path(24,t=>xy(.5+t/2)),lung?red:blue,5);
        bead(s,xy(s.time));
        s.label(xy(.5),lung?'O₂ ↑':'O₂ ↓');
      });
    }
  });
  // Atlas-space paths in millimetres. Noncentral capillary strands only
  // provide context. Blue/red indicate the oxygenation at the inlet.
  items.find(m=>m.id==='circulation').routes=flow=>{
    const blue=false,red=true;
    // Two representative pulmonary branches. The capillary beds are enlarged.
    for(const sign of [-1,1]){
      const a=[sign*82,1330,-16],b=[sign*66,1300,-12];
      flow(10,[[14,1282,48],[25,1340,39],[20,1360,23],[sign*40,1344,-17],a],blue,1);
      flow(11,[b,[sign*36,1315,-7],[12,1317,-4]],red,1);
      for(let j=-3;j<=3;j++)flow(20,[a,[sign*(98+j*3),1334,4+j*5],[sign*(107+j*4),1310,7+j*5],[sign*(94+j*4),1297,10+j*5],b],blue,j===0?1:0,true);
    }
    flow(5,[[-18,1313,25],[-7,1295,30],[14,1282,48]],blue,2);
    flow(6,[[12,1317,-4],[29,1301,4],[43,1285,26]],red,2);
    flow(9,[[43,1285,26],[13,1321,18],[8,1372,19],[17,1380,-29],[19,1344,-36],[15,1210,1],[9,1035,22]],red,1);
    flow(14,[[-12,1035,16],[-14,1170,18],[-15,1266,16],[-18,1313,25]],blue,1);
    for(let j=-3;j<=3;j++)flow(14,[[9,1035,22],[10+j*4,1024,26+j*4],[j*3,1010,26+j*4],[-13+j*4,1024,21+j*4],[-12,1035,16]],red,j===0?1:0,true);
    flow(15,[[43,1285,26],[13,1321,18],[8,1372,19],[16,1400,4],[16,1448,6]],red,1);
    // Connect superior outflow and return with a representative exchange bed.
    for(let j=-2;j<=2;j++)flow(15,[[16,1448,6],[11+j*4,1464,9+j*3],
      [18+j*4,1470,10+j*3],[24+j*4,1466,12+j*3],[22,1456,14]],red,j===0?1:0,true);
    flow(16,[[22,1456,14],[22,1418,13],[1,1401,28],[-15,1380,12],[-18,1313,25]],blue,1);
  };
  subject='geography';
  const latitude=param('φ°',42,-90,90),longitude=param('λ°',75,-180,180);
  function grid(s){
    for(let j=-60;j<=60;j+=30)s.line(circle(2*cos(j*rad),2*sin(j*rad)),j?blue:gold,1);
    for(let j=0;j<180;j+=15)s.line(circle(2,0).map(([x,y])=>[x*cos(j*rad),x*sin(j*rad),y]),mint,1);
  }
  add('globe','Кеңдик жана узундук|Широта и долгота',[latitude,longitude],'R∥ = 6371 cos φ (km)',a=>[6371*cos(a*rad)],(s,a,b)=>{
    grid(s);const p=[2*cos(a*rad)*cos(b*rad),2*cos(a*rad)*sin(b*rad),2*sin(a*rad)];
    s.line([origin,p],white);bead(s,p);s.label(p,a+'°, '+b+'°');
  });
  add('relief','Тоо жана түздүк|Горный рельеф и равнина',[param('H (m)',800,100,1500,50),param('L (km)',3)],'i = H/(10L) (%)',(a,b)=>[a/(10*b)],(s,a,b)=>{
    const point=(x,y)=>[x*b,y*b,a/1000*Math.max(0,1-hypot(x,y))];
    for(let i=-8;i<8;i++)for(let j=-8;j<8;j++){
      const face=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>point(x/8,y/8));s.face(face,face[0][2]>a*.00066?white:mint);
    }
    s.line([point(0,0),point(1,0)],gold,4);
  });
  add('parallelLength','Параллель боюнча аралык|Дуга параллели',[latitude,param('Δλ°',60,5,180,5)],'L = 6371 cos φ × Δλπ/180 (km)',(a,d)=>[6371*cos(a*rad)*d*rad],(s,a,d)=>{
    grid(s);s.line(path(51,u=>[2*cos(a*rad)*cos(u*d*rad),2*cos(a*rad)*sin(u*d*rad),2*sin(a*rad)]),gold,6);
  });
  add('day','Жердин айланышы|Вращение Земли',[param('t (h)',6,1,24)],'α = 360° t/24 (°)',t=>[15*t],(s,t)=>{
    grid(s);const a=-pi*t/12;s.line(path(50,u=>[2*cos(a*u),2*sin(a*u),0]),gold,4);
    bead(s,[2*cos(a),2*sin(a),0]);s.line([[0,0,-2.5],[0,0,2.5]],white);
  });
  (typeof module==='object'?require('./interactive25'):w.AG_EXTEND25)(items);
  // The builder accepts phase in [0,1]. Physical time at playback speed 1
  // depends on the current settings, including the two launch components.
  items.find(m=>m.id==='newton').motion=carriageState;
  items.find(m=>m.id==='pendulum').motion=bobState;
  items.find(m=>m.id==='spring').motion=springState;
  // Quantities in SI unless the symbol explicitly carries a classroom unit.
  // Never use the screen coordinates (several apparatuses have compressed scales).
  const instruments={
    cube:(_,a)=>[['a',a],['dₓᵧ',a*Math.SQRT2],['D',a*sqrt(3)]],
    box:(_,a,b,h)=>[['dₓᵧ',hypot(a,b)],['D',hypot(a,b,h)],['Sₓᵧ',a*b],['Sₓ𝓏',a*h],['Sᵧ𝓏',b*h]],
    pyramid:(_,a,h)=>[['ℓ',hypot(a/2,h)],['SA',hypot(a/Math.SQRT2,h)],['dₓᵧ',a*Math.SQRT2]],
    prism:(_,a,h)=>[['h△',a*sqrt(3)/2],['S△',a*a*sqrt(3)/4],['d▯',hypot(a,h)]],
    cylinder:(_,r,h)=>[['D',2*r],['C',2*pi*r],['S▯',2*r*h],['d▯',hypot(2*r,h)]],
    cone:(_,r,h)=>[['D',2*r],['ℓ',hypot(r,h)],['α',360*r/hypot(r,h),'°'],['S△',r*h]],
    sphere:(_,r)=>[['D',2*r],['C',2*pi*r],['S○',pi*r*r]],
    section:(_,r,p)=>[['d',r*p/100],['ρ',r*sqrt(1-(p/100)**2)],['h',r*(1-p/100)]],
    frustum:(_,R,r,h)=>[['R−r',R-r],['ℓ',hypot(R-r,h)],['S₁',pi*R*R],['S₂',pi*r*r],['S₃',pi*(R+r)*hypot(R-r,h)]],
    point:(_,x,y,z)=>[['dₓᵧ',hypot(x,y)],['dₓ𝓏',hypot(x,z)],['dᵧ𝓏',hypot(y,z)]],
    vector:(_,x,y,z)=>[['‖v‖',hypot(x,y,z)],['v·u',x+2*y],['Σx',x+1],['Σy',y+2],['Σz',z]],
    net:(_,a,p)=>[['φ',p,'°'],['h₁',a*sin(rad*p)],['S₁',a*a],['Σℓ',12*a]],
    numberLine:(u,a,b)=>[['x₀',a],['Δx',u*b],['x',a+u*b],['|Δx|',Math.abs(u*b)]],
    fraction:(_,p,q)=>[['⌊p/q⌋',Math.floor(p/q)],['p mod q',p%q],['1/q',100/q,'%']],
    array25:(_,a,b)=>[['a',a],['b',b],['P',2*(a+b)],['S',a*b]],
    ratio25:(_,a,b,k)=>[['a/b',a/b],['k',k],['ka',k*a],['kb',k*b],['ka/kb',k*a/(k*b)]],
    balance:(_,a,b,c,x)=>[['ax+b',a*x+b],['c',c],['Δ',a*x+b-c],['x₀−x',(c-b)/a-x]],
    cubeSum:(_,a,b)=>[['a³',a**3],['3a²b',3*a*a*b],['3ab²',3*a*b*b],['b³',b**3]],
    squareSum:(_,a,b)=>[['a²',a*a],['ab',a*b],['2ab',2*a*b],['b²',b*b]],
    parabola:(_,p,q)=>[['x₁',p],['x₂',q],['f(0)',p*q],['Δ',(p-q)**2]],
    system25:(_,a,b)=>[['2x',b-a],['2y',a+b],['y−x',a],['y+x',b]],
    unitCircle:(_,d)=>[['α/π',d/180],['cos²α',cos(rad*d)**2],['sin²α',sin(rad*d)**2]],
    triangle25:(_,a,x,h)=>[['AC',hypot(x,h)],['BC',hypot(a-x,h)],['β',Math.atan2(h,a-x)/rad,'°']],
    pythagoras:(_,a,b)=>[['a²',a*a],['b²',b*b],['c²',a*a+b*b],['α',Math.atan2(b,a)/rad,'°']],
    polygon:(_,n,a)=>[['α',360/n,'°'],['R',a/(2*sin(pi/n))],['r',a/(2*Math.tan(pi/n))],['S△',a*a/(4*Math.tan(pi/n))]],
    arithSeq:(_,a,d,n)=>[['a₁',a],['d',d],['Sₙ',n*(2*a+(n-1)*d)/2]],
    geomSeq:(_,a,q,n)=>[['a₁',a],['q',q],['Sₙ',q===1?a*n:a*(q**n-1)/(q-1)]],
    log25:(_,a,n)=>[['a⁰',1],['aⁿ⁻¹',a**(n-1)],['aⁿ',a**n]],
    mean25:(_,a,b,c)=>{
      const avg=(a+b+c)/3;
      return [['Σ',3*avg],['a−μ',a-avg],['b−μ',b-avg],['c−μ',c-avg]];
    },
    prob25:(_,a,b)=>[['P(A₁)',a/(a+b)],['P(A₂|A₁)',(a-1)/(a+b-1)],['C(A,2)',a*(a-1)/2]],
    tangent:(_,x)=>[['Δx',1],['Δy',2*x],['k',2*x],['b',-x*x]],
    integral:(_,n)=>{
      const lo=(n-1)*(2*n-1)/(6*n*n),hi=lo+1/n;
      return [['Δx',1/n],['Lₙ',lo],['I',1/3],['Rₙ',hi],['Rₙ−I',hi-1/3]];
    },
    sale:(_,p,d)=>[['P',p],['Δ',p*d/100],['P′',p-p*d/100],['P′/P',100-d,'%']],
    water:(_,n)=>[['∠HOH',104.5,'°'],['O',n],['H',2*n],['σ',2*n]],
    co2:(_,n)=>[['∠OCO',180,'°'],['C',n],['O',2*n],['σ',2*n],['π',2*n]],
    ammonia:(_,n)=>[['∠HNH',107,'°'],['N',n],['H',3*n],['σ',3*n]],
    methane:(_,n)=>[['∠HCH',Math.acos(-1/3)/rad,'°'],['C',n],['H',4*n],['σ',4*n]],
    earthLayers:(_,d)=>[['d',d,'km'],['r',6371-d,'km'],['r/R',100*(1-d/6371),'%']],
    cell:(_,r)=>[['D',2*r,'μm'],['S',4*pi*r*r,'μm²'],['S/V',3/r,'μm⁻¹']],
    plant:(u,h,v)=>[['t',u*h/v,'h'],['h',h,'cm'],['v',v,'cm/h']],
    circulation:(u,v,q)=>[['V',v,'L'],['Q',q,'L/min'],['t',60*u*v/q,'s'],['Qt',v*u,'L']],
    brain:(_,v,t)=>[['v',v,'m/s'],['Δt',t,'ms'],['s',v*t,'mm']],
    skeleton:(_,h,k)=>[['H',h,'cm'],['k',k],['h',10*h/k,'mm']],
    digestion:(_,l,v)=>[['L',l,'cm'],['v',v,'cm/s'],['t',l/v,'s']],
    visualPath:(_,l,v)=>[['L',l*10,'mm'],['v',v,'m/s'],['t',10000*l/v,'µs']],
    dna:(_,n,p)=>{
      const at=Math.round(n*p/100);
      return [['A–T',at],['G–C',n-at],['H',3*n-at],['Δz',.34,'nm'],['Δφ',(n-1)*360/10.5,'°']];
    },
    fall:(u,h)=>{
      const t=u*sqrt(2*h/g);
      return [['t',t,'s'],['v↓',g*t,'m/s'],['h',h*(1-u*u),'m'],['s',h*u*u,'m']];
    },
    throw:(u,v,a)=>{
      const vx=v*cos(a*rad),vy=v*sin(a*rad),t=2*vy/g*u;
      return [['t',t,'s'],['x',vx*t,'m'],['h',vy*t-g*t*t/2,'m'],['vₓ',vx,'m/s'],['vᵧ',vy-g*t,'m/s'],['H',vy*vy/(2*g),'m']];
    },
    slope:(u,a)=>{
      const acc=g*sin(rad*a),t=u*sqrt(8/acc);
      return [['t',t,'s'],['s',4*u*u,'m'],['v',acc*t,'m/s'],['a',acc,'m/s²'],['N/m',g*cos(a*rad),'N/kg']];
    },
    friction:(u,v,k)=>[['t',u*v/(k*g),'s'],['s',v*v*u*(2-u)/(2*g*k),'m'],['v',v*(1-u),'m/s'],['a',u===1?0:-k*g,'m/s²']],
    gravity:(_,m,a)=>[['m',m,'kg'],['g',a,'m/s²'],['F↓',m*a,'N']],
    pressure:(_,h)=>[['h',h,'m'],['ρ',1000,'kg/m³'],['Δp',g*h,'kPa']],
    buoyancy:(_,d)=>[['ρ',d,'kg/m³'],['V↓/V',d/10,'%'],['Fₐ/V',d*g,'N/m³']],
    lever:(_,f,l,r)=>[['F₁',f,'N'],['F₂',f*l/r,'N'],['M₁',f*l,'N·m'],['M₂',-f*l,'N·m'],['ΣM',0,'N·m']],
    series:(_,v,a,b)=>{
      const i=v/(a+b);
      return [['R',a+b,'Ω'],['I₁ = I₂',i,'A'],['U₁',a*i,'V'],['U₂',b*i,'V'],['P',i*v,'W']];
    },
    parallel:(_,v,a,b)=>[['I₁',v/a,'A'],['I₂',v/b,'A'],['I',v/a+v/b,'A'],['R',a*b/(a+b),'Ω'],['P',v*v*(1/a+1/b),'W']],
    field:(_,i,r)=>[['I',i,'A'],['r',r,'cm'],['B',20*i/r,'µT']],
    mirror:(_,a)=>[['α',a,'°'],['α′',a,'°'],['2α',2*a,'°']],
    refraction:(_,a,n)=>[['α',a,'°'],['β',Math.asin(sin(a*rad)/n)/rad,'°'],['n₂/n₁',n,''],['v₂/c',1/n,'']],
    tank:(u,v,a,b)=>[['t',u*v/(a+b),'min'],['V',v*u,'L'],['Q',a+b,'L/min'],['V₁',a*u*v/(a+b),'L'],['V₂',b*u*v/(a+b),'L']],
    reaction:(u,a,b)=>{
      if(u>.25&&u<.75)return [['ΣH',a*2,''],['ΣO',b*2,'']];
      const extent=u>.5?Math.min(Math.floor(a/2),b):0;
      return [['H₂',a-2*extent,''],['O₂',b-extent,''],['H₂O',2*extent,''],['ΣH',a*2,''],['ΣO',b*2,'']];
    },
    atom:(_,z)=>[['Z',z,''],['K',Math.min(z,2),''],['L',Math.min(8,Math.max(0,z-2)),''],['M',Math.max(0,z-10),'']],
    isotope:(_,a)=>[['A',a,''],['p⁺',6,''],['n⁰',a-6,'']],
    salt:(_,n)=>[['Na⁺',4*n**3,''],['Cl⁻',4*n**3,''],['Σq',0,'e']],
    relief:(_,h,l)=>[['H',h,'m'],['L',l,'km'],['i',h/(10*l),'%'],['α',Math.atan(h/(1000*l))/rad,'°']],
    parallelLength:(_,a,d)=>[['R∥',6371*cos(a*rad),'km'],['Δλ',d,'°'],['L',6371*cos(a*rad)*d*rad,'km']],
    day:(_,t)=>[['t',t,'h'],['ω',15,'°/h'],['α',t*15,'°']],
    globe:(_,a,b)=>[['φ',a,'°'],['λ',b,'°'],['R∥',6371*cos(a*rad),'km']],
    heart:(u,rate,v)=>[['T',60/rate,'s'],['t',60*u/rate,'s'],['SV',v,'mL'],['Q',rate*v/1000,'L/min']],
    lungs:(u,rate,v)=>[['T',60/rate,'s'],['ΔV',v*(1-cos(2*pi*u))/2,'mL'],['V̇',rate*v/1000,'L/min']]
  };
  for(const name of ['meeting','chase','trip']){
    instruments[name]=(u,d,x,y=0)=>{
      const rel=name==='chase'?x-y:x+y,t=u*d/rel;
      const rows=[['t',t,'h'],['s₁',x*t,'km'],['Δs',d*(1-u),'km']];
      if(y)rows.push(['s₂',y*t,'km'],['vᵣ',rel,'km/h']);
      return rows;
    };
  }
  for(const m of items){
    if(instruments[m.id]){
      // Readouts take time and variables. A bench may already own instrument(v)
      // for physical geometry, which must never be overwritten by UI data.
      m.readouts=instruments[m.id];
      m.instrument??=m.readouts;
    }
    m.oneShot=['newton','fall','throw','slope','friction','meeting','chase','trip','tank','reaction'].includes(m.id);
  }
  const seconds={
    newton:()=>1,
    friction:(speed,mu)=>speed/(mu*g),
    fall:h=>sqrt(2*h/g),
    throw:(v,a)=>2*v*sin(a*rad)/g,
    slope:a=>sqrt(8/(g*sin(a*rad))),
    pendulum:l=>2*pi*sqrt(l/g),
    spring:(m,k)=>2*pi*sqrt(m/k)
  };
  for(const m of items)if(seconds[m.id])m.duration=seconds[m.id];
  // Educational Wiggers sequence, normalised to one beat. Windows express
  // the order of events, not patient-specific pressure or valve measurements.
  function cycle(time){
    const u=time-Math.floor(time);
    const ramp=(a,b)=>{
      const x=Math.max(0,Math.min(1,(u-a)/(b-a)));
      return x*x*(3-2*x);
    };
    const phase=u<.15?0:u<.22?1:u<.52?2:u<.61?3:4;
    return {phase,atrium:ramp(0,.14)-ramp(.15,.35),
      // Preserve both volume plateaus during the closed-valve intervals.
      empty:ramp(.22,.52)-.8*ramp(.61,.85)+.2*(1-ramp(0,.15)),
      inlet:1-ramp(.115,.15)+ramp(.61,.655),
      outlet:ramp(.22,.265)-ramp(.475,.52)};
  }
  for(const item of items)if(item.id==='heart'||item.id==='circulation')item.cycle=cycle;
  // Whole-volume lessons only. Charts, vectors, orbitals and rays are not solids.
  const sections=new Set(['cell','plant','heart','lungs','circulation','brain','skeleton','digestion','visualPath','earthLayers','relief']);
  for(const m of items)m.sectionable=sections.has(m.id)||!!studio.sectionData(m.id,m.vars.map(v=>v.value),0,0);
  if(typeof module==='object')module.exports=items;
  else w.AG23_MODELS=items;
})(globalThis);
