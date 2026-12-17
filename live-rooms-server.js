'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const validCode = /^[A-HJ-NP-Z2-9]{5}$/;
const lifetime = 6 * 60 * 60 * 1000;
const finishedLifetime = 30 * 60 * 1000;

function snapshot(room) {
  const { timer, hostSocketId, hostLeftAt, players, answers, ...state } = room;
  return {
    ...state,
    players: [...players].map(([id, { socketId, connected, ...player }]) => [id, player]),
    answers: [...answers]
  };
}

function restore(stored, now) {
  return {
    ...stored, timer: null, hostSocketId: null, hostLeftAt: now,
    players: new Map(stored.players.map(([id, player]) => [id, { ...player, socketId: null, connected: false }])),
    answers: new Map(stored.answers)
  };
}

function isCurrent(state, now) {
  return validCode.test(state?.code) && Array.isArray(state.players) && Array.isArray(state.answers) &&
    state.createdAt + lifetime > now && (!state.finishedAt || state.finishedAt + finishedLifetime > now);
}

function initializeLiveRooms(db) {
  return db.query(`CREATE TABLE IF NOT EXISTS ort_live_rooms_v16 (
    code text PRIMARY KEY,
    expires_at bigint NOT NULL,
    state jsonb NOT NULL
  )`);
}

async function openLiveRoomStore(dataDirectory, pool) {
  const directory = path.join(dataDirectory, 'live-rooms-v16');
  if (!pool) await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const pending = new Map();
  const writers = new Map();

  async function update(code, value) {
    if (!validCode.test(code)) throw Error('Invalid room code');
    if (pool) {
      if (!value) await pool.query('DELETE FROM ort_live_rooms_v16 WHERE code=$1', [code]);
      else await pool.query(`INSERT INTO ort_live_rooms_v16 (code,expires_at,state) VALUES ($1,$2,$3)
        ON CONFLICT (code) DO UPDATE SET expires_at=excluded.expires_at,state=excluded.state`,
      [code, Math.min(value.createdAt + lifetime, value.finishedAt ? value.finishedAt + finishedLifetime : Infinity), JSON.stringify(value)]);
      return;
    }
    const file = path.join(directory, code + '.json');
    if (value) {
      await fs.writeFile(file + '.tmp', JSON.stringify(value), { mode: 0o600 });
      await fs.rename(file + '.tmp', file);
    } else await fs.rm(file, { force: true });
  }

  function queue(code, value) {
    pending.set(code, value);
    if (!writers.has(code)) {
      writers.set(code, Promise.resolve().then(async () => {
        while (pending.has(code)) {
          const state = pending.get(code);
          pending.delete(code);
          try { await update(code, state); }
          catch (error) { console.error('LIVE room storage:', error.code || error.name); }
        }
      }).finally(() => {
        writers.delete(code);
        if (pending.has(code)) return queue(code, pending.get(code));
      }));
    }
    return writers.get(code);
  }

  async function load() {
    const now = Date.now();
    if (pool) {
      await pool.query('DELETE FROM ort_live_rooms_v16 WHERE expires_at <= $1', [now]);
      const { rows } = await pool.query('SELECT state FROM ort_live_rooms_v16 WHERE expires_at > $1', [now]);
      return rows.map(row => row.state).filter(state => isCurrent(state, now));
    }
    const states = [];
    for (const file of await fs.readdir(directory)) {
      const code = file.endsWith('.json') && file.slice(0, -5);
      if (!validCode.test(code)) continue;
      try {
        const state = JSON.parse(await fs.readFile(path.join(directory, file), 'utf8'));
        if (state.code === code && isCurrent(state, now)) states.push(state);
        else await update(code, null);
      } catch (error) { console.error('LIVE room recovery:', error.code || error.name); }
    }
    return states;
  }

  return {
    load,
    async saveNew(room, client) {
      const state = snapshot(room);
      if (!client) return update(room.code,state);
      await client.query('INSERT INTO ort_live_rooms_v16 (code,expires_at,state) VALUES ($1,$2,$3)',
        [room.code,state.createdAt+lifetime,JSON.stringify(state)]);
    },
    save: room => queue(room.code, snapshot(room)),
    remove: code => queue(code, null),
    drain: () => Promise.all(writers.values())
  };
}

module.exports = { initializeLiveRooms, openLiveRoomStore, restore };
