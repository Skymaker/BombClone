import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uid, esc, slug, collectAssetIds } from '../../js/core/util.js';

test('uid lleva el prefijo y no se repite', () => {
  const ids = new Set(Array.from({ length: 500 }, () => uid('level')));
  assert.equal(ids.size, 500);
  for (const id of ids) assert.match(id, /^level_[a-z0-9]+$/);
});

test('esc escapa el HTML', () => {
  assert.equal(esc(`<b a="1">'&'</b>`), '&lt;b a=&quot;1&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;');
  assert.equal(esc(5), '5');
});

test('slug: minúsculas, sin acentos ni símbolos', () => {
  assert.equal(slug('Opiniones en cadena'), 'opiniones-en-cadena');
  assert.equal(slug('¡Ñandú Pingüino! 3'), 'nandu-pinguino-3');
  assert.equal(slug(''), 'nivel');
  assert.equal(slug('***'), 'nivel');
});

test('collectAssetIds encuentra los assets en cualquier profundidad', () => {
  const ids = collectAssetIds({ player: { face: 'asset_a' }, enemies: { wander: { face: 'asset_b', color: '#fff' } }, items: { key: 'asset_a' }, otro: ['asset_c', 'nada'] });
  assert.deepEqual([...ids].sort(), ['asset_a', 'asset_b', 'asset_c']);
});
