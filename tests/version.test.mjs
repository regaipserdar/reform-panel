import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('panel version matches the lock file and the latest README release', () => {
  const { version } = JSON.parse(read('FrontEnd/package.json'));
  const lock = JSON.parse(read('FrontEnd/package-lock.json'));
  const latest = read('README.md').split('### Sürüm geçmişi')[1]?.match(/^#### (\S+)/m)?.[1];
  assert.equal(lock.version, version);
  assert.equal(lock.packages[''].version, version);
  assert.equal(latest, version, 'README.md sürüm geçmişini güncelleyin.');
});
