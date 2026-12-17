import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUser, pickPrize, makeCode, maskUser, luckToSpins } from './logic.js';

test('luckToSpins: 100→1er giro, 80→2º, 70→3º, 0→normal', () => {
  assert.equal(luckToSpins(100), 1);
  assert.equal(luckToSpins(80), 2);
  assert.equal(luckToSpins(70), 3);
  assert.equal(luckToSpins(10), 9);
  assert.equal(luckToSpins(0), null);
  assert.equal(luckToSpins('abc'), null);
});

test('normalizeUser', () => {
  assert.equal(normalizeUser('  PePe_123 '), 'pepe_123');
  assert.equal(normalizeUser('a'), null);
  assert.equal(normalizeUser('bad name!'), null);
  assert.equal(normalizeUser('x'.repeat(21)), null);
  assert.equal(normalizeUser(undefined), null);
});

const blank = { id: 1, is_blank: true, active: true, weight: 0, stock: null };
const a = { id: 2, active: true, weight: 1, stock: 5 };
const b = { id: 3, active: true, weight: 3, stock: null };

test('pickPrize respeta pesos', () => {
  assert.equal(pickPrize([blank, a, b], 0).id, 2);
  assert.equal(pickPrize([blank, a, b], 0.24).id, 2);
  assert.equal(pickPrize([blank, a, b], 0.25).id, 3);
  assert.equal(pickPrize([blank, a, b], 0.999).id, 3);
});

test('pickPrize ignora agotados/inactivos y cae en blank', () => {
  const sinStock = { ...a, stock: 0 };
  const off = { ...b, active: false };
  assert.equal(pickPrize([blank, sinStock, off], 0.5).id, 1);
  // blank con peso propio compite normal
  assert.equal(pickPrize([{ ...blank, weight: 1 }, b], 0.1).id, 1);
});

test('makeCode y maskUser', () => {
  assert.match(makeCode(), /^PREMIO-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(maskUser('Pepe1234'), 'Pe****34');
  assert.equal(maskUser('abc'), 'a**');
});
