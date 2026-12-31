'use strict';

const { Pool } = require('pg');
const { accountWritesEnabled, setAccountWriteFence } = require('../account-store-server');
const [action, ...extra] = process.argv.slice(2);

async function run() {
  if (!process.env.DATABASE_URL || !['status', 'enable', 'disable'].includes(action) || extra.length) {
    console.error('Set DATABASE_URL securely, then run: node tools/account-cutover.cjs status|enable|disable');
    process.exitCode = 2;
    return;
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  try {
    const enabled = action === 'status' ? await accountWritesEnabled(pool) : await setAccountWriteFence(pool, action === 'enable');
    console.log(JSON.stringify({ accountWriteFence: enabled ? 'enabled' : 'disabled' }));
  } catch (error) {
    console.error('Account cutover command failed:', error.code || error.name);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
run();
