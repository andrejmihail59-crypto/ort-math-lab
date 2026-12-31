'use strict';

const path = require('node:path');
const fontkit = require('fontkit');
const QRCode = require('qrcode');
const { signaturePath } = require('./signature17-server');

const openTypeface = filename => fontkit.openSync(path.join(__dirname, 'fonts/certificate', filename + '.ttf'));
const sans = ['latin', 'cyrillic', 'cyrillic-ext'].map(range => openTypeface('montserrat-' + range + '-wght-normal'));
const script = ['certificate-script-cyrillic', 'great-vibes-latin-400-normal'].map(openTypeface);
const variations = new Map();
function typefaces(weight, cursive) {
  if (cursive) return [...script, ...sans];
  if (!variations.has(weight)) variations.set(weight, sans.map(font => font.getVariation({ wght: weight })));
  return variations.get(weight);
}

// Use glyph outlines so SVG images and canvas exports render on the first frame, including in offline previews.
function lettering(runs, options) {
  const { x, y, size, weight = 540, width, maxWidth, anchor = 'middle', fill, spacing = 0, cursive = false } = options;
  if (typeof runs === 'string') runs = [{ text: runs }];
  const parts = [];
  let offset = 0;
  for (const { text, weight: runWeight = weight } of runs) {
    const faces = typefaces(runWeight, cursive);
    const segments = [];
    for (const char of text) {
      const face = faces.find(font => font.hasGlyphForCodePoint(char.codePointAt(0))) || faces[0];
      if (segments.at(-1)?.face === face) segments.at(-1).text += char;
      else segments.push({ face, text: char });
    }
    for (const segment of segments) {
      const { glyphs, positions } = segment.face.layout(segment.text);
      const scale = size / segment.face.unitsPerEm;
      glyphs.forEach((glyph, index) => {
        const position = positions[index];
        const outline = glyph.path.toSVG();
        if (outline) parts.push(`<path d="${outline}" transform="translate(${decimal(offset + position.xOffset * scale)} ${decimal(-position.yOffset * scale)}) scale(${scale} ${-scale})"/>`);
        offset += position.xAdvance * scale + spacing;
      });
    }
  }
  const actual = width || Math.min(offset, maxWidth || offset);
  const scale = offset ? actual / offset : 1;
  return `<g aria-label="${esc(runs.map(run => run.text).join(''))}" transform="translate(${decimal(x - (anchor === 'middle' ? actual / 2 : 0))} ${y}) scale(${decimal(scale * 100) / 100} 1)"${fill ? ` fill="${fill}"` : ''}>${parts.join('')}</g>`;
}

function qrCode(url) {
  const modules = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
  const border = 4;
  const marks = [];
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) marks.push(`M${x + border} ${y + border}h1v1h-1z`);
    }
  }
  return { path: marks.join(''), size: modules.size + 2 * border };
}


