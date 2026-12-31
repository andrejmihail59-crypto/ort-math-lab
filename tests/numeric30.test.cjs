'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {canonical}=require('../question-selection19');
const [ky,ru]=['ky','ru'].map(lang=>new Map(teacherRows(null,lang)
  .filter(q=>canonical(q).startsWith('ort26-')&&['A','B'].includes(q.sec))
  .map(q=>[canonical(q),q])));
const tokens=value=>String(value||'').match(/\\\(.*?\\\)|\d+(?:[.,]\d+)?/g)||[];
// These prompts were compared side by side. Some numerals are spelled out,
// percentages are written in the opposite order and a unit price is implicit in RU.
// Normalize only those exact phrases so a future numerical change still fails.
function normalize(id,lang,value){
  const text=String(value||'');
  if(lang==='ky')return id==='ort26-math-084'?text.replace('Бешөө','5'):text;
  switch(id){
    case 'ort26-math-093':return text.replace('вдвое','2');
    case 'ort26-math-098':return text.replace('честных игральных кубика','честных игральных кубика 1–6');
    case 'ort26-quant-064':return text.replace('Цена ','Цена 1 ');
    case 'ort26-quant-117':return text.replace('шесть двоек, четыре пятёрки и десять девяток','2 × 6, 5 × 4, 9 × 10');
    case 'ort26-quant-151':return text.replace('Три восьмых','3/8');
    case 'ort26-quant-162':return text.replace('Три одинаковых','3 одинаковых');
    case 'ort26-quant-164':return text.replace('трёх','3');
    case 'ort26-quant-176':return text.replace('трое','3').replace('пятеро','5');
    case 'ort26-quant-259':return text.replace('двенадцатого','12');
    default:return text;
  }
}
const reorder=new Set(['090','101','198','230','259','1103'].map(n=>'ort26-quant-'+n));
test('30 · compare numerical givens, formulas, answer options and drawing geometry across all active bilingual maths',()=>{
  assert.deepEqual([...ky.keys()].sort(),[...ru.keys()].sort());
  for(const [id,k] of ky){
    const r=ru.get(id);
    const givens=q=>[q.question,...(q.columns||[])].map(value=>{
      const seq=tokens(normalize(id,q.language,value));
      return reorder.has(id)?seq.sort():seq;
    });
    assert.deepEqual(givens(k),givens(r),id);
    assert.equal(k.answer,r.answer,id);
    assert.deepEqual(k.options.map(tokens),r.options.map(tokens),id);
    const geometry=q=>String(q.figure||'').replace(/aria-label="[^"]*"/g,'').replace(/>[\p{L} ]+</gu,'><');
    assert.equal(geometry(k),geometry(r),id);
  }
});
test('30 · independently solve all 15 prompts with non-identical numeral sequences',()=>{
  const dice=Array.from({length:36},(_,i)=>[1+i%6,1+Math.floor(i/6)]).filter(([a,b])=>a+b===8);
  const values=Array(6).fill(2).concat(Array(4).fill(5),Array(10).fill(9));
  const tickets=Array.from({length:16},(_,i)=>i).filter(n=>(460-30*n)%50===0);
  const results={
    'math-084':19+15-(32-5),'math-093':28/(2**2),
    'math-098':dice.filter(([a,b])=>a*b===15).length/dice.length,
    'quant-090':80*(100-65)/100,'quant-101':Math.max(...tickets),
    'quant-117':(values[9]+values[10])/2,'quant-151':54*8/3/3,
    'quant-162':500/(5*240/(3*4)),'quant-164':1/[...Array(10).keys()].filter(n=>n%2&&n>3).length,
    'quant-176':'n+'+4*(5-3),'quant-259':(3+11*7)%5,
    'quant-1103':Array.from({length:42},(_,i)=>101+i).find(n=>n%6===5&&n%7===2)
  };
  for(const pool of [ky,ru]){
    for(const [slug,expected] of Object.entries(results)){
      const q=pool.get('ort26-'+slug);
      const answers=Array.from(q.options,s=>{
        if(s.startsWith('n'))return s;
        const [a,b=1]=s.split('/').map(Number);
        return a/b;
      });
      assert.deepEqual(answers.flatMap((v,i)=>v===expected?[i]:[]),[q.answer],slug);
    }
    // For any positive samsa price s the bread price is (5-2)s/(3-1).
    for(const [n,a,b] of [['064',(5-2)/(3-1),1],['198',75*12,12*75],['230',80*35/2,200*7]]){
      assert.equal(pool.get('ort26-quant-'+n).answer,a>b?0:a<b?1:2,n);
    }
  }
});

