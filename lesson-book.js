(() => {
  'use strict';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function list(tag, values) {
    const node = element(tag);
    node.append(...values.map(value => element('li', value)));
    return node;
  }

  function solution(title, steps) {
    const node = element('details', undefined, 'lesson-solution');
    node.append(element('summary', title), list('ol', Array.isArray(steps) ? steps : [steps]));
    return node;
  }

  function visual({ caption, flow, chart }) {
    const figure = element('figure', undefined, 'lesson-figure');
    figure.append(element('figcaption', caption));
    if (flow) figure.append(list('ol', flow));
    if (chart) {
      const [unit, ...data] = chart;
      const maximum = Math.max(...data.map(([, value]) => value));
      const bars = element('ul', undefined, 'lesson-chart');
      for (const [label, value] of data) {
        const item = element('li');
        const bar = element('span', undefined, 'lesson-chart-bar');
        bar.setAttribute('aria-hidden', 'true');
        bar.style.setProperty('--bar-width', `${100 * value / maximum}%`);
        item.append(element('span', label), bar, element('b', value + ' ' + unit));
        bars.append(item);
      }
      figure.append(bars);
    }
    return figure;
  }

  function render(chapter) {
    const book = element('div', undefined, 'lesson-book');
    for (const [title, ...paragraphs] of chapter.sections) {
      book.append(element('h3', title), ...paragraphs.map(text => element('p', text)));
    }
    book.append(element('h3', 'Формулалар жана эрежелер'), list('ul', chapter.rules));
    if (chapter.visual) book.append(visual(chapter.visual));
    book.append(element('h3', `Кадамдык мисалдар · ${chapter.examples.length}`));
    for (const [prompt, steps] of chapter.examples) book.append(solution(prompt, steps));
    book.append(element('h3', 'Типтүү каталар'), list('ul', chapter.mistakes),
      element('h3', 'Өз алдынча тапшырмалар'));
    for (const [prompt, answer] of chapter.exercises) book.append(solution(prompt, answer));
    return book;
  }

  window.AGARTUU_LESSON_BOOK = { render };
})();
