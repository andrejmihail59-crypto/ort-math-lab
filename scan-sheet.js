(function (root, create) {
  if (typeof module === 'object' && module.exports) module.exports = create();
  else root.AGARTUU_SCAN_SHEET = create();
})(globalThis, () => {
  'use strict';

  const width = 760;
  const height = 1000;
  const corners = [[48, 48], [712, 48], [712, 952], [48, 952]];
  const markerSize = 32;
  const radius = 12;
  const magic = '101001101001';
  const alphabet = '0123456789ABCDEF';
  const labels = 'АБВГ';
  const xml = value => String(value ?? '').replace(/[<>&"']/g, c =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

  function crc(bytes) {
    let result = 0;
    for (const byte of bytes) {
      result ^= byte;
      for (let bit = 0; bit < 8; bit++) result = ((result << 1) ^ (result & 128 ? 7 : 0)) & 255;
    }
    return result;
  }

  const cell = index => [180 + index % 17 * 25, 179 + Math.floor(index / 17) * 25];
  function codeBits(code) {
    if (typeof code !== 'string' || !/^[0-9A-F]{12}$/.test(code)) throw Error('Жооп барагынын коду жараксыз.');
    const bytes = code.match(/../g).map(value => parseInt(value, 16));
    const checksum = crc(bytes);
    return [...magic + [...bytes, checksum].map(byte => byte.toString(2).padStart(8, '0')).join('')].map(Number);
  }
  function codeFromBits(bits) {
    if (bits.join('').slice(0, 12) !== magic) return null;
    const bytes = bits.join('').slice(12).match(/.{8}/g)?.map(value => parseInt(value, 2));
    if (!bytes || bytes.length !== 7 || crc(bytes.slice(0, 6)) !== bytes[6]) return null;
    return bytes.slice(0, 6).map(byte => alphabet[byte >> 4] + alphabet[byte & 15]).join('');
  }
  function bubbles(index) {
    const left = index < 15 ? 125 : 485;
    return Array.from({ length: 4 }, (_, option) => [left + 45 * option, 360 + index % 15 * 36]);
  }

  function sheet(code, count, { title = '', number = '', answers = [] } = {}) {
    if (!Number.isInteger(count) || count < 1 || count > 30) throw Error('Жооп барагы 1–30 суроого эсептелген.');
    const markers = corners.map(([x, y]) => `<rect x="${x - markerSize / 2}" y="${y - markerSize / 2}" width="${markerSize}" height="${markerSize}"/>`).join('');
    const encoded = codeBits(code).map((bit, index) => {
      const [x, y] = cell(index);
      return bit ? `<rect x="${x - 7}" y="${y - 7}" width="14" height="14"/>` : '';
    }).join('');
    const rows = Array.from({ length: count }, (_, i) => {
      const positions = bubbles(i), [x, y] = positions[0];
      return `<text x="${x - 24}" y="${y + 6}" text-anchor="end" font-size="17">${i + 1}</text>` + positions.map(([cx, cy], j) => {
        const marked = Array.isArray(answers[i]) ? answers[i].includes(j) : answers[i] === j;
        return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${marked ? '#111' : 'white'}" stroke="#111" stroke-width="2"/>`;
      }).join('');
    }).join('');
    const headings = [125, 485].map(x => [...labels].map((label, i) =>
      `<text x="${x + i * 45}" y="327" text-anchor="middle" font-size="18">${label}</text>`).join('')).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="AGARTUU Scan жооп барагы" class="ag16-omr-sheet" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/>
<g fill="#111" font-family="system-ui, sans-serif">${markers}${encoded}
<text x="380" y="62" text-anchor="middle" font-weight="700" font-size="25">AGARTUU Scan</text>
<text x="380" y="103" text-anchor="middle" font-size="16">${xml(String(title).slice(0, 58))}</text>
<text x="380" y="135" text-anchor="middle" font-size="16">Вариант ${xml(number)} · ${code}</text>
<text x="95" y="285" font-size="16">Аты-жөнү __________________________________________</text>
${headings}${rows}
<text x="380" y="916" text-anchor="middle" font-size="14">Ар бир суроодо бир тегеректи толук боё. Төрт кара белгини жаппа.</text></g></svg>`;
  }

  return { width, height, corners, markerSize, radius, bubbles, cell, codeBits, codeFromBits, sheet };
});
