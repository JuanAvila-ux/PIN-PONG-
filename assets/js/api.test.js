const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { URL } = require('node:url');

const source = fs.readFileSync(path.join(__dirname, 'api.js'), 'utf8');

function apiEnabledFor(base) {
  const errors = [];
  const context = {
    document: { querySelector: () => ({ content: base }) },
    window: { location: { href: 'https://app.example/index.html' } },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    console: { error: (...args) => errors.push(args) },
    URL,
    fetch: async () => ({ ok: true, json: async () => ({}) })
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return {
    enabled: vm.runInContext('PingpongApi.enabled', context),
    errors
  };
}

test('API client accepts HTTPS endpoints and loopback HTTP for development', () => {
  assert.equal(apiEnabledFor('https://api.example.test').enabled, true);
  assert.equal(apiEnabledFor('http://localhost:3000').enabled, true);
});

test('API client rejects cleartext HTTP endpoints outside loopback', () => {
  const result = apiEnabledFor('http://192.168.1.20:3000');
  assert.equal(result.enabled, false);
  assert.equal(result.errors.length, 1);
});