const width = 1491;
const height = 1055;
const medalX = 746;
const medalY = 765;
const romans = ['I', 'II', 'III'];
const palettes = [
  { edge: '#ed9c03', top: '#fff0ad', white: '#fff5c8', middle: '#ffd54d', dark: '#f0b318', text: '#654004', olive: '#684304' },
  { edge: '#8291a3', top: '#f3f6f9', white: '#f9fcff', middle: '#d7e0ea', dark: '#a9b6c7', text: '#34445a', olive: '#48586d' },
  { edge: '#a86433', top: '#ffdec2', white: '#ffe9d6', middle: '#e6ab7c', dark: '#bc784d', text: '#69371d', olive: '#72401f' }
];
const copies = {
  ky: {
    tagline: 'БИЛИМ ПЛАТФОРМАСЫ', rank: 'ОРУН', intro: 'Бул сертификат төмөндөгү окуучуга',
    context: 'АГАРТУУ билим платформасында өткөрүлгөн', event: 'QR таймашында', place: 'орунду',
    reason: 'ээлегендиги үчүн ыйгарылат.', director: 'ПЛАТФОРМА ДИРЕКТОРУ', organizer: 'ТАЙМАШТЫН УЮШТУРУУЧУСУ',
    months: ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь']
  },
  ru: {
    tagline: 'ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА', rank: 'МЕСТО', intro: 'Настоящий сертификат вручается',
    context: 'за участие в соревновании образовательной платформы АГАРТУУ', event: 'в QR-соревновании', place: 'место',
    reason: '', director: 'ДИРЕКТОР ПЛАТФОРМЫ', organizer: 'ОРГАНИЗАТОР СОРЕВНОВАНИЯ',
    months: ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря']
  }
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' })[char]);
const decimal = number => Math.round(number * 100) / 100;

function createWave(top, bottom, gradient, count, opacity) {
  let strokes = '';
  for (let index = 0; index < count; index++) {
    const ratio = index / (count - 1);
    const span = top.map((value, i) => typeof value === 'number' ? decimal(value + (bottom[i] - value) * ratio) : value).join(' ');
    strokes += `<path d="${span}" opacity="${decimal(opacity * (1 - .24 * ratio))}"/>`;
  }
  return `<g fill="none" stroke="url(#${gradient})" stroke-width="1.05">${strokes}</g>`;
}

const fineBlueWaves = createWave(
  ['M',-15,278,'C',78,247,110,225,166,242,'C',254,260,326,319,386,326,'C',498,300,541,293,628,280,'C',721,267,793,206,889,151,'C',999,88,1050,169,1155,130,'C',1225,106,1264,49,1321,-14],
  ['M',-15,330,'C',32,268,57,258,83,276,'C',196,324,226,453,346,376,'C',468,308,527,304,636,284,'C',736,266,796,280,921,247,'C',998,232,1060,135,1157,171,'C',1305,186,1395,62,1475,-16],
  'fineBlue', 38, .9
);
const fineLightWaves = createWave(
  ['M',-9,288,'C',53,252,105,234,167,243,'C',253,257,300,305,386,326,'C',466,247,470,201,571,209,'C',688,212,737,311,849,256,'C',971,203,938,99,1034,122,'C',1192,162,1253,25,1356,-46],
  ['M',-9,307,'C',58,253,103,261,149,275,'C',235,326,271,420,371,367,'C',476,306,531,292,624,286,'C',740,257,796,245,897,240,'C',994,213,1061,110,1150,145,'C',1297,211,1403,38,1490,-34],
  'fineLight', 33, .55
);

function outline(seals = 27) {
  const point = (angle, radius) => [decimal(medalX + Math.cos(angle) * radius), decimal(medalY + Math.sin(angle) * radius)].join(',');
  let path = 'M' + point(-Math.PI / 2, 75);
  for (let i = 0; i < seals; i++) {
    const arc = Math.PI * 2 / seals;
    const angle = i * arc - Math.PI / 2;
    path += ' Q' + point(angle + arc / 2, 81) + ' ' + point(angle + arc, 75);
  }
  return path + 'Z';
}

function laurel() {
  const points = [];
  for (let i = 0; i < 12; i++) {
    const angle = (218 - i * 9.2) * Math.PI / 180;
    const x = decimal(medalX + Math.cos(angle) * 54);
    const y = decimal(medalY + Math.sin(angle) * 54);
    points.push([x,y,decimal(angle * 180 / Math.PI - 90)]);
  }
  let cells = points.map(([x,y,rotation]) =>
    `<g transform="translate(${x} ${y}) rotate(${rotation})"><path d="M0 1 Q-7-1-10-8 Q-3-8 0 1 M2 0 Q4-7 10-10 Q10-3 2 0"/></g>`).join('');
  return `<path d="M708 727 C672 757 690 805 737 817 Q741 816 744 813" fill="none" stroke="currentColor" stroke-width="2.05"/>${cells}`;
}

function footerDate(date, lang) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
  if (!match) return '';
  const [, year, month, day] = match;
  const name = copies[lang].months[Number(month) - 1];
  if (!name) return '';
  return lang === 'ru' ? `${Number(day)} ${name} ${year} г.` : `${Number(day)}-${name}, ${year}-жыл`;
}

function signer({ x, title, sender, role }) {
  const signature = sender?.authorized ? signaturePath(sender.strokes, x - 115, 706, 230, 92) : '';
  return `<g text-anchor="middle" fill="#080d20">
    ${signature}
    <path d="M${x - 160} 806 H${x + 160}" stroke="#1e253b" stroke-width="2.1"/>
    ${lettering(sender?.title || title, { x, y: 839, size: 20, weight: 800, width: role === 'director' ? 280 : 315 })}
    ${lettering(sender?.name || (role === 'director' ? 'АГАРТУУ' : 'АГАРТУУ QR LIVE'), { x, y: 870, size: 19, weight: 550, maxWidth: 300 })}
  </g>`;
}

