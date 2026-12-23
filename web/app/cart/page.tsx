'use client';
import Link from 'next/link';
import { setCart, useCart } from '@/components/cart';
import { fa, price } from '@/lib/format';

export default function Cart() {
  const cart = useCart();
  if (!cart.length)
    return (
      <p className="empty">
        سبد خرید خالی است. <Link href="/">دیدن محصولات</Link>
      </p>
    );

  const total = cart.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0);
  const change = (id: string, by: number) =>
    setCart(cart.map((l) => (l.id === id ? { ...l, qty: l.qty + by } : l)).filter((l) => l.qty > 0));

  return (
    <section className="cart">
      <h1>سبد خرید</h1>
      <ul>
        {cart.map((l) => (
          <li key={l.id}>
            <div>
              <Link href={`/products/${l.id}`}>{l.name}</Link>
              <br />
              <code>{l.code}</code>
            </div>
            <div className="qty">
              <button onClick={() => change(l.id, 1)} aria-label="بیشتر">＋</button>
              <span>{fa(l.qty)}</span>
              <button onClick={() => change(l.id, -1)} aria-label="کمتر">−</button>
            </div>
            <strong>{price(l.price)}</strong>
          </li>
        ))}
      </ul>
      <p className="big">جمع کل: {price(total)}</p>
      {cart.some((l) => l.price === null) ? (
        <p className="muted">برای اقلام «تماس بگیرید»، آن‌ها را از سبد بردارید و تلفنی سفارش دهید.</p>
      ) : (
        <Link href="/checkout" className="btn wide">
          ادامه و پرداخت
        </Link>
      )}
    </section>
  );
}
