'use strict';

const names = Object.freeze({
  certificates: 'ORT_FEATURE_CERTIFICATES',
  diagnostic: 'ORT_FEATURE_DIAGNOSTIC',
  calculator: 'ORT_FEATURE_CALCULATOR'
});

function resolveFlags(saved = {}) {
  return Object.fromEntries(Object.entries(names).map(([key, variable]) => [
    key, process.env[variable] !== 'off' && saved[key] !== false
  ]));
}

module.exports = { names, resolveFlags };
