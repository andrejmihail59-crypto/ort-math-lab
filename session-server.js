'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

const cookie = 'ort7session';
const hour = 60 * 60 * 1000;
const hash = token => crypto.createHash('sha256').update(token).digest('hex');

function sessionHash(req) {
  const token = (req.headers.cookie || '').match(/(?:^|;\s*)ort7session=([a-f0-9]{64})(?=;|$)/)?.[1];
  return token ? hash(token) : null;
}

function cookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: !!process.env.RENDER || req.secure || process.env.ORT_HTTPS === '1',
    path: '/'
  };
}

function initializeSessions(db) {
  return db.query('CREATE TABLE IF NOT EXISTS ort_sessions_v16 (token_hash text PRIMARY KEY, email text NOT NULL, expires_at bigint NOT NULL)');
}

function createSessionStore(directory, pool) {
  const file = path.join(directory, 'sessions-v16.json');
  let rows = {};
  let queue = Promise.resolve();
  const ready = pool
    ? Promise.resolve()
    : fs.readFile(file, 'utf8').then(data => { rows = JSON.parse(data); }, err => {
      if (err.code !== 'ENOENT') throw err;
    });

  function edit(change) {
    const written = queue.then(async () => {
      const next = Object.fromEntries(Object.entries(rows).filter(([, row]) => row.until > Date.now()));
      change(next);
      const temporary = file + '.tmp';
      await fs.writeFile(temporary, JSON.stringify(next), { mode: 0o600 });
      await fs.rename(temporary, file);
      rows = next;
    });
    queue = written.catch(() => {});
    return written;
  }

  async function get(req) {
    const key = sessionHash(req);
    if (!key) return null;
    if (!pool) return rows[key]?.until > Date.now() ? rows[key].email : null;
    const found = await pool.query('SELECT email FROM ort_sessions_v16 WHERE token_hash = $1 AND expires_at > $2', [key, Date.now()]);
    return found.rows[0]?.email ?? null;
  }

  async function revoke(req) {
    const key = sessionHash(req);
    if (!key) return;
    if (pool) await pool.query('DELETE FROM ort_sessions_v16 WHERE token_hash = $1', [key]);
    else await edit(next => { delete next[key]; });
  }

  async function revokeAccount(email, db = pool) {
    if (db) await db.query('DELETE FROM ort_sessions_v16 WHERE email = $1', [email]);
    else await edit(next => {
      for (const [key, session] of Object.entries(next)) if (session.email === email) delete next[key];
    });
  }

  async function issue(req, res, email, remember, db = pool) {
    const token = crypto.randomBytes(32).toString('hex');
    const key = hash(token);
    const prior = sessionHash(req);
    const ttl = remember ? 7 * 24 * hour : hour;
    const until = Date.now() + ttl;
    if (db) {
      await db.query(`WITH removed AS (
        DELETE FROM ort_sessions_v16 WHERE token_hash = $4 OR expires_at <= $5
      ) INSERT INTO ort_sessions_v16 (token_hash, email, expires_at) VALUES ($1, $2, $3)`,
      [key, email, until, prior, Date.now()]);
    } else {
      await edit(next => {
        if (prior) delete next[prior];
        next[key] = { email, until };
      });
    }
    res.cookie(cookie, token, { ...cookieOptions(req), ...(remember ? { maxAge: ttl } : {}) });
  }

  return { ready, get, issue, revoke, revokeAccount, clear(req, res) { res.clearCookie(cookie, cookieOptions(req)); } };
}

module.exports = { createSessionStore, initializeSessions };