function certificate(data) {
  const place = [1,2,3].includes(data.place) ? data.place : 1;
  const rank = romans[place - 1];
  const color = palettes[place - 1];
  const lang = data.lang === 'ru' ? 'ru' : 'ky';
  const t = copies[lang];
  const fontSize = Math.min(116, 2180 / Math.max(17, [...data.name || ''].length));
  const contest = data.contest || t.event;
  const lines = lang === 'ky'
    ? lettering(t.context, { x: 746, y: 619, size: 31 }) +
      lettering([{ text: `${contest} ${rank} ${t.place}`, weight: 770 }, { text: ' ' + t.reason }], { x: 746, y: 656, size: 30, maxWidth: 1090 })
    : lettering(`за ${rank} место ${contest}`, { x: 746, y: 619, size: 30, maxWidth: 1090 }) +
      lettering('образовательной платформы АГАРТУУ.', { x: 746, y: 656, size: 30 });
  const qr = data.qr ? `<g transform="translate(1365 727)"><rect width="84" height="84" fill="white"/><svg x="0" y="0" width="84" height="84" viewBox="0 0 ${data.qr.size} ${data.qr.size}" shape-rendering="crispEdges"><path fill="#062957" d="${data.qr.path}"/></svg>
    ${lettering(data.number.slice(0, 16), { x: 42, y: 100, size: 9.5, fill: '#1b3960', weight: 650 })}
    ${lettering(data.number.slice(16), { x: 42, y: 111, size: 9.5, fill: '#1b3960', weight: 650 })}</g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xml:lang="${lang}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc('АГАРТУУ · ' + rank + ' ' + t.rank + ' · ' + (data.name || ''))}">
  <defs>
    <linearGradient id="letterBlue" x1="0" x2="1" y1=".43" y2=".62"><stop stop-color="#022962"/><stop offset=".46" stop-color="#0558a9"/><stop offset="1" stop-color="#002b6b"/></linearGradient>
    <linearGradient id="fineBlue"><stop stop-color="#2585f0"/><stop offset=".22" stop-color="#64bdff"/><stop offset=".48" stop-color="#bcecf9" stop-opacity=".78"/><stop offset=".68" stop-color="#dff4fc" stop-opacity=".68"/><stop offset="1" stop-color="#62b5ff"/></linearGradient>
    <linearGradient id="fineLight"><stop stop-color="#358ffd"/><stop offset=".25" stop-color="#64b5ff"/><stop offset=".44" stop-color="#a4e3f6" stop-opacity=".62"/><stop offset=".72" stop-color="#b1e6ff" stop-opacity=".72"/><stop offset="1" stop-color="#389cff"/></linearGradient>
    <linearGradient id="bottomBlue"><stop stop-color="#0886e2"/><stop offset=".35" stop-color="#4cb7ff"/><stop offset=".73" stop-color="#045dcc"/><stop offset="1" stop-color="#064ba7"/></linearGradient>
    <linearGradient id="bottomNavy" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#062656"/><stop offset=".51" stop-color="#06468f"/><stop offset="1" stop-color="#003472"/></linearGradient>
    <linearGradient id="crossBlue"><stop stop-color="#0660aa"/><stop offset=".46" stop-color="#b2e6fa"/><stop offset="1" stop-color="#1b7bd6"/></linearGradient>
    <linearGradient id="ribbonBlue" x1="0" x2="1" y1=".1" y2=".7"><stop stop-color="#001a4f"/><stop offset=".4" stop-color="#0a4b95"/><stop offset=".73" stop-color="#0588df"/><stop offset="1" stop-color="#002950"/></linearGradient>
    <linearGradient id="orbitGold" x1="0" x2="1" y1="1" y2="0"><stop stop-color="#e79d08"/><stop offset=".48" stop-color="#ffe576"/><stop offset="1" stop-color="#ffc135"/></linearGradient>
    <linearGradient id="medalRim" x1="0" x2=".53" y1="0" y2="1"><stop stop-color="${color.white}"/><stop offset=".43" stop-color="${color.middle}"/><stop offset="1" stop-color="${color.dark}"/></linearGradient>
    <radialGradient id="medalFace" cx=".39" cy=".26" r=".82"><stop stop-color="${color.white}"/><stop offset=".45" stop-color="${color.top}"/><stop offset="1" stop-color="${color.dark}"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#fff"/>
  ${fineBlueWaves}${fineLightWaves}
  <g>
    <g transform="translate(0 0)" aria-label="АГАРТУУ">
      <path d="M507 47 L544 32 L582 47 L545 61Z" fill="url(#letterBlue)"/>
      <path d="M526 52 Q545 46 563 53 V65 Q546 56 526 67Z" fill="#063a77"/>
      <path d="M521 52 V66" fill="none" stroke="#235990" stroke-width="2.2"/>
      <path d="M521 63 L518 70 H523Z" fill="#235990"/>
      <path d="M529 67 Q546 60 560 66 L602 139 H575 L543 80 L512 139 H484Z" fill="url(#letterBlue)"/>
      <path d="M534 78 L512 139 H499 L521 97Z" fill="#0964af" opacity=".42"/>
      <path d="M589 81 C637 78 530 137 484 138 C455 140 472 111 513 93 C494 104 478 118 490 119 C513 120 599 88 587 85 C583 81 571 81 563 81 C575 79 582 79 589 81Z" fill="url(#orbitGold)"/>
      <path d="M634.5 46V124" stroke="#06316f" stroke-width="2.5"/>
      ${lettering('АГАРТУУ', { x: 668, y: 94, fill: 'url(#letterBlue)', size: 65, weight: 820, width: 354, anchor: 'start' })}
      ${lettering(t.tagline, { x: 668, y: 124, fill: '#062f69', size: lang === 'ky' ? 18.5 : 15, weight: 660, width: 355, anchor: 'start', spacing: 5 })}
    </g>
    <g fill="url(#letterBlue)">
      ${lettering('СЕРТИФИКАТ', { x: 750, y: 279, size: 121, weight: 800, width: 863 })}
      <path d="M430 335H571 M922 335H1064" stroke="#06326d" stroke-width="3.8"/>
      ${lettering(rank + ' ' + t.rank, { x: 750, y: 354, size: 54, weight: 780, spacing: 8.1, maxWidth: 323 })}
    </g>
    <g fill="#090e20">
      ${lettering(t.intro, { x: 747, y: 418, size: 34 })}
      <path d="M277 568 H1215" stroke="#1e2539" stroke-width="2"/>
      ${lettering(data.name || '', { x: 748, y: 538, size: fontSize, fill: '#05346f', maxWidth: 980, cursive: true })}
      ${lines}
    </g>
    <g aria-label="${esc(rank + ' ' + t.rank)}">
      <path d="M704 791 L672 881 L699 875 L724 902 L755 821Z" fill="url(#ribbonBlue)"/>
      <path d="M735 816 L713 888 L723 901 L750 834Z" fill="#092c6d" opacity=".54"/>
      <path d="M787 792 L822 882 L795 874 L770 902 L741 821Z" fill="url(#ribbonBlue)"/>
      <path d="M766 823 L780 890 L793 876 L776 814Z" fill="#001e55" opacity=".48"/>
      <path d="${outline()}" fill="url(#medalRim)"/>
      <circle cx="${medalX}" cy="${medalY}" r="64" fill="url(#medalFace)" stroke="${color.edge}" stroke-width="2.35"/>
      <circle cx="${medalX}" cy="${medalY}" r="60" fill="none" stroke="${color.white}" stroke-width="1.5"/>
      <g color="${color.olive}" fill="currentColor">${laurel()}<g transform="translate(${medalX * 2} 0) scale(-1 1)">${laurel()}</g></g>
      <text x="${medalX}" y="786" fill="${color.text}" text-anchor="middle" font-family="Georgia,serif" font-size="71" font-weight="800">${place}</text>
    </g>
    ${signer({ x:414, title:t.director, sender:data.director, role:'director' })}
    ${signer({ x:1085, title:t.organizer, sender:data.organizer, role:'organizer' })}
    ${Number.isInteger(data.score) ? lettering(`${lang === 'ru' ? 'Баллы' : 'Упай'} · ${data.score}`, { x: 746, y: 920, size: 18, fill: '#12335d', weight: 640 }) : ''}
    <g transform="translate(587 937)" fill="none" stroke="#063770" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="0" y="3" width="30" height="27" rx="3"/><path d="M7 0v7m16-7v7M1 11h28M8 17h1m6 0h1m6 0h1M8 23h1m6 0h1"/>
    </g>
    ${lettering(footerDate(data.date, lang), { x: 637, y: 961, size: 22.5, fill: '#0b1124', anchor: 'start' })}
    ${qr}
  </g>
  <path d="M0 833 C207 814 334 951 504 1007 C610 1047 717 1046 812 1018 C943 983 1077 946 1221 980 C1321 1003 1426 989 1491 976 V1055 H0Z" fill="url(#bottomBlue)"/>
  <path d="M0 851 C203 838 345 969 503 1029 C561 1050 607 1055 649 1055 C732 1064 811 1042 908 1011 C1037 971 1153 965 1241 983 L1491 976 V1055 H0Z" fill="url(#bottomNavy)"/>
  <path d="M784 1055 C902 1059 1023 1048 1128 1003 C1272 950 1395 903 1491 902 V1055Z" fill="url(#crossBlue)"/>
  <path d="M986 1055 C1082 1045 1170 1013 1246 987 C1333 959 1424 946 1491 960 V1055Z" fill="url(#bottomNavy)"/>
</svg>`;
}

function renderAward(award, lang, url) {
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bishkek', dateStyle: 'short' }).format(new Date(award.awarded_at));
  return certificate({ lang, place: award.place, name: award.recipient, date: localDate, score: award.score,
    contest: award.contest, director: award.signature_snapshot?.director, organizer: award.signature_snapshot?.organizer || { name: award.organizer },
    number: award.id.toUpperCase(), qr: qrCode(url) });
}

module.exports = { certificate, renderAward, lettering, qrCode };
