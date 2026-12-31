(() => {
  'use strict';

  const strings = {
    ky: {
      title: 'СЕРТИФИКАТ', subtitle: 'Таймаштагы жетишкендиги үчүн', place: 'орун',
      contest: 'Таймаш', score: 'Упай', date: 'Датасы', organizer: 'Уюштуруучу мугалим',
      verify: 'Аныктыгын текшерүү', view: 'Сертификатты көрүү', download: 'Жүктөп алуу', close: 'Жабуу',
      cabinet: 'Менин сертификаттарым', organized: 'Мен уюштурган таймаштардын сертификаттары', empty: 'Сертификаттар азырынча жок.', next: 'Дагы көрсөтүү',
      language: 'Сертификаттын тили', valid: 'Сертификат ырасталды', missing: 'Сертификат табылган жок.',
      verifyName: 'Сертификаттагы аты-жөнү', check: 'Аты-жөнүн текшерүү', matches: 'Аты-жөнү дал келет.',
      mismatch: 'Аты-жөнү дал келген жок.', unavailable: 'Сертификатты жүктөө мүмкүн болгон жок.'
    },
    ru: {
      title: 'СЕРТИФИКАТ', subtitle: 'За достижение в соревновании', place: 'место',
      contest: 'Соревнование', score: 'Баллы', date: 'Дата', organizer: 'Учитель-организатор',
      verify: 'Проверка подлинности', view: 'Посмотреть сертификат', download: 'Скачать', close: 'Закрыть',
      cabinet: 'Мои сертификаты', organized: 'Сертификаты моих соревнований', empty: 'Сертификатов пока нет.', next: 'Показать ещё',
      language: 'Язык сертификата', valid: 'Сертификат подтверждён', missing: 'Сертификат не найден.',
      verifyName: 'Имя и фамилия в сертификате', check: 'Сверить имя и фамилию', matches: 'Имя и фамилия совпадают.',
      mismatch: 'Имя и фамилия не совпадают.', unavailable: 'Не удалось загрузить сертификат.'
    }
  };
  const accents = ['#b68837', '#74869e', '#a36646'];
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  function date(value) {
    const pieces = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bishkek', day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(new Date(value));
    return ['day', 'month', 'year'].map(part => pieces.find(piece => piece.type === part)?.value).join('.');

  }
  let language = 'ky';
  try { if (localStorage.getItem('agartuu_language_v16') === 'ru') language = 'ru'; } catch {}
  const setLanguage = value => { language = value === 'ru' ? 'ru' : 'ky'; };

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = element('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  function pdf(canvas) {
    // A single full-resolution raster preserves Kyrgyz and Russian glyphs on all readers.
    const image = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', .97).split(',')[1]), char => char.charCodeAt(0));
    const encoder = new TextEncoder();
    const parts = [];
    const offsets = [0];
    let size = 0;
    function append(value) {
      const bytes = typeof value === 'string' ? encoder.encode(value) : value;
      parts.push(bytes);
      size += bytes.length;
    }
    function object(...chunks) {
      const number = offsets.length;
      offsets.push(size);
      append(number + ' 0 obj\n');
      chunks.forEach(append);
      append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>');
    object('<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width ' +
      canvas.width + ' /Height ' + canvas.height + ' /Length ' + image.length + ' >>\nstream\n', image, '\nendstream');
    const drawing = 'q 841.89 0 0 595.28 0 0 cm /Im Do Q\n';
    object('<< /Length ' + drawing.length + ' >>\nstream\n' + drawing + 'endstream');
    const index = size;
    append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    offsets.slice(1).forEach(offset => append(String(offset).padStart(10, '0') + ' 00000 n \n'));
    append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + index + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }

  async function png(canvas) {
    const original = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!original) throw Error('PNG');
    const bytes = new Uint8Array(await original.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const chunk = new Uint8Array(21);
    const metadata = new DataView(chunk.buffer);
    metadata.setUint32(0, 9);
    chunk.set([112, 72, 89, 115], 4); // pHYs
    metadata.setUint32(8, 11811); // Approx. 300 pixels per inch.
    metadata.setUint32(12, 11811);
    chunk[16] = 1; // Unit is meters.
    let crc = 0xffffffff;
    for (const value of chunk.subarray(4, 17)) {
      crc ^= value;
      for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    metadata.setUint32(17, (crc ^ 0xffffffff) >>> 0);
    const parts = [bytes.subarray(0, 33), chunk]; // Signature and IHDR.
    for (let cursor = 33; cursor < bytes.length;) {
      const end = cursor + 12 + view.getUint32(cursor);
      if (view.getUint32(cursor + 4) !== 0x70485973) parts.push(bytes.subarray(cursor, end));
      cursor = end;
    }
    return new Blob(parts, { type: 'image/png' });
  }

  function medal(ctx, place, x, y) {
    ctx.fillStyle = '#2161ba';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 52);
    ctx.lineTo(x - 17, y - 12);
    ctx.lineTo(x + 17, y - 12);
    ctx.lineTo(x + 30, y - 52);
    ctx.lineTo(x + 14, y - 52);
    ctx.lineTo(x, y - 26);
    ctx.lineTo(x - 14, y - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accents[place - 1];
    ctx.beginPath();
    ctx.arc(x, y + 9, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffffa0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y + 9, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 25px system-ui';
    ctx.fillStyle = '#fff';
    ctx.fillText(String(place), x, y + 18);
  }

  function draw(canvas, award, qr, lang) {
    const t = strings[lang];
    canvas.width = 3508;
    canvas.height = 2480;
    const ctx = canvas.getContext('2d');
    const w = 1400;
    const h = w * canvas.height / canvas.width;
    ctx.scale(canvas.width / w, canvas.width / w);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#225dad';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(35, 35, w - 70, h - 70);
    ctx.fillStyle = '#1856a7';
    ctx.fillRect(35, 35, w - 70, 9);
    ctx.textAlign = 'center';
    const write = (text, x, y, size, weight, limit, color = '#112c54') => {
      ctx.fillStyle = color;
      ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
      const measure = ctx.measureText(text).width;
      if (measure > limit) ctx.font = weight + ' ' + Math.floor(size * limit / measure) + 'px system-ui, sans-serif';
      ctx.fillText(text, x, y);
    };
    write('A G A R T U U', 700, 129, 25, 750, 1000, '#1856a7');
    medal(ctx, award.place, 700, 227);
    write(t.title, 700, 354, 70, 760, 1100);
    write(t.subtitle, 700, 406, 23, 450, 1100, '#436088');
    write(award.recipient, 700, 511, 55, 740, 1135);
    ctx.fillStyle = '#c4d9f1';
    ctx.fillRect(310, 548, 780, 2);
    const place = lang === 'ru' ? award.place + '-е ' + t.place : award.place + '-' + t.place;
    write(place + '  ·  ' + t.score + ' ' + award.score.toLocaleString(lang === 'ru' ? 'ru-RU' : 'ky-KG'),
      700, 609, 32, 720, 1150, '#1856a7');
    write(award.contest, 700, 672, 30, 650, 1090);
    ctx.textAlign = 'left';
    write(t.organizer, 94, 774, 17, 600, 780, '#436088');
    write(award.organizer, 94, 813, 26, 650, 780);
    write(t.date + '  ' + date(award.awardedAt), 94, 868, 19, 550, 780, '#436088');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, 1114, 722, 175, 175);
    ctx.textAlign = 'center';
    write(t.verify, 1201, 915, 13, 550, 210, '#436088');
  }

  async function renderDialog(id, key) {
    const documentUrl = '/api/certificates/document/' + encodeURIComponent(id);
    const options = { cache: 'no-store', headers: key ? { Authorization: 'Bearer ' + key } : {} };
    const response = await fetch(documentUrl, options);
    if (!response.ok) throw Error(strings[language].missing);
    const { certificate } = await response.json();
    const verification = new URL('/certificate.html', location.origin);
    verification.searchParams.set('id', certificate.id);
    const qr = new Image();
    if (certificate.design !== 17) {
      const qrResponse = await fetch('/api/qr?text=' + encodeURIComponent(verification.href));
      if (!qrResponse.ok) throw Error(strings[language].unavailable);
      qr.src = (await qrResponse.json()).dataUrl;
      await qr.decode();
    }
    const dialog = element('dialog');
    dialog.className = 'certificate-dialog';
    const header = element('header');
    const heading = element('h2');
    heading.id = 'certificateDialogTitle';
    dialog.setAttribute('aria-labelledby', heading.id);
    const close = element('button');
    close.type = 'button';
    close.onclick = () => dialog.close();
    header.append(heading, close);
    const canvas = element('canvas');
    const footer = element('footer');
    const select = element('select');
    select.add(new Option('Кыргызча', 'ky'));
    select.add(new Option('Русский', 'ru'));
    select.value = language;
    const label = element('span');
    const pdfButton = element('button');
    const pngButton = element('button');
    const verificationLink = element('a');
    verificationLink.href = verification.href;
    verificationLink.target = '_blank';
    verificationLink.rel = 'noopener noreferrer';
    footer.append(label, select, pdfButton, pngButton, verificationLink);
    const name = () => 'AGARTUU-' + certificate.place + '-' + certificate.id.slice(0, 8) + '-' + select.value;
    pdfButton.onclick = () => download(pdf(canvas), name() + '.pdf');
    pngButton.onclick = async () => {
      pngButton.disabled = true;
      const filename = name() + '.png';
      try { download(await png(canvas), filename); }
      catch { heading.textContent = strings[select.value].unavailable; }
      finally { pngButton.disabled = false; }
    };
    let revision = 0;
    async function refresh() {
      const current = ++revision;
      const lang = select.value;
      const t = strings[lang];
      heading.textContent = t.view;
      close.textContent = t.close;
      label.textContent = t.download;
      select.setAttribute('aria-label', t.language);
      pdfButton.textContent = 'PDF';
      pngButton.textContent = 'PNG';
      verificationLink.textContent = t.verify;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', t.title + ' · ' + certificate.recipient + ' · ' + certificate.contest);
      if (certificate.design !== 17) {
        draw(canvas, certificate, qr, lang);
        return;
      }
      pdfButton.disabled = pngButton.disabled = true;
      const result = await fetch(documentUrl + '?format=svg&lang=' + lang, options);
      if (!result.ok) throw Error(t.unavailable);
      const url = URL.createObjectURL(await result.blob());
      try {
        const artwork = new Image();
        artwork.src = url;
        await artwork.decode();
        if (current !== revision) return;
        canvas.width = 3508;
        canvas.height = 2480;
        canvas.getContext('2d').drawImage(artwork, 0, 0, canvas.width, canvas.height);
        pdfButton.disabled = pngButton.disabled = false;
      } finally { URL.revokeObjectURL(url); }
    }
    select.onchange = () => refresh().catch(() => { heading.textContent = strings[select.value].unavailable; });
    await refresh();
    dialog.append(header, canvas, footer);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  async function view(id, key, status) {
    if (status) status.textContent = '';
    try { await renderDialog(id, key); }
    catch (error) { if (status) status.textContent = error.message || strings[language].unavailable; }
  }

  async function cabinet(section, lang, organized = false) {
    setLanguage(lang);
    const t = strings[language];
    section.hidden = false;
    section.querySelector('h3').textContent = organized ? t.organized : t.cabinet;
    const list = section.querySelector('ul');
    const status = section.querySelector('[role=status]');
    const next = section.querySelector('[data-more]');
    let page = 0;
    list.replaceChildren();
    async function load() {
      next.disabled = true;
      try {
        const response = await fetch('/api/account/certificates' + (organized ? '/organized' : '') + '?page=' + page, { cache: 'no-store' });
        if (!response.ok) throw Error(t.unavailable);
        const { certificates, more, count } = await response.json();
        const metric = !organized && document.getElementById('profileCertificates17');
        if (metric && Number.isSafeInteger(count)) metric.textContent = count;
        for (const certificate of certificates) {
          const item = element('li');
          item.append(element('strong', organized ? certificate.contest + ' · ' + certificate.recipient : certificate.contest),
            element('span', date(certificate.awardedAt) + ' · ' + certificate.place + ' / ' + t.place));
          const button = element('button', t.view);
          button.type = 'button';
          button.onclick = () => view(certificate.id, null, status);
          item.append(button);
          list.append(item);
        }
        status.textContent = list.children.length ? '' : t.empty;
        next.hidden = !more;
        page++;
      } catch { status.textContent = t.unavailable; next.hidden = false; }
      finally { next.disabled = false; }
    }
    next.textContent = t.next;
    next.onclick = load;
    await load();
  }

  window.AGARTUU_CERTIFICATES = { cabinet, date, setLanguage, strings, view };
})();
