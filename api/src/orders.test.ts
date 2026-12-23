import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOrder, readReceipt } from './orders';
import { Product } from './products';

const product: Product = {
  id: '1', code: 'X', name: 'Pad', category: 'c', chassis: [], price: 1000, inStock: true, image: null, description: '',
};
const customer = { name: 'علی', phone: '۰۹۱۲۳۴۵۶۷۸۹', address: 'تهران، خیابان آزمایشی، پلاک ۱' };

test('takes prices from the catalogue', () => {
  const order = buildOrder({ ...customer, items: [{ id: '1', qty: 3, price: 1 }] }, [product]);
  assert.equal(order.total, 3000);
});

test('rejects bad quantities and unavailable products', () => {
  assert.throws(() => buildOrder({ ...customer, items: [{ id: '1', qty: -1 }] }, [product]));
  assert.throws(() => buildOrder({ ...customer, items: [{ id: '1', qty: 1 }] }, [{ ...product, inStock: false }]));
});

test('normalizes Persian digits in the receipt', () => {
  assert.deepEqual(readReceipt({ tracking: '۱۲۳۴۵۶', cardLast4: '۹۹۸۸' }), { tracking: '123456', cardLast4: '9988' });
});
