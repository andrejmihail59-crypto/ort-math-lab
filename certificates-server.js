'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');

const table = 'public.ort_live_certificates_v16';
const verificationId = /^[0-9a-f]{32}$/;
const roomKey = /^[0-9a-f]{48}$/;
const fields = 'id, game_id, place, recipient, contest, score, awarded_at, organizer, winner_email, owner_email, winner_key, owner_key';
const documentFields = fields + ', signature_snapshot';

function cleanLabel(value, max = 80) {
  return typeof value === 'string'
    ? value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/gu, ' ').trim().slice(0, max)
    : '';
}

function digest(key) {
  return typeof key === 'string' && roomKey.test(key) ? createHash('sha256').update(key).digest('hex') : null;
}

function matchesKey(input, hash) {
  const candidate = digest(input);
  return !!(candidate && hash && timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(hash, 'hex')));
}

async function initializeCertificates(client) {
  await client.query(`CREATE TABLE IF NOT EXISTS ${table} (
    id text PRIMARY KEY CHECK (length(id) = 32),
    game_id uuid NOT NULL,
    place smallint NOT NULL CHECK (place BETWEEN 1 AND 3),
    recipient text NOT NULL,
    contest text NOT NULL,
    score integer NOT NULL CHECK (score >= 0),
    awarded_at timestamptz NOT NULL,
    organizer text NOT NULL,
    winner_email text,
    owner_email text,
    winner_key text,
    owner_key text,
    UNIQUE (game_id, place)
  )`);
  await client.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS signature_snapshot jsonb`);
  await client.query(`CREATE INDEX IF NOT EXISTS ort_live_certificates_winner_v16
    ON ${table}(winner_email, awarded_at DESC, id) WHERE winner_email IS NOT NULL`);
  await client.query(`CREATE INDEX IF NOT EXISTS ort_live_certificates_owner_v16
    ON ${table}(owner_email, awarded_at DESC, game_id, place) WHERE owner_email IS NOT NULL`);
}

function publicCertificate(row) {
  const { id, place, contest, score, awarded_at } = row;
  return { id, place, contest, score, awardedAt: new Date(awarded_at).toISOString() };
}

function privateCertificate(row) {
  return { ...publicCertificate(row), recipient: row.recipient, organizer: row.organizer };
}

function awardsFor(room, board, signatures = null) {
  if (room.current < 0 || !room.finishedAt || !room.gameId) return [];
  return board.slice(0, 3).map(player => {
    const seat = room.players.get(player.id);
    return {
      id: randomBytes(16).toString('hex'),
      game_id: room.gameId,
      place: player.rank,
      recipient: cleanLabel(seat?.certificateName) || cleanLabel(player.name) || 'AGARTUU',
      contest: cleanLabel(room.meta?.contest, 100) || 'AGARTUU NEXUS',
      score: player.score,
      awarded_at: new Date(room.finishedAt).toISOString(),
      organizer: cleanLabel(room.meta?.organizer) || 'AGARTUU',
      winner_email: seat?.email || null,
      owner_email: room.owner || null,
      winner_key: seat?.email ? null : digest(player.id),
      owner_key: room.owner ? null : digest(room.hostKey),
      signature_snapshot: signatures
    };
  });
}

async function openCertificates(directory, pool) {
  if (pool) {
    return {
      async issue(rows) {
        if (!rows.length) return [];
        await pool.query(`INSERT INTO ${table} (${documentFields})
          SELECT ${documentFields} FROM jsonb_to_recordset($1::jsonb) AS awards(
            id text, game_id uuid, place smallint, recipient text, contest text,
            score integer, awarded_at timestamptz, organizer text, winner_email text,
            owner_email text, winner_key text, owner_key text, signature_snapshot jsonb)
          ON CONFLICT (game_id, place) DO NOTHING`, [JSON.stringify(rows)]);
        const result = await pool.query(`SELECT ${fields} FROM ${table} WHERE game_id=$1 ORDER BY place`, [rows[0].game_id]);
        return result.rows;
      },
      async find(id) {
        return (await pool.query(`SELECT ${documentFields} FROM ${table} WHERE id=$1`, [id])).rows[0];
      },
      async winnerCount(email) {
        const result = await pool.query(`SELECT count(*)::int AS count FROM ${table} WHERE winner_email=$1`, [email]);
        return result.rows[0].count;
      },
      async forWinner(email, offset, size) {
        return (await pool.query(`SELECT ${fields} FROM ${table} WHERE winner_email=$1
          ORDER BY awarded_at DESC, id LIMIT $2 OFFSET $3`, [email, size, offset])).rows;
      },
      async forOrganizer(email, offset, size) {
        return (await pool.query(`SELECT ${fields} FROM ${table} WHERE owner_email=$1
          ORDER BY awarded_at DESC, game_id, place LIMIT $2 OFFSET $3`, [email, size, offset])).rows;
      }
    };
  }

  const root = path.join(directory, 'live-certificates-v16');
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  const gameFiles = new Map();
  const byId = new Map();
  const cache = rows => {
    if (rows.length) gameFiles.set(rows[0].game_id, rows);
    for (const row of rows) byId.set(row.id, row);
    return rows;
  };
  for (const name of await fs.readdir(root)) {
    if (!/^[0-9a-f-]{36}\.json$/.test(name)) continue;
    cache(JSON.parse(await fs.readFile(path.join(root, name), 'utf8')));
  }
  const pending = new Map();
  async function save(rows) {
    const game = rows[0].game_id;
    const target = path.join(root, game + '.json');
    const temp = target + '.' + randomBytes(6).toString('hex') + '.tmp';
    try {
      await fs.writeFile(temp, JSON.stringify(rows), { mode: 0o600, flag: 'wx' });
      try { await fs.link(temp, target); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
      return cache(JSON.parse(await fs.readFile(target, 'utf8')));
    } finally {
      await fs.rm(temp, { force: true });
    }
  }
  return {
    async issue(rows) {
      if (!rows.length) return [];
      const game = rows[0].game_id;
      if (gameFiles.has(game)) return gameFiles.get(game);
      if (!pending.has(game)) pending.set(game, save(rows).finally(() => pending.delete(game)));
      return pending.get(game);
    },
    async find(id) { return byId.get(id); },
    async winnerCount(email) { return [...byId.values()].filter(row => row.winner_email === email).length; },
    async forWinner(email, offset, size) {
      return [...byId.values()].filter(row => row.winner_email === email)
        .sort((a, b) => b.awarded_at.localeCompare(a.awarded_at) || a.id.localeCompare(b.id))
        .slice(offset, offset + size);
    },
    async forOrganizer(email, offset, size) {
      return [...byId.values()].filter(row => row.owner_email === email)
        .sort((a, b) => b.awarded_at.localeCompare(a.awarded_at) || a.game_id.localeCompare(b.game_id) || a.place - b.place)
        .slice(offset, offset + size);
    }
  };
}

function restoreCertificateRoutes(app, express, getStore) {
  const safe = callback => async (req, res) => {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    try { await callback(req, res, await getStore()); }
    catch (error) {
      console.error('Certificate storage:', error.code || error.name);
      res.status(503).json({ error: 'Сертификат сактагычы жеткиликсиз.' });
    }
  };
  const missing = res => res.status(404).json({ error: 'Сертификат табылган жок.' });
  const getRow = (req, store) => verificationId.test(req.params.id) ? store.find(req.params.id) : null;
  app.get('/api/certificates/verify/:id', safe(async (req, res, store) => {
    const row = await getRow(req, store);
    return row ? res.json({ certificate: publicCertificate(row) }) : missing(res);
  }));
  app.post('/api/certificates/verify/:id', express.json({ limit: '1kb' }), safe(async (req, res, store) => {
    if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site') return res.sendStatus(403);
    const row = await getRow(req, store);
    if (!row) return missing(res);
    const value = cleanLabel(req.body?.recipient).toLocaleLowerCase('ky');
    const hash = input => createHash('sha256').update(input).digest();
    res.json({ matches: !!value && timingSafeEqual(hash(value), hash(row.recipient.toLocaleLowerCase('ky'))) });
  }));
  function list(organized) {
    return safe(async (req, res, store) => {
      const account = await app.locals.ortGetAccount(req);
      if (!account) return res.status(401).json({ error: 'Аккаунтка кайра кир.' });
      if (organized && !['teacher', 'admin'].includes(await app.locals.ortAccountRole(req)))
        return res.status(403).json({ error: 'Мугалим укугу керек.' });
      const page = Math.max(0, Math.min(100000, parseInt(req.query.page, 10) || 0));
      const items = await (organized ? store.forOrganizer : store.forWinner)(account.email, page * 20, 21);
      const count = !organized && page === 0 ? await store.winnerCount(account.email) : undefined;
      res.json({ certificates: items.slice(0, 20).map(privateCertificate), more: items.length > 20, count });
    });
  }
  app.get('/api/account/certificates', list(false));
  app.get('/api/account/certificates/organized', list(true));
  app.get('/api/certificates/document/:id', safe(async (req, res, store) => {
    const row = await getRow(req, store);
    if (!row) return missing(res);
    const key = /^Bearer ([0-9a-f]{48})$/.exec(req.get('Authorization') || '')?.[1];
    const account = await app.locals.ortGetAccount(req);
    const isWinner = account && row.winner_email === account.email;
    const isOrganizer = account && row.owner_email === account.email &&
      ['teacher', 'admin'].includes(await app.locals.ortAccountRole(req));
    if (!isWinner && !isOrganizer && !matchesKey(key, row.winner_key) && !matchesKey(key, row.owner_key)) return missing(res);
    if (req.query.format === 'svg') {
      if (row.signature_snapshot?.version !== 17) return missing(res);
      const origin = process.env.ORT_CERTIFICATE_ORIGIN || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get('host')}`;
      const verification = new URL('/certificate.html', origin);
      verification.searchParams.set('id', row.id);
      const { renderAward } = require('./certificate17-template-server');
      res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox");
      return res.type('image/svg+xml').send(renderAward(row, req.query.lang, verification.href));
    }
    res.json({ certificate: { ...privateCertificate(row), design: row.signature_snapshot?.version || 16 } });
  }));
}

module.exports = { awardsFor, cleanLabel, digest, initializeCertificates, openCertificates, restoreCertificateRoutes };
