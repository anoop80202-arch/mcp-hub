import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyChanges } from './windows-auto-update.js';

test('frontend and translation changes hot reload without reinstalling or restarting', () => {
  assert.deepEqual(classifyChanges(['frontend/src/pages/Dashboard.tsx', 'locales/en.json']), { dependencies: false, restart: false });
});
test('backend changes restart without reinstalling', () => {
  assert.deepEqual(classifyChanges(['src/server.ts']), { dependencies: false, restart: true });
});
test('lockfile and manifest changes reinstall dependencies and restart', () => {
  for (const name of ['package.json', 'pnpm-lock.yaml', 'patches/example.patch']) {
    assert.deepEqual(classifyChanges([name]), { dependencies: true, restart: true });
  }
});
test('updater and configuration changes restart; docs do not', () => {
  assert.equal(classifyChanges(['scripts/windows-auto-update.js']).restart, true);
  assert.equal(classifyChanges(['frontend/vite.config.ts']).restart, true);
  assert.equal(classifyChanges(['README.md', 'tests/utils/localDesktop.test.ts']).restart, false);
});
