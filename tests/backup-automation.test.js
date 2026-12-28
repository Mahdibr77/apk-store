'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeConfig, nextRunAt } = require('../backup-automation');

test('normalizes second-level intervals and preserves omitted credentials', () => {
  const previous = {
    enabled: true, intervalSeconds: 120, includeSite: true, includeUploads: false,
    telegramEnabled: true, telegramToken: '123:secret-token', telegramChatId: '-100123',
    remoteEnabled: false, remoteUrl: '', remoteToken: ''
  };
  const result = normalizeConfig({ intervalSeconds: 45, telegramEnabled: true }, previous);
  assert.equal(result.error, undefined);
  assert.equal(result.data.intervalSeconds, 45);
  assert.equal(result.data.telegramToken, previous.telegramToken);
  assert.equal(result.data.telegramChatId, previous.telegramChatId);
  assert.equal(result.data.includeUploads, false);
});

test('rejects intervals below the supported scheduling precision', () => {
  const result = normalizeConfig({ intervalSeconds: 1 }, {});
  assert.equal(result.error, undefined);
  assert.equal(result.data.intervalSeconds, 30);
});

test('requires both Telegram credentials when Telegram delivery is enabled', () => {
  const result = normalizeConfig({ telegramEnabled: true }, {});
  assert.match(result.error, /Bot Token و Chat ID/);
});

test('requires HTTPS and a receiver token for direct transfer', () => {
  assert.match(normalizeConfig({ remoteEnabled: true, remoteUrl: 'http://example.com', remoteToken: 'x'.repeat(24) }, {}).error, /HTTPS/);
  assert.match(normalizeConfig({ remoteEnabled: true, remoteUrl: 'https://example.com/api/backup/receive' }, {}).error, /کلید دسترسی/);
});

test('computes the next run using seconds, not minute rounding', () => {
  assert.equal(nextRunAt(1000, 31), 32000);
});
