'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),katex=require('katex');
const expressions=require('../lab-formulas26'),models=require('../lab23-models');
test('Each lab has textbook equations and one rendered result for each measured quantity',()=>{
  for(const m of models){
    const rules=expressions(m.id);
    assert(rules?.length,m.id);
    for(const param of ['value','min','max']){
      const result=m.value(...m.vars.map(x=>x[param]));
      assert(result.every(Number.isFinite),m.id);
      const output=expressions(m.id,result.map(n=>n.toFixed(2).replace('.',',')));
      assert.equal(output.length,result.length,m.id);
      for(const tex of rules.concat(output)){
        assert.match(katex.renderToString(tex,{strict:'ignore',throwOnError:true,output:'mathml'}),/<math/);
        assert(!tex.split('\\mathrm')[0].includes('/'),tex);
      }
    }
  }
  assert.match(expressions('prism')[0],/\\frac.*\\sqrt/);
});
test('Exam notation renders an unambiguous quotient, root, power, indices and explicit systems',()=>{
  const {notation}=require('../question-format1942');
  for(const [source,element] of [['(x²+1)/(x+2)','mfrac'],['(1/2)/(3/4)','mfrac'],['∛27','mroot'],
    ['sin(π/2)','mfrac'],['x₀ = 5','msub'],['2^12','msup'],[String.raw`\(\begin{cases}2x+y=4\\x-y=2\end{cases}\)`,'mtable']]){
    const result=katex.renderToString(notation(source).slice(2,-2),{output:'mathml'});
    assert(result.includes('<'+element),source);
    if(source==='(1/2)/(3/4)')assert.equal(result.match(/<mfrac/g).length,3);
  }
  for(const raw of ['строки 5–10','4–8-саптар','https://testing.kg/2/5','китеп / дептер'])assert.equal(notation(raw),raw);
});

test('Kyrgyz suffixes, Russian prose and explicit nested expressions keep their mathematical scope',()=>{
  const {inlineNotation,notation}=require('../question-format1942');
  const examples=[
    ['Запастын 1/5и калды.',String.raw`Запастын \(\frac{1}{5}\)и калды.`],
    ['5/8 саат',String.raw`\(\frac{5}{8}\) саат`],
    ['Итого 5√3 см.',String.raw`Итого \(5\sqrt{3}\) см.`],
    ['√(1−9/25)=4/5.',String.raw`\(\sqrt{1-\frac{9}{25}}\)=\(\frac{4}{5}\).`],
    ['160/2⁴=10 г',String.raw`\(\frac{160}{2^{4}}\)=10 г`]
  ];
  for(const [input,expected] of examples){
    assert.equal(inlineNotation(input),expected);
    assert.equal(inlineNotation(expected),expected);
    for(const [,tex] of expected.matchAll(/\\\(([\s\S]*?)\\\)/gu))katex.renderToString(tex,{throwOnError:true});
  }
  for(const text of ['12/03/2025','https://testing.kg/2/5','китеп / дептер','км/ч','саптар 5–10','путь 1 / 3',String.raw`\(\frac{1/2}{3/4}\)`]){
    assert.equal(inlineNotation(text),text);
  }
  assert.equal(notation('(1/3)⁻²'),String.raw`\((\frac{1}{3})^{-2}\)`);
});
