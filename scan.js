(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('scanCanvas'), context = canvas.getContext('2d', { willReadFrequently: true });
  const status = $('scanStatus'), rows = $('scanRows'), save = $('scanSaveButton');
  let photo, corners, manual = false, points = [], version = 0, variant, choices = [], groups = [];

  async function api(path, body) {
    const response = await fetch('/api/account/' + path, {
      cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const value = await response.json();
    if (!response.ok) throw Error(value.error || 'Сервер жеткиликсиз.');
    return value;
  }

  function summary() {
    const pending = choices.filter(answer => answer === undefined).length;
    const correct = choices.filter((answer, i) => answer === variant.key[i]).length;
    const blank = choices.filter(answer => answer === null).length;
    $('scanSummary').textContent = pending
      ? `${pending} белгини кол менен такта.`
      : `Туура ${correct}/${variant.count} · Ката ${variant.count - correct - blank} · Бош ${blank} · ${Math.round(correct * 100 / variant.count)}%`;
    save.disabled = pending > 0 || !$('scanMember').value;
    $('scanSaveStatus').textContent = '';
  }

  function show(result) {
    choices = result.rows.slice(0, variant.count).map(row => row.status === 'review' ? undefined : row.answer);
    $('scanTitle').textContent = `${variant.title} · Вариант ${variant.number}`;
    rows.replaceChildren(...choices.map((answer, index) => {
      const label = document.createElement('label');
      label.textContent = 'Суроо ' + (index + 1);
      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Суроо ' + (index + 1) + ' жообу');
      select.append(new Option('Тактоо керек', '?'), new Option('Бош', ''), ...[...'АБВГ'].map((letter, i) => new Option(letter, i)));
      select.value = answer === undefined ? '?' : answer === null ? '' : String(answer);
      label.classList.toggle('ag16-scan-review', answer === undefined);
      select.onchange = () => {
        choices[index] = select.value === '?' ? undefined : select.value === '' ? null : Number(select.value);
        label.classList.toggle('ag16-scan-review', choices[index] === undefined);
        summary();
      };
      label.append(select);
      return label;
    }));
    $('scanResult').hidden = false;
    summary();
  }

  function annotate(points) {
    context.putImageData(photo, 0, 0);
    context.strokeStyle = '#2563eb';
    context.fillStyle = '#2563eb';
    context.lineWidth = Math.max(2, canvas.width / 320);
    if (points.length > 1) {
      context.beginPath();
      context.moveTo(...points[0]);
      for (const point of points.slice(1)) context.lineTo(...point);
      if (points.length === 4) context.closePath();
      context.stroke();
    }
    for (const [x, y] of points) {
      context.beginPath();
      context.arc(x, y, Math.max(5, canvas.width / 100), 0, 2 * Math.PI);
      context.fill();
    }
  }

  async function analyze(manualCorners) {
    const revision = ++version;
    status.textContent = 'Белгилер окулууда…';
    $('scanResult').hidden = true;
    variant = null;
    await new Promise(resolve => setTimeout(resolve, 0));
    if (revision !== version) return;
    const result = window.AGARTUU_SCAN_READER.read(photo, manualCorners);
    if (!result) {
      status.textContent = 'Барак таанылган жок. Төрт кара бурчту белгиле же жарык жерде кайра тарт.';
      return;
    }
    corners = result.corners;
    annotate(corners);
    try {
      const data = await api('paper-variants/' + encodeURIComponent(result.code));
      if (revision !== version) return;
      variant = data.variant;
      status.textContent = 'Барактын коду окулду · ' + result.code;
      show(result);
    } catch (error) { if (revision === version) status.textContent = error.message; }
  }

  async function decodePhoto(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file); } catch {}
    }
    const source = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      return image;
    } finally { URL.revokeObjectURL(source); }
  }

  async function load(input) {
    const file = input.files[0];
    if (!file) return;
    const revision = ++version;
    manual = false;
    points = [];
    corners = null;
    variant = null;
    $('scanResult').hidden = true;
    $('scanManual').hidden = canvas.hidden = true;
    status.textContent = 'Сүрөт жүктөлүүдө…';
    try {
      if (file.size > 20 * 1024 * 1024) throw Error('20 МБдан кичирээк сүрөт танда.');
      const image = await decodePhoto(file);
      if (revision !== version) { image.close?.(); return; }
      const scale = Math.min(1, 1650 / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      if (Math.min(canvas.width, canvas.height) < 300) { image.close?.(); throw Error('Сүрөт өтө кичине. Жооп барагын жакыныраак тарт.'); }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close?.();
      photo = context.getImageData(0, 0, canvas.width, canvas.height);
      canvas.hidden = false;
      $('scanManual').hidden = false;
      await analyze();
    } catch (error) {
      if (revision === version) status.textContent = error.message || 'Сүрөт окулган жок. JPEG же PNG файлын сына.';
    } finally { input.value = ''; }
  }

  $('scanCamera').onchange = event => load(event.currentTarget);
  $('scanFile').onchange = event => load(event.currentTarget);
  $('scanManual').onclick = () => {
    if (!photo) return;
    ++version;
    manual = true;
    points = [];
    annotate(points);
    $('scanResult').hidden = true;
    status.textContent = 'Кара төрт бурчтуктардын ортосун саат жебеси боюнча ирети менен бас.';
  };
  canvas.onclick = event => {
    if (!manual) return;
    const rectangle = canvas.getBoundingClientRect();
    points.push([(event.clientX - rectangle.left) * canvas.width / rectangle.width,
      (event.clientY - rectangle.top) * canvas.height / rectangle.height]);
    annotate(points);
    if (points.length === 4) { manual = false; analyze(points); }
    else status.textContent = `${points.length}/4 бурч тандалды.`;
  };
  $('scanGroup').onchange = () => {
    const group = groups.find(row => row.id === $('scanGroup').value);
    $('scanMember').replaceChildren(new Option('Окуучуну танда', ''), ...(group?.members || []).map(member => new Option(member.alias, member.id)));
    if (variant) summary();
  };
  $('scanMember').onchange = () => { if (variant) summary(); };
  $('scanSave').onsubmit = async event => {
    event.preventDefault();
    if (save.disabled || !variant) return;
    const revision = version;
    save.disabled = true;
    try {
      const { grade } = await api('paper-grades', { code: variant.code, groupId: $('scanGroup').value, memberId: $('scanMember').value, answers: choices });
      if (revision === version) $('scanSaveStatus').textContent = `Журналга сакталды · ${grade.correct}/${grade.total} · ${grade.percent}%`;
    } catch (error) {
      if (revision === version) $('scanSaveStatus').textContent = error.message;
    } finally {
      if (revision === version) save.disabled = false;
    }
  };

  window.AGARTUU16.account.then(async account => {
    if (!['teacher', 'admin'].includes(account.viewMode||account.role)) {
      status.textContent = 'Scan үчүн мугалим аккаунту керек.';
      if (!account.email) {
        const link = document.createElement('a');
        link.href = 'login14.html?next=%2Fscan.html';
        link.textContent = ' Кирүү';
        status.append(link);
      }
      return;
    }
    $('scanWorkspace').hidden = false;
    try {
      const data = await api('classroom');
      groups = data.groups.filter(group => group.owned);
      $('scanGroup').replaceChildren(new Option('Группаны танда', ''), ...groups.map(group => new Option(group.name, group.id)));
      $('scanGroup').onchange();
      status.textContent = groups.length ? '' : 'Журналга сактоо үчүн Classroom’да окуучусу бар группа керек.';
    } catch (error) { status.textContent = error.message; }
  }).catch(error => { status.textContent = error.message; });
})();