test('30 · first 16 differently worded solution pairs give the same column relationship',()=>{
  const cases={
    1:[700-90,609], 2:[-((-5)**2),(-5)**2-50], 3:[12.5*3.6,46], 4:[37*40,39*38],
    5:[180-(90-33),90+33], 8:[(9*6-7*5)*10,63*3],
    14:[Math.sqrt(45)-Math.sqrt(20),5/Math.sqrt(5)],
    15:[Math.hypot((17-7)/2,12),17-(17-7)/2], 16:[11/(11-9),5],
    18:[.5*.5,.5*.5], 23:[(-5+7)/2,1.5], 25:[1-2*(1-2*7),4*7],
    27:[(-2-3)**2+3,(3+2)**2-2], 30:[7*6+6,8**2-16]
  };
  for(const pool of [ky,ru]){
    const row=n=>pool.get('ort26-math-'+String(n).padStart(3,'0'));
    for(const [n,[a,b]] of Object.entries(cases)){
      assert.equal(row(n).answer,Math.abs(a-b)<1e-10?2:a>b?0:1,n);
    }
    for(const t of [.5,2])assert((t-2)**2<(t+2)**2);
    assert.equal(row(12).answer,3);
    for(const side of [12,13.5])assert(9-5<side&&side<9+5);
    assert.equal(row(24).answer,3);
  }
});

test('30 · solve the remaining legacy math-series discrepancies from 031 through 099',()=>{
  const factorial=n=>n<2?1:n*factorial(n-1);
  const gcd=(a,b)=>b===0?a:gcd(b,a%b);
  const sums=[];
  for(let a=2;a<=27;a++)for(let b=2;b<=10;b++)if(a**b===729)sums.push(a+b);
  const next=a=>Math.abs(2*a-7);
  const seq=Array.from({length:31},(_,i)=>i-15);
  const expected={
    31:(72036-36)/48,33:20/5,35:((5*3+1)/2+4)/3,36:3*(13+7)/5,
    44:(3**9-3**7)/(3**6+3**5),47:3+(30-6)*3/4,52:2*(11+3),
    53:(8**2+6**2)/4+'π',55:next(next(next(6))),57:42*160/10,58:Math.hypot(12,5),
    59:Math.min(...sums),63:seq.filter(x=>Math.abs(x-2)+Math.abs(x+4)===6).length,
    64:seq.filter(x=>-7<=3-2*x&&3-2*x<5).reduce((a,b)=>a+b,0),
    65:-Math.sqrt(2*4+1),66:3*((5+1)/2)**2+1,67:9**2-2*14,69:4**3-3*4,
    70:3-1,72:6/-Math.sqrt(54/6),73:13*26/2,74:Number(7n**103n%10n),75:gcd(84,126),
    77:4*6/(6-4),78:2*40*60/(40+60),81:(4*3+3*2)/(7*6),
    82:factorial(5)-2*factorial(4),83:2*10-9,85:(3*2+6*3+8*5)/10,
    86:8*250**2/10000,87:(40*6-4*30-40/2)+'°',92:75*(1-(2/5)**2),
    95:5-9*2/6,97:(420+180)*12/180
  };
  const value=s=>{
    if(/[π°]/.test(s))return s;
    const [n,d=1]=s.replace('−','-').replace(',','.').split('/').map(Number);
    return n/d;
  };
  for(const pool of [ky,ru]){
    for(const n of [...Object.keys(expected),41,99]){
      const id='ort26-math-'+String(n).padStart(3,'0'),q=pool.get(id);
      const valid=Array.from(q.options,value).flatMap((v,i)=>{
        const ok=n===41?Math.abs(v-8)<=.03000001:n===99?v>=4&&(v-1)%3===0:v===expected[n];
        return ok?[i]:[];
      });
      assert.deepEqual(valid,[q.answer],id);
    }
  }
});

test('30 · quant 002–046: recompute comparisons and keys where the explanations use different steps',()=>{
  const cmp=(a,b)=>Math.abs(a-b)<1e-10?2:a>b?0:1;
  const columns={
    2:[5-3*2,0],5:[2+3/8,2.38],9:[.8-.08,18/25],10:[Math.ceil(2*17/3+1)-1,11],
    12:[(3+2)/2,(-1-6)/2],13:[6*15/20,22/5],14:[37*35,27*48],
    16:[Math.sqrt(14**2-7**2),12],21:[60-6*(10-4)/2,40],23:[4*5/Math.sqrt(2),14],
    25:[Math.sqrt(5**2-3**2),4],26:[7**(Math.log(3)/Math.log(7)),3],
    28:[2*Math.PI/3,2],30:[Math.hypot(4,2),4.5]
  };
  for(const pool of [ky,ru]){
    const row=n=>pool.get('ort26-quant-'+String(n).padStart(3,'0'));
    for(const [n,[a,b]] of Object.entries(columns))assert.equal(row(n).answer,cmp(a,b),n);
    assert.notEqual(cmp(7-4,3),cmp(14-8,3));
    assert.equal(row(24).answer,3);
    const results={
      31:(.046*1000-.6).toString().replace('.',','),32:'−18a²b',
      33:Math.floor(143/7),35:5*5,43:'K',44:(2*(5+2*3)-4)/6,
      45:2*13+2*Math.sqrt(13**2-5**2),46:1000+999
    };
    for(const [n,value] of Object.entries(results))assert.equal(row(n).options[row(n).answer],String(value),n);
    const fraction=row(37);
    const valid=Array.from(fraction.options).flatMap((s,i)=>{
      const [a,b=1]=s.split('/').map(Number);
      return 3*b<7*a&&2*a<b?[i]:[];
    });
    assert.deepEqual(valid,[fraction.answer]);
  }
});
