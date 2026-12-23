import type { Order } from './orders';
import type { Product } from './products';

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' });

/** Only confirmed (paid) orders count as sales. */
export function stats(orders: Order[], products: Product[], now = new Date(), days = 30) {
  const daily = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) daily.set(day.format(new Date(now.getTime() - i * 864e5)), 0);
  const category = new Map<string, number>();
  const top = new Map<string, number>();
  const status = { awaiting_payment: 0, awaiting_review: 0, paid: 0, rejected: 0 };
  const categoryOf = new Map(products.map((p) => [p.id, p.category]));
  let revenue = 0;

  for (const o of orders) {
    status[o.status]++;
    if (o.status !== 'paid') continue;
    revenue += o.total;
    const d = day.format(new Date(o.createdAt));
    if (daily.has(d)) daily.set(d, daily.get(d)! + o.total);
    for (const item of o.items) {
      const amount = item.price * item.qty;
      const c = categoryOf.get(item.id) ?? 'سایر';
      category.set(c, (category.get(c) ?? 0) + amount);
      top.set(item.name, (top.get(item.name) ?? 0) + item.qty);
    }
  }

  const sorted = (m: Map<string, number>) =>
    [...m].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([label, value]) => ({ label, value }));

  return {
    revenue,
    average: status.paid ? Math.round(revenue / status.paid) : 0,
    status,
    daily: [...daily].map(([label, value]) => ({ label, value })),
    byCategory: sorted(category),
    topProducts: sorted(top),
    outOfStock: products.filter((p) => !p.inStock).length,
    products: products.length,
  };
}
