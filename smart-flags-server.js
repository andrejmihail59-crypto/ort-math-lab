'use strict';

const names = Object.freeze({
  winter: 'ORT_FEATURE_WINTER',
  certificates: 'ORT_FEATURE_CERTIFICATES',
  diagnostic: 'ORT_FEATURE_DIAGNOSTIC',
  calculator: 'ORT_FEATURE_CALCULATOR',
  cup: 'ORT_FEATURE_CUP',
  paperScan: 'ORT_FEATURE_PAPER_SCAN',
  legacyBuilder: 'ORT_FEATURE_LEGACY_BUILDER'
});

const enabledByDefault = new Set(['certificates', 'calculator', 'diagnostic', 'winter']);

function resolveFlags(saved = {}) {
  const staging = require('./subscription-runtime-server').isSandbox();
  return Object.fromEntries(Object.entries(names).map(([key, variable]) => [
    key, (key!=='winter' || require('./winter21-server').available()) && process.env[variable] !== 'off' && (saved[key] ?? (process.env[variable] === 'on' || enabledByDefault.has(key) || staging && key==='legacyBuilder')) === true
  ]));
}

module.exports = { names, resolveFlags };
