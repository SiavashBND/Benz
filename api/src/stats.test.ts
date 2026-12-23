import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bulkPrice, decodeImage, patchProduct } from './catalog';
import { Order } from './orders';
import { Product } from './products';
import { stats } from './stats';

const product: Product = {
  id: '1', code: 'X', name: 'Pad', category: 'ترمز', chassis: [], price: 1000, inStock: true, image: null, description: '',
};
const order = (status: Order['status'], createdAt: string): Order => ({
  id: status, status, createdAt, total: 2000, customer: { name: '', phone: '', address: '' },
  items: [{ id: '1', code: 'X', name: 'Pad', price: 1000, qty: 2 }],
});

test('counts only paid orders, by Tehran day', () => {
  const s = stats(
    [order('paid', '2026-01-09T21:00:00Z'), order('awaiting_review', '2026-01-10T00:00:00Z')],
    [product],
    new Date('2026-01-10T12:00:00Z'),
  );
  assert.equal(s.revenue, 2000);
  assert.deepEqual(s.daily.at(-1), { label: '2026-01-10', value: 2000 });
  assert.deepEqual(s.byCategory, [{ label: 'ترمز', value: 2000 }]);
});

test('validates edits, bulk prices and images', () => {
  assert.throws(() => patchProduct(product, { price: -5 }));
  assert.equal(patchProduct(product, { price: 2500, id: 'x' }).id, '1');
  assert.equal(bulkPrice([product], 100, () => true).items[0].price, 2000);
  assert.throws(() => decodeImage('data:image/png;base64,PHN2Zz4='));
});
