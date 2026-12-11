(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const ui = window.AGARTUU_CERTIFICATES;
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || '';
  const language = $('#language');
  const form = $('#verifyRecipient');
  const endpoint = '/api/certificates/verify/' + encodeURIComponent(id);
  let award;
  let failed = false;
  let result = null;

  function render() {
    const lang = language.value;
    const t = ui.strings[lang];
    document.documentElement.lang = lang;
    $('#certificateTitle').textContent = t.verify;
    $('#certificateState').textContent = award ? t.valid : failed ? t.missing : '';
    form.hidden = !award;
    form.querySelector('label').textContent = t.verifyName;
    form.querySelector('button').textContent = t.check;
    form.querySelector('output').textContent = result === null ? '' : result === 'error' ? t.unavailable : result ? t.matches : t.mismatch;
    if (!award) return;
    $('#certificateFacts').replaceChildren(...[
      [t.contest, award.contest], [t.place, award.place], [t.score, award.score], [t.date, ui.date(award.awardedAt)]
    ].map(([key, value]) => {
      const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = key;
      detail.textContent = value;
      row.append(term, detail);
      return row;
    }));
  }
  language.value = params.get('lang') === 'ru' ? 'ru' : 'ky';
  language.onchange = render;
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: form.elements.recipient.value })
      });
      if (!response.ok) throw Error();
      result = (await response.json()).matches;
    } catch { result = 'error'; }
    finally { button.disabled = false; render(); }
  };
  form.elements.recipient.oninput = () => { result = null; render(); };
  fetch(endpoint, { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error();
    award = (await response.json()).certificate;
  }).catch(() => { failed = true; }).finally(render);
})();
