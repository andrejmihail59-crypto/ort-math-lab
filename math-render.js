(() => {
  'use strict';

  function formula(target, source, displayMode = false) {
    if (!window.katex || !source.trim()) {
      target.textContent = source;
      return false;
    }
    try {
      window.katex.render(source, target, {
        displayMode, output: 'mathml', trust: false, throwOnError: true, maxExpand: 350, maxSize: 15, strict: 'ignore'
      });
      return true;
    } catch {
      target.textContent = source;
      return false;
    }
  }

  function text(target, value) {
    const pieces = String(value ?? '').split(/(\\\([^\r\n]{1,250}?\\\))/g);
    target.replaceChildren(...pieces.filter(Boolean).map((piece) => {
      if (!piece.startsWith('\\(') || !piece.endsWith('\\)')) return document.createTextNode(piece);
      const span = document.createElement('span');
      formula(span, piece.slice(2, -2));
      return span;
    }));
  }

  window.AGARTUU_MATH = { formula, text };
})();
