'use strict';

const { settings, access } = require('./subscription-catalog-server');

const staging = 'agartuu-staging.onrender.com';
const isSandbox = () => process.env.RENDER === 'true'
  ? process.env.RENDER_EXTERNAL_HOSTNAME === staging || process.env.RENDER_EXTERNAL_URL === 'https://' + staging
  : process.env.AGARTUU_BILLING_TEST === '1';

function period(now, kind) {
  const day = new Date(now + 6 * 3600_000);
  if (kind.endsWith('PerWeek')) {
    day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  }
  return day.toISOString().slice(0, kind.endsWith('PerMonth') ? 7 : 10);
}

function count(user, key, now = Date.now()) {
  const row = user?.subscriptionUsage22?.[key];
  return row?.period === period(now, key) ? row.count : 0;
}

function spend(user, key, allowance, amount = 1, now = Date.now(), receipt) {
  const window = period(now,key);
  const current = user.subscriptionUsage22?.[key];
  const receipts = current?.period===window ? current.receipts || [] : [];
  const prior = receipt && receipts.find(row=>row.id===receipt);
  if (prior) return prior.amount===amount ? user : null;
  const used = count(user, key, now);
  if (allowance != null && used + amount > allowance) return null;
  return { ...user, subscriptionUsage22: {
    ...user.subscriptionUsage22, [key]: {period:window, count:used+amount, ...(receipt && {receipts:[...receipts,{id:receipt,amount}].slice(-200)})}
  } };
}

const limitBody = key => ({code:'TARIFF_LIMIT', limit:key, error:'Тарифтин чегине жеттиңиз.'});
const denied = (res,key) => res.status(403).json(limitBody(key));
function within(plan,key,total) {
  return plan?.limits?.[key] == null || total <= plan.limits[key];
}

function trialOffer(user, role) {
  const days = role==='student' ? 3 : role==='teacher' ? 7 : 0;
  return days && user?.welcome22?.[role] === 'available' ? {role,days} : null;
}

function create({read,role,ownerEmail}) {
  const current = async () => settings(ownerEmail() ? await read(ownerEmail()) : null);
  const snapshot = () => isSandbox() ? current() : null;
  const plan = (config,email,user) => config ? access(config,user,role(email,user),Date.now(),true) : null;
  return {
    current, snapshot, plan,
    locked: users => isSandbox() ? settings(users[ownerEmail()]) : null
  };
}

module.exports = { isSandbox, create, count, spend, within, denied, limitBody, trialOffer };
