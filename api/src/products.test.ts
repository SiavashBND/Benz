import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from './csv';
import { Product, search } from './products';

const p = (id: string, name: string, code: string, category = 'ترمز'): Product => ({
  id, name, code, category, chassis: id === '1' ? ['W124'] : [], price: 1, inStock: true, image: null, description: '',
});
const all = [p('1', 'لنت ترمز جلو', 'A 204-420'), p('2', 'فیلتر روغن', 'A 271-180', 'فیلتر')];

test('finds a part code with Persian digits and no separators', () => {
  assert.equal(search(all, 'a۲۰۴۴۲۰').items[0].id, '1');
});

test('matches Arabic letter forms and filters by category', () => {
  assert.equal(search(all, 'فيلتر').total, 1);
  assert.equal(search(all, '', 'ترمز').total, 1);
});

test('filters by chassis', () => {
  assert.deepEqual(search(all, '', '', 1, 12, 'W124').items.map((x) => x.id), ['1']);
});

test('clamps the page number', () => {
  assert.equal(search(all, '', '', 99, 1).page, 2);
});

test('reads a WooCommerce CSV export', () => {
  const [row] = parseCsv(
    '\uFEFFID,SKU,Name,Published,Regular price,Sale price,In stock?,Categories,Images\n' +
      '7,X-1,"Pad",1,"1,200",,0,"Parts > Brake",https://example.com/a.jpg\n' +
      '8,X-2,Draft,-1,5,,1,Brake,\n',
  );
  assert.deepEqual(
    [row.id, row.price, row.inStock, row.category, row.imageUrl],
    ['7', 1200, false, 'Brake', 'https://example.com/a.jpg'],
  );
});
