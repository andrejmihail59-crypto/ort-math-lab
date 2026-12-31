'use strict';

const fs = require('node:fs/promises');

// Shared for single-account writes, exclusive for cross-account writes and cutover.
const lockKey = [1869771856, 4];
const guarded = `
  SELECT count(*) = 2 AS enabled
    FROM pg_catalog.pg_trigger
   WHERE tgname = 'ort_account_writer_v4' AND tgenabled = 'O'
     AND tgfoid = to_regprocedure('public.ort_require_account_writer_v4()')
     AND tgrelid IN ('public.ort_accounts_v12'::regclass, 'public.ort_backups_v13'::regclass)
`;
const tables = ['ort_accounts_v12', 'ort_backups_v13'];

async function transaction(pool, work) {
  const client = await pool.connect();
  let broken;
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const value = await work(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    try { await client.query('ROLLBACK'); }
    catch (rollbackError) { broken = rollbackError; }
    throw error;
  } finally {
    client.release(broken);
  }
}

async function initializeAccountTables(pool, initialize) {
  // Serialize initial DDL too: IF NOT EXISTS alone is not safe during concurrent first boot.
  await transaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', lockKey);
    await client.query('CREATE TABLE IF NOT EXISTS public.ort_accounts_v12 (email text PRIMARY KEY, payload jsonb NOT NULL)');
    await client.query('CREATE TABLE IF NOT EXISTS public.ort_backups_v13 (email text NOT NULL, day date NOT NULL, payload jsonb NOT NULL, PRIMARY KEY(email, day))');
    await initialize(client);
  });
}

async function accountWritesEnabled(db) {
  const { rows } = await db.query(guarded);
  return rows[0].enabled;
}

async function setAccountWriteFence(pool, enabled) {
  return transaction(pool, async client => {
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', lockKey);
    // Drain in-flight legacy writes before changing the fence on either table.
    await client.query('LOCK TABLE public.ort_accounts_v12, public.ort_backups_v13 IN SHARE ROW EXCLUSIVE MODE');
    if (enabled) await client.query(`
      CREATE OR REPLACE FUNCTION public.ort_require_account_writer_v4()
      RETURNS trigger LANGUAGE plpgsql AS $guard$
      BEGIN
        IF current_setting('ort.account_writer', true) IS DISTINCT FROM 'beta4' THEN
          RAISE EXCEPTION 'AGARTUU account writes require Beta 4 during cutover'
            USING ERRCODE = '55000';
        END IF;
        RETURN NULL;
      END
      $guard$
    `);
    for (const table of tables) {
      if (enabled) await client.query(`
        CREATE OR REPLACE TRIGGER ort_account_writer_v4
        BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.${table}
        FOR EACH STATEMENT EXECUTE FUNCTION public.ort_require_account_writer_v4()
      `);
      else await client.query(`DROP TRIGGER IF EXISTS ort_account_writer_v4 ON public.${table}`);
    }
    return accountWritesEnabled(client);
  });
}

function createAccountStore({ pool, file, snapshot }) {
  const localUsers = Object.create(null);
  let queue = Promise.resolve();

  async function load(db, email, lock = false) {
    const condition = email === null ? '' : 'WHERE email = $1';
    const { rows } = await db.query(
      `SELECT email, payload FROM public.ort_accounts_v12 ${condition} ORDER BY email ${lock ? 'FOR UPDATE' : ''}`,
      email === null ? [] : [email]
    );
    return Object.assign(Object.create(null), Object.fromEntries(rows.map(row => [row.email, row.payload])));
  }

  async function ready(initialize) {
    if (pool) return initializeAccountTables(pool, initialize);
    try { Object.assign(localUsers, JSON.parse(await fs.readFile(file, 'utf8'))); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }

  async function directory() {
    if (!pool) return Object.entries(localUsers);
    const { rows } = await pool.query(`SELECT email, jsonb_build_object(
      'profile16', jsonb_build_object('name', payload #>> '{profile16,name}'),
      'registeredAt', payload -> 'registeredAt', 'lastActiveAt', payload -> 'lastActiveAt',
      'blockedUntil16', payload -> 'blockedUntil16', 'role', payload -> 'role',
      'verified', payload -> 'verified', 'firebaseUid', payload -> 'firebaseUid',
      'adminGranted', payload -> 'adminGranted') AS account
      FROM public.ort_accounts_v12`);
    return rows.map(({ email, account }) => [email, account]);
  }

  function store(scope, work) {
    if (pool) return transaction(pool, async client => {
      const lock = scope === null ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared';
      await client.query(`SELECT ${lock}($1, $2)`, lockKey);
      if (!await accountWritesEnabled(client)) {
        const error = new Error('Account write fence has not been activated');
        error.code = '55000';
        throw error;
      }
      await client.query("SELECT set_config('ort.account_writer', 'beta4', true)");
      const users = await load(client, scope, true);
      async function put(email, payload, create = false) {
        if (scope !== null && email !== scope) throw Error('Account update is outside the locked scope');
        const previous = users[email];
        const { rowCount } = create
          ? await client.query('INSERT INTO public.ort_accounts_v12 (email, payload) VALUES ($1, $2::jsonb) ON CONFLICT DO NOTHING', [email, JSON.stringify(payload)])
          : await client.query('UPDATE public.ort_accounts_v12 SET payload = $2::jsonb WHERE email = $1', [email, JSON.stringify(payload)]);
        if (!rowCount) {
          if (create) return false;
          throw Error('The locked account row is missing');
        }
        if (previous && (previous.results !== payload.results || previous.backup !== payload.backup)) await snapshot(email, payload, client);
        users[email] = payload;
        return true;
      }
      return work({ users, put, client });
    });

    const next = queue.then(async () => {
      const users = Object.assign(Object.create(null), localUsers);
      const changes = new Map();
      async function put(email, payload, create = false) {
        if (scope !== null && email !== scope) throw Error('Account update is outside the locked scope');
        if (create && Object.hasOwn(users, email)) return false;
        users[email] = payload;
        changes.set(email, payload);
        return true;
      }
      const result = await work({ users, put });
      if (changes.size) {
        await fs.writeFile(file + '.tmp', JSON.stringify(users), { mode: 0o600 });
        await fs.rename(file + '.tmp', file);
        for (const [email, payload] of changes) {
          const previous = localUsers[email];
          localUsers[email] = payload;
          if (previous && (previous.results !== payload.results || previous.backup !== payload.backup)) {
            try { await snapshot(email, payload); }
            catch (error) { console.error('ORT backup failed:', error.code || error.name); }
          }
        }
      }
      return result;
    });
    queue = next.catch(() => {});
    return next;
  }

  return {
    ready,
    read: async email => pool ? (await load(pool, email))[email] : localUsers[email],
    async findChallenge(token) {
      if (!pool) {
        for(const user of Object.values(localUsers)){
          const match=user.challenge23?.shares?.find(row=>row.token===token);
          if(match)return match;
        }
        return null;
      }
      const result=await pool.query(`SELECT receipt FROM public.ort_accounts_v12
        CROSS JOIN LATERAL jsonb_array_elements(payload->'challenge23'->'shares') AS invitation(receipt)
        WHERE receipt->>'token' = $1 LIMIT 1`,[token]);
      return result.rows[0]?.receipt;
    },
    readAll: async () => pool ? load(pool, null) : localUsers,
    directory,
    store
  };
}

module.exports = { createAccountStore, accountWritesEnabled, setAccountWriteFence };
