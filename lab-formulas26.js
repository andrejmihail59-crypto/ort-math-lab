// One entry per result, followed by any auxiliary identities. Keep presentation
// separate from the numeric model and from the plain-language prediction key.
(function(root){
  'use strict';
  const rules=String.raw`
cube V=a^3;S=6a^2
box V=abh;S=2(ab+ah+bh)
pyramid V=\frac{a^2h}{3};S=a^2+2a\sqrt{h^2+\frac{a^2}{4}}
prism V=\frac{\sqrt{3}a^2h}{4};S=\frac{\sqrt{3}a^2}{2}+3ah
cylinder V=\pi r^2h;S=2\pi r(r+h)
cone V=\frac{\pi r^2h}{3};S=\pi r(r+\sqrt{h^2+r^2})
sphere V=\frac{4\pi r^3}{3};S=4\pi r^2
section S=\pi(r^2-d^2)
point d(O,P)=\sqrt{x^2+y^2+z^2}
vector \|v+(1,2,0)\|=\sqrt{(x+1)^2+(y+2)^2+z^2}
net S=6a^2;\varphi\in[0^\circ,90^\circ]
newton a=\frac{F}{m}~m/s^2
gravity F=mg~N
fall t=\sqrt{\frac{2h}{g}}~s;v=\sqrt{2gh}~m/s;g=9.81~m/s^2
slope a=g\sin\alpha~m/s^2;g=9.81~m/s^2
throw L=\frac{v^2\sin(2\alpha)}{g}~m;g=9.81~m/s^2
series I=\frac{U}{R_1+R_2}~A
parallel I=\frac{U}{R_1}+\frac{U}{R_2}~A
field B=\frac{20I}{r}~\mu T;r~cm
pendulum T\approx2\pi\sqrt{\frac{L}{g}}~s;g=9.81~m/s^2
spring T=2\pi\sqrt{\frac{m}{k}}~s
mirror \theta=2\alpha~{}^\circ
refraction \beta=\arcsin\left(\frac{\sin\alpha}{n}\right)~{}^\circ
pressure p=\rho gh~Pa;\rho=1000~kg/m^3;g=9.81~m/s^2
buoyancy \frac{V_{\downarrow}}{V}=\frac{\rho}{1000}
atom N_{e^-}=Z;K\le2,\ L\le8,\ M\le8\ (Z\le18)
isotope N=A-Z;Z=6
water N_\mathrm{H}=2N;\mathrm{H_2O};\angle\mathrm{HOH}\approx104.5^\circ
co2 N_\mathrm{O}=2N;\mathrm{O{=}C{=}O};180^\circ
methane N_\mathrm{H}=4N;\mathrm{CH_4};\angle\mathrm{HCH}\approx109.5^\circ
ammonia N_\mathrm{H}=3N;\mathrm{NH_3};\angle\mathrm{HNH}\approx107^\circ
salt N(\mathrm{NaCl})=\frac{(2n)^3}{2};\mathrm{Na^++Cl^-}
reaction N(\mathrm{H_2O})=2\min\left(\left\lfloor\frac{N_{\mathrm{H_2}}}{2}\right\rfloor,N_{\mathrm{O_2}}\right);2\mathrm{H_2}+\mathrm{O_2}\to2\mathrm{H_2O}
cell V\approx\frac{4\pi r^3}{3}~\mu m^3
plant t=\frac{h}{v}~h
heart Q=\frac{fV}{1000}~L/min
lungs V_m=\frac{fV}{1000}~L/min
circulation t=\frac{60V}{Q}~s
globe R_{\parallel}=6371\cos\varphi~km
relief i=\frac{H}{10L}~\%
parallelLength L=6371\cos\varphi\cdot\frac{\Delta\lambda\pi}{180}~km
day \alpha=\frac{360^\circ t}{24}~{}^\circ
numberLine c=a+b
fraction x=\frac{p}{q};x_{\%}=\frac{100p}{q}~\%
array25 N=ab;a=\frac{N}{b}
ratio25 a'=ka;b'=kb;\frac{a'}{b'}=\frac{a}{b}
balance x_0=\frac{c-b}{a};\Delta=ax+b-c
cubeSum V=(a+b)^3;V=a^3+3a^2b+3ab^2+b^3
squareSum S=(a+b)^2;S=a^2+2ab+b^2
parabola x_0=\frac{p+q}{2};y_0=-\frac{(p-q)^2}{4}
system25 x=\frac{b-a}{2};y=\frac{a+b}{2}
unitCircle x=\cos\alpha;y=\sin\alpha
triangle25 S=\frac{ah}{2};\alpha=\operatorname{atan2}(h,x)~{}^\circ;P=a+AC+BC
pythagoras c^2=a^2+b^2;c=\sqrt{a^2+b^2}
polygon P=na;S=\frac{na^2}{4\tan(\frac{\pi}{n})}
frustum V=\frac{\pi h(R^2+Rr+r^2)}{3};S=\pi(R^2+r^2+(R+r)l);l=\sqrt{(R-r)^2+h^2}
arithSeq a_n=a_1+(n-1)d
geomSeq a_n=a_1q^{n-1}
log25 x=a^n;\log_a x=n
mean25 \mu=\frac{a+b+c}{3}
prob25 P(AA)=\frac{A(A-1)}{(A+B)(A+B-1)};C=\frac{(A+B)(A+B-1)}2
tangent f(x_0)=x_0^2;k=2x_0
integral R_n=\sum_{i=1}^n\frac{1}{n}\left(\frac{i}{n}\right)^2;I=\int_0^1 x^2\,dx
meeting t=\frac{S}{v_1+v_2}~h
chase t=\frac{S}{v_1-v_2}~h
trip t=\frac{S}{v_1}~h
tank t=\frac{V}{q_1+q_2}~min
sale P'=P\left(1-\frac{d}{100}\right);\Delta=\frac{Pd}{100}
lever F_2=\frac{F_1l_1}{l_2}~N;M=F_1l_1~N{\cdot}m
friction s=\frac{v_0^2}{2\mu g}~m;t=\frac{v_0}{\mu g}~s
brain s=\frac{v\Delta t}{1000}~m
dna L=0{,}34(N-1)~nm;H=3N-\operatorname{round}\left(\frac{Np}{100}\right)
skeleton h=\frac{H}{k}~cm
digestion t=\frac{L}{v}~s
visualPath t=\frac{10L}{v}~ms
earthLayers r=6371-d~km
`.trim().split('\n');
  const formulae=new Map(rules.map(row=>{
    const split=row.indexOf(' ');
    return [row.slice(0,split),row.slice(split+1).split(';').map(item=>item.split('~'))];
  }));
  function lines(id,values){
    return formulae.get(id)?.slice(0,values?.length).map(([tex,unit],i)=>{
      const result=values?'\\;\\to\\;'+values[i].replace(',','{,}'):'';
      const units=unit?'\\,\\mathrm{'+unit+'}':'';
      return tex+result+(values?units:unit?'\\;('+units+')':'');
    });
  }
  if(typeof module!=='undefined')module.exports=lines;
  else root.AG26_FORMULAS=lines;
})(globalThis);
