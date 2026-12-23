import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR, normalize, Product } from './products';

export type Status = 'awaiting_payment' | 'awaiting_review' | 'paid' | 'rejected';

export interface Order {
  id: string;
  createdAt: string;
  status: Status;
  customer: { name: string; phone: string; address: string };
  items: { id: string; code: string; name: string; price: number; qty: number }[];
  total: number;
  receipt?: { tracking: string; cardLast4: string };
}

const FILE = join(DATA_DIR, 'orders.json');

export const readOrders = (): Order[] => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : []);

export function writeOrders(orders: Order[]) {
  writeFileSync(`${FILE}.tmp`, JSON.stringify(orders, null, 2));
  renameSync(`${FILE}.tmp`, FILE);
}

const field = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Prices come from the catalogue, never from the browser. */
export function buildOrder(body: unknown, products: Product[]): Order {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = field(b.name, 80);
  const phone = normalize(field(b.phone, 20)).replace(/[\s-]/g, '');
  const address = field(b.address, 400);
  if (name.length < 2) throw new Error('نام را کامل بنویسید.');
  if (!/^(\+98|0)\d{10}$/.test(phone)) throw new Error('شمارهٔ تماس درست نیست.');
  if (address.length < 10) throw new Error('نشانی را کامل بنویسید.');

  const lines = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
  if (!lines.length) throw new Error('سبد خرید خالی است.');
  const items = lines.map((line: { id?: unknown; qty?: unknown }) => {
    const p = products.find((x) => x.id === line?.id);
    const qty = Number(line?.qty);
    if (!p || !p.inStock || p.price === null) throw new Error('یکی از کالاهای سبد قابل سفارش نیست.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new Error('تعداد کالا درست نیست.');
    return { id: p.id, code: p.code, name: p.name, price: p.price, qty };
  });

  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'awaiting_payment',
    customer: { name, phone, address },
    items,
    total: items.reduce((s, i) => s + i.price * i.qty, 0),
  };
}

export function createOrder(body: unknown, products: Product[]) {
  const order = buildOrder(body, products);
  writeOrders([...readOrders(), order]);
  return order;
}

export const findOrder = (id: string) => readOrders().find((o) => o.id === id);

export function readReceipt(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const tracking = normalize(field(b.tracking, 30));
  const cardLast4 = normalize(field(b.cardLast4, 4));
  if (!/^\d{4,30}$/.test(tracking)) throw new Error('کد پیگیری فقط باید عدد باشد.');
  if (!/^\d{4}$/.test(cardLast4)) throw new Error('چهار رقم آخر کارت را وارد کنید.');
  return { tracking, cardLast4 };
}

export function submitReceipt(id: string, body: unknown) {
  const orders = readOrders();
  const order = orders.find((o) => o.id === id);
  if (!order) throw new Error('سفارش پیدا نشد.');
  if (order.status === 'paid') throw new Error('این سفارش قبلاً تأیید شده است.');
  order.receipt = readReceipt(body);
  order.status = 'awaiting_review';
  writeOrders(orders);
  return order;
}

/** What the order page may show: no customer details. */
export const publicOrder = ({ id, status, total, items }: Order) => ({ id, status, total, items });
