import { readOrders, writeOrders } from './orders';

// npm run orders                      list orders
// npm run orders -- paid <order-id>   confirm a transfer (or: rejected)
const [action, id] = process.argv.slice(2);
const orders = readOrders();

if (!action) {
  for (const o of orders) {
    console.log(`${o.id}  ${o.status}  ${o.total.toLocaleString('en-US')} تومان`);
    console.log(`  ${o.customer.name} · ${o.customer.phone} · ${o.customer.address}`);
    console.log(`  ${o.items.map((i) => `${i.code} ×${i.qty}`).join('، ')}`);
    if (o.receipt) console.log(`  پیگیری ${o.receipt.tracking} · کارت …${o.receipt.cardLast4}`);
  }
  if (!orders.length) console.log('No orders yet.');
} else {
  const order = orders.find((o) => o.id === id);
  if (!order || (action !== 'paid' && action !== 'rejected')) {
    console.error('Usage: npm run orders -- paid|rejected <order-id>');
    process.exit(1);
  }
  order.status = action;
  writeOrders(orders);
  console.log(`${order.id} → ${action}`);
}
