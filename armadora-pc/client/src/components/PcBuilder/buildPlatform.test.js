import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSavedBuildPlatform } from './buildPlatform.js';

test('saved builds use stored platform and identify older builds from their components', () => {
  assert.equal(getSavedBuildPlatform({ platform: 'amd' }), 'amd');
  assert.equal(getSavedBuildPlatform({
    items: [{ product: { name: 'Intel Core i5', category: { name: 'Procesadores' } } }],
  }), 'intel');
  assert.equal(getSavedBuildPlatform({
    items: [{ product: { socket: 'AM5', category: { name: 'Placa Madre' } } }],
  }), 'amd');
  assert.equal(getSavedBuildPlatform({ items: [] }), null);
});
