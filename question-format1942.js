(function (global) {
  'use strict';

  const comparisons = {
    'ort191-divisor-count': ['', ''],
    'ort191-decimal-order': ['', ''],
    'ort191-opposite-inputs': ['f(x) = x² − 3x.', 'f(x) = x² − 3x.'],
    'ort191-unknown-weights': ['Бир топтогу орточо упай 12, экинчисинде 16. Топтордун мүчөлөрүнүн саны белгисиз.',
      'В одной группе средний балл 12, в другой 16. Число участников в группах неизвестно.'],
    'ort192-parity-cancellation': ['n — бүтүн сан. Калдыктар 2ге бөлгөндө алынат.',
      'n — целое число. Остатки получены при делении на 2.'],
    'ort192-unbalanced-mean': ['Төрт сандын тизмеси 2, 3, 4, 11.', 'Дан ряд 2, 3, 4, 11.'],
    'ort192-root-versus-step': ['', ''],
    'ort194r-regroup-power-bases': ['', ''],
    'ort194r-mean-deviation-shift': ['2, 4 жана 6 сандарынын ар бирине 3 кошулду.', 'К каждому из чисел 2, 4 и 6 прибавили 3.'],
  };
  const equations = {
    '8160001': ['|x − 9| = 6', 'Эки чечимдин көбөйтүндүсү = ?', 'Произведение двух решений = ?'],
    '8160003': ['x < 0', '|x| − x = ?', '|x| − x = ?'],
    '8160004': ['|x − 4| = |x + 8|', 'x = ?', 'x = ?'],
    '8160005': ['3|x − 7| + 2 = 11', 'Эң чоң чечим = ?', 'Наибольшее решение = ?'],
    'ort193-cancel-with-domain': ['\\(\\frac{x^2-4}{x-2}=5\\)', 'x = ?\nx ∈ ℝ', 'x = ?\nx ∈ ℝ'],
    'ort194-radical-offshoot': ['√(x+5)=x−1', 'x = ?\nx ∈ ℝ', 'x = ?\nx ∈ ℝ'],
    'ort194-opposite-signs-root': ['|2x−1|=5', 'Бардык чыныгы тамырлардын көбөйтүндүсү = ?', 'Произведение всех действительных корней = ?'],
  };
  const reviewed = {
    'ort193-market-map-1': 'Текстке эң ылайык аталыш кайсы?',
    'ort194-adjacent-angle-difference': 'Жалпы жактары бирөө болуп, калган эки жагы түз сызык түзгөн бурчтардын айырмасы 30°. Кичине бурч = ?',
    '700086': 'Чатыр : үй',
    'ort191-fewer-ambiguities': '«Мээрим Айгүлгө анын дептерин берди». Дептер Мээримдики экени кайсы вариантта так айтылган?',
    'ort194-manner-where-adverb': 'Что обозначает слово «осторожно» в предложении «Мастер осторожно открыл ящик»?',
  };
  const comparisonInstruction = /(?:^|(?<=[.!?])\s+)(?:(?:Чоңдуктарды|Берилген (?:маалыматтын|шарттын) негизинде чоңдуктарды|Акыркы бааларды) салыштыр(?:ыңыз|гыла)|Кайсы чоңдук чоң экенин аныктаңыз|Туура жоопту тандаңыз|Сравните (?:величины|итоговые цены|длины хорд)|Выберите правильный ответ)[.!?]?$/iu;
  const completionInstruction = /^(?:Сүйлөмдү толуктаңыз|Сүйлөмдү толуктагыла|Бош орундарды толтуруңуз|Дополните предложение|Заполните пропуски)[.:!]\s*/iu;
  const boilerplate = /(?:^|(?<=[.!?])\s+)(?:Туура жоопту танда(?:ңыз|гыла)|Выберите правильный ответ)[.!?]?$/iu;

  function prompt(row, language = 'ky') {
    const original = String(row.question ?? row.prompt ?? '').trim();
    const section = row.sec || row.section;
    const id = String(row.canonicalId ?? row.id ?? '').replace(/-(ky|ru)$/u, '');
    const locale = language === 'ru' ? 1 : 0;
    if (Object.hasOwn(reviewed, id) && (language === 'ru') === (id === 'ort194-manner-where-adverb')) return reviewed[id];
    if (section === 'A' && row.columns?.length === 2) {
      return Object.hasOwn(comparisons, id) ? comparisons[id][locale] : original.replace(comparisonInstruction, '');
    }
    if (section === 'B' && Object.hasOwn(equations, id)) {
      const [formula, ...goals] = equations[id];
      return notation(formula) + '\n' + goals[locale].split('\n').map(notation).join('\n');
    }
    if (section === 'C') {
      if (row.kind !== 'completion') {
        const quoted=original.match(/«([\p{L} -]+\s*:\s*[\p{L} -]+)»/u);
        if(quoted && /^(?:Электр тогун өлчөөчү|Выберите пару с той же связью)/u.test(original))return quoted[1].replace(/\s*:\s*/u,' : ');
      }
      const stem = original.match(/^([\p{L}][\p{L}\p{M}\s–-]{0,48}\s*:\s*[\p{L}][\p{L}\p{M}\s–-]{0,48})(?=[.!?\n]|\s*=\s*\?|$)/u);
      if (stem && row.kind !== 'completion' && !/_{2,}|…\s*…/u.test(original)) {
        return stem[1].replace(/\s*:\s*/u, ' : ').trim();
      }
      return original.replace(completionInstruction, '').replace(boilerplate, '');
    }
    return (original.replace(boilerplate, '') || original);
  }

  const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  // Only group self-contained operands. Explicit TeX takes precedence.
  function quotient(source) {
    if(!source.includes('/') || /\d+\/\d+\/\d+/u.test(source))return source;
    const stacked=source.match(/^\(([^()]+)\)\s*\/\s*\(([^()]+)\)$/u);
    if(stacked)return '\\frac{'+quotient(stacked[1])+'}{'+quotient(stacked[2])+'}';
    const atom=String.raw`(?:[√∛]?(?:\([^()/]+\)|[a-zA-Zπ]|\d+(?:[.,]\d+)?)(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\d+)?)`;
    const expr=new RegExp(String.raw`(?<![\w.,/√∛^)])(${atom})\s*\/\s*(${atom})(?![\w.,/(⁰¹²³⁴⁵⁶⁷⁸⁹^])`,'gu');
    const trim=x=>x.startsWith('(')&&x.endsWith(')')?x.slice(1,-1):x;
    return source.replace(expr,(_,a,b)=>'\\frac{'+trim(a)+'}{'+trim(b)+'}');
  }
  function notation(value) {
    const raw = String(value ?? '').trim();
    const expression = raw.replace(/\.$/u, '');
    if (raw.includes('://') || raw.includes('\\(') || !/[\d/=√∛<>∈²³⁴⁵⁶⁷⁸⁹]/u.test(expression) ||
        !/^[a-zA-Z0-9ℝπ∛⁻₀₁₂₃₄₅₆₇₈₉\s+*/^−–%.,:;|()<>=≤≥≠∈√°⁰¹²³⁴⁵⁶⁷⁸⁹?−]+$/u.test(expression)) return raw;
    if (/^[a-z]+\/[a-z]+$/iu.test(expression) && !/^[a-z]\/[a-z]$/iu.test(expression)) return raw;
    const tex = quotient(expression)
      .replace(/⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu,(_,digits)=>'^{-'+[...digits].map(d=>superscripts.indexOf(d)).join('')+'}')
      .replace(/[−–]/gu, '-')
      .replace(/√\(([^()]+)\)/gu, '\\sqrt{$1}')
      .replace(/√(\d+(?:[.,]\d+)?|[a-zA-Z])/gu, '\\sqrt{$1}')
      .replace(/∛\(([^()]+)\)/gu, '\\sqrt[3]{$1}')
      .replace(/∛(\d+(?:[.,]\d+)?|[a-zA-Z])/gu, '\\sqrt[3]{$1}')
      .replace(/π/gu,'\\pi ')
      .replace(/\b(sin|cos|tan|cot|log|ln)(?=\(|\s)/gu,'\\$1 ')
      .replace(/\^(\d+)/gu,'^{$1}')
      .replace(/[₀₁₂₃₄₅₆₇₈₉]+/gu,digits=>'_{'+[...digits].map(d=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).join('')+'}')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu, digits => '^{' + [...digits].map(digit => superscripts.indexOf(digit)).join('') + '}')
      .replace(/[ℝ≤≥≠∈°%]/gu, symbol => ({ℝ:'\\mathbb{R}', '≤':'\\le ', '≥':'\\ge ', '≠':'\\ne ', '∈':'\\in ', '°':'^{\\circ}', '%':'\\%'})[symbol]);
    return '\\(' + tex + '\\)' + (raw.endsWith('.') ? '.' : '');
  }

  // Match only standalone mathematical tokens inside prose. In particular,
  // avoid interpreting dates, URLs, answer separators and existing TeX.
  const number=String.raw`\d+(?:[.,]\d+)?`;
  const power=String.raw`(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\d+)?`;
  const base=String.raw`(?:${number}|[a-zA-Zπ])`;
  const radical=String.raw`[√∛](?:\([a-zA-Z0-9π. ,+*/^−⁰¹²³⁴⁵⁶⁷⁸⁹-]{1,75}\)|${base})`;
  const operand=String.raw`(?:${radical}|${base})${power}`;
  // Allow Kyrgyz suffixes directly after a number, such as 2/5ин.
  const inlineMath = new RegExp([
    String.raw`\\\([\s\S]*?\\\)`,String.raw`(?:https?:\/\/|www\.)[^\s]+`,
    String.raw`(?<![\p{L}\d_./^])(?:${operand}/${operand}|${base}?${radical}|${base}\^\d+)(?![a-zA-Z\d_/(^⁰¹²³⁴⁵⁶⁷⁸⁹]|[.,]\d)`
  ].join('|'),'gu');
  function inlineNotation(value) {
    const text=String(value??'');
    if (!/[√∛/^]/u.test(text)) return text;
    return text.replace(inlineMath,token=>{
      if(token.startsWith('\\(')||token.includes('://')||token.startsWith('www.'))return token;
      // Single-letter abbreviations (e.g. km/h) and alternatives in a
      // sentence should be left alone unless a number is involved.
      if(!/[√∛\d]/u.test(token))return token;
      return notation(token);
    });
  }

  function renderText(target, value) {
    const pieces = String(value ?? '').split(/(<u>[^<>]+<\/u>)/giu);
    if (pieces.length === 1) {
      global.AGARTUU_MATH.text(target, inlineNotation(value));
      return;
    }
    const fragment = global.document.createDocumentFragment();
    for (const piece of pieces.filter(Boolean)) {
      const underline = /^<u>/iu.test(piece);
      const span = global.document.createElement(underline ? 'u' : 'span');
      global.AGARTUU_MATH.text(span, inlineNotation(underline ? piece.slice(3,-4) : piece));
      fragment.append(span);
    }
    target.replaceChildren(fragment);
  }

  function comparisonKey(language){
    return language==='ru'?'А — больше в колонке А · Б — больше в колонке Б · В — равны · Г — недостаточно данных':
      'А — А колонкасындагы чоңдук чоң · Б — Б колонкасындагы чоңдук чоң · В — барабар · Г — маалымат жетишсиз';
  }
  function readingLines(value, width = 38, measure = text => text.length) {
    let number = 0;
    return String(value ?? '').trim().split(/\n\s*\n/u).map(paragraph => {
      const lines = [];
      let line = '';
      for (const word of paragraph.match(/\\\([^\n]*?\\\)|[^\s]+/gu) || []) {
        if (line && measure(line + ' ' + word) > width) {
          lines.push({ text:line, label:++number % 5 === 0 ? number : null });
          line = '';
        }
        line += (line ? ' ' : '') + word;
      }
      if (line) lines.push({ text:line, label:++number % 5 === 0 ? number : null });
      return lines;
    });
  }

  // References are part of the public prompt. Never derive them from solution evidence.
  function readingReferences(prompt, length) {
    const text = String(prompt ?? '');
    const suffix = text.match(/\(([^()]+)\)$/u);
    if (!suffix) return [];
    const refs = [];
    for (const label of suffix[1].split(/,\s*/u)) {
      const match = /^(?:[Сс]трок(?:а|и) )?(\d{1,4})(?:[–-](\d{1,4}))?(?:-сап(?:тар)?)?$/u.exec(label);
      if (!match || !/(?:строк|сап)/iu.test(label)) return [];
      const first = Number(match[1]), last = Number(match[2] || first);
      if (!first || last < first || last > length) return [];
      refs.push({first,last,label});
    }
    return refs;
  }

  function mountReading(details, value, language, state) {
    if (!details || !value) return;
    const button = global.document.createElement('button');
    button.type = 'button';
    button.className = 'secondary-btn ag-reading-toggle';
    button.textContent = language === 'ru' ? 'Номера строк' : 'Сап номерлери';
    const content = global.document.createElement('div');
    content.className = 'ag-reading-text';
    content.lang = language;
    content.tabIndex = 0;
    if (state.passage !== value) {
      state.passage = value;
      state.scroll = 0;
    }
    content.addEventListener('scroll', () => {
      if(content.isConnected&&details.open&&state.passage===value)state.scroll=content.scrollTop;
    });
    const stable = global.AGARTUU_EXPLANATION?.lines(value);
    function render() {
      button.setAttribute('aria-pressed', String(state.numbered));
      content.replaceChildren();
      if (!state.numbered) {
        for (const text of String(value).trim().split(/\n\s*\n/u)) {
          const paragraph = global.document.createElement(/^(?:I|II) үзүндү\./u.test(text) ? 'h3' : 'p');
          global.AGARTUU_MATH.text(paragraph, text);
          content.append(paragraph);
        }
        return;
      }
      let index = 0;
      const paragraphs=stable ? stable.reduce((groups,line)=>{
        (groups[line.paragraph] ||= []).push({...line,label:line.number % 5 === 0 ? line.number : null});
        return groups;
      },[]) : readingLines(value);
      for (const lines of paragraphs) {
        const paragraph = global.document.createElement('div');
        paragraph.className = 'ag-reading-paragraph';
        if (lines[0]?.heading) paragraph.classList.add('ag-review-reading-heading');
        for (const line of lines) {
          const row = global.document.createElement('div');
          row.className = 'ag-reading-line';
          row.dataset.line = ++index;
          const number = global.document.createElement('span');
          number.textContent = line.label ?? '';
          const text = global.document.createElement('span');
          global.AGARTUU_MATH.text(text, line.text);
          row.append(number, text);
          paragraph.append(row);
        }
        content.append(paragraph);
      }
    }
    details.open = state.open;
    details.addEventListener('toggle', () => { state.open = details.open; });
    button.addEventListener('click', () => {
      state.numbered = !state.numbered;
      const fraction=content.scrollTop/Math.max(1,content.scrollHeight-content.clientHeight);
      render();
      content.scrollTop=fraction*(content.scrollHeight-content.clientHeight);
      state.scroll=content.scrollTop;
    });
    // A line number belongs to the edition of the passage, independent of CSS wrapping.
    const parent=details.parentElement;
    const layout=global.document.createElement('div'),questions=global.document.createElement('div');
    layout.className='reading25';questions.className='readingQuestions25';
    const lead=parent.querySelector('.ag-clean-prompt');
    const options=parent.querySelector('.pt-options,.ag-exam-choices');
    if(lead&&options){
      const anchor=details.compareDocumentPosition(lead)&4?details:lead;
      anchor.before(layout);layout.append(details,questions);
      for(const node of [lead,parent.querySelector('.ag-exam-diagram'),options])if(node)questions.append(node);
      const toggle=global.document.createElement('button');
      toggle.className='ag16-btn readSwitch25';toggle.type='button';
      const sync=()=>{
        toggle.textContent=details.open?(language==='ru'?'К вопросу':'Суроого'):(language==='ru'?'К тексту':'Текстке');
        toggle.setAttribute('aria-expanded',details.open);
      };
      toggle.onclick=()=>{
        details.open=!details.open;state.open=details.open;
        if(details.open)content.scrollTop=state.scroll||0;
        sync();
      };
      layout.prepend(toggle);sync();details.addEventListener('toggle',sync);
    }
    details.append(button, content);
    render();
    content.scrollTop = state.scroll || 0;

  }

  const api = { prompt, comparisonKey, notation, inlineNotation, renderText, readingLines, readingReferences, mountReading };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.AGARTUU_QUESTION_FORMAT = api;
})(typeof window === 'object' ? window : globalThis);
