'use strict';

const { randomUUID } = require('node:crypto');

function cleanText(value, max) {
  return typeof value === 'string' ? value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, max) : '';
}

function validStrokes(strokes) {
  if (!Array.isArray(strokes) || !strokes.length || strokes.length > 40) return false;
  let points = 0;
  let distinct = false;
  for (const stroke of strokes) {
    if (!Array.isArray(stroke) || !stroke.length || (points += stroke.length) > 2500) return false;
    for (const point of stroke) {
      if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isInteger) ||
          point[0] < 0 || point[0] > 1000 || point[1] < 0 || point[1] > 400) return false;
      if (point[0] !== stroke[0]?.[0] || point[1] !== stroke[0]?.[1]) distinct = true;
    }
  }
  return distinct;
}

function signaturePath(strokes, x, y, width, height) {
  if (!validStrokes(strokes)) return '';
  const points = strokes.flat();
  const minX = Math.min(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1]));
  const dx = Math.max(...points.map(point => point[0])) - minX;
  const dy = Math.max(...points.map(point => point[1])) - minY;
  const scale = Math.min((width - 6) / (dx || 1), (height - 6) / (dy || 1));
  const pointAt = ([px, py]) => `${(x + (width - dx * scale) / 2 + (px - minX) * scale).toFixed(2)} ${(y + (height - dy * scale) / 2 + (py - minY) * scale).toFixed(2)}`;
  const paths = strokes.map(stroke => `M${stroke.map(pointAt).join('L')}${stroke.length === 1 ? 'l.01 0' : ''}`);
  return `<path class="certificate-signature" d="${paths.join('')}" fill="none" stroke="#0a101e" stroke-width="2.55" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function activeSignature(user) {
  const signature = user?.certificateSignature17;
  if (signature?.authorized !== true || !validStrokes(signature.strokes)) return null;
  return { name: signature.name, title: signature.title, strokes: signature.strokes, authorized: true };
}

function install(app, { auth, route, write, role, bad, limit, profileId }) {
  const endpoint = '/api/account/certificate-signature';
  const allowed = (email, user) => ['teacher', 'admin'].includes(role(email, user));
  const deny = res => bad(res, 'Кол тамга үчүн мугалимдин же Super Admin укугу керек.', 403);
  const validate = (body, admin) => {
    const name = cleanText(body?.name, 80);
    const title = admin ? cleanText(body?.title, 64) || 'Платформанын директору' : '';
    if (!name || !validStrokes(body?.strokes) || typeof body.authorized !== 'boolean') return null;
    return { name, title, authorized: body.authorized, strokes: body.strokes };
  };
  app.get(endpoint, auth, (req, res) => {
    const { email, user } = req.account;
    if (!allowed(email, user)) return deny(res);
    res.json({ signature: user.certificateSignature17 || null });
  });
  app.post(endpoint + '/preview', auth, limit, route(async (req, res) => {
    const { email, user } = req.account;
    if (!allowed(email, user)) return deny(res);
    const admin = role(email, user) === 'admin';
    const input = validate(req.body, admin);
    if (!input) return bad(res, 'Аты-жөнүңдү жазып, кол кой.');
    const signature = { ...input, authorized: true };
    const { certificate } = require('./certificate17-template-server');
    res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox");
    res.type('image/svg+xml').send(certificate({
      place: 1, lang: req.body.lang, name: 'Айжан Өмүрбек кызы', date: '2026-12-10',
      director: admin ? signature : null, organizer: admin ? null : signature
    }));
  }));
  app.post(endpoint, auth, limit, route(async (req, res) => {
    const { email } = req.account;
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      if (!allowed(email, user)) return deny(response);
      const previous = user.certificateSignature17;
      if ((previous?.revision || null) !== (req.body?.revision || null)) return bad(response, 'Кол тамга өзгөрүптүр. Баракты жаңырт.', 409);
      const revision = randomUUID();
      const action = req.body?.action;
      let signature;
      if (action === 'save') {
        const input = validate(req.body, role(email, user) === 'admin');
        if (!input) return bad(response, 'Аты-жөнүңдү жазып, кол кой.');
        signature = { ...input, revision };
      } else if (action === 'revoke' && previous?.strokes) {
        signature = { ...previous, authorized: false, revision };
      } else if (action === 'remove' && previous?.strokes) {
        signature = { revision };
      } else return bad(response, 'Аракет жараксыз.');
      const actor = profileId(email);
      const event = { id: randomUUID(), date: new Date().toISOString(), actor, target: actor,
        action: 'certificate.signature.' + action, authorized: signature.authorized === true };
      await put(email, { ...user, certificateSignature17: signature, certificateAudit17: [...(user.certificateAudit17 || []).slice(-99), event] });
      response.json({ signature });
    });
  }));
}

module.exports = { install, activeSignature, signaturePath, validStrokes };
