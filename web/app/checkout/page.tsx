'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { setCart, useCart } from '@/components/cart';
import { price } from '@/lib/format';

export default function Checkout() {
  const cart = useCart();
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return <p className="empty">در حال رفتن به صفحهٔ پرداخت…</p>;
  if (!cart.length)
    return (
      <p className="empty">
        سبد خرید خالی است. <Link href="/">دیدن محصولات</Link>
      </p>
    );

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...data, items: cart.map((l) => ({ id: l.id, qty: l.qty })) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message);
      setDone(true);
      setCart([]);
      router.push(`/order/${body.id}`);
    } catch (err) {
      setError((err as Error).message || 'ارتباط برقرار نشد.');
      setBusy(false);
    }
  }

  return (
    <section className="page">
      <h1>مشخصات گیرنده</h1>
      <form onSubmit={submit} className="form box">
        <label>
          نام و نام خانوادگی
          <input name="name" required autoComplete="name" />
        </label>
        <label>
          شمارهٔ موبایل
          <input name="phone" required inputMode="tel" autoComplete="tel" />
        </label>
        <label>
          نشانی کامل
          <textarea name="address" required autoComplete="street-address" />
        </label>
        <p>
          ثبت سفارش به معنی پذیرش <Link href="/terms" className="clear">قوانین فروش</Link> است.
        </p>
        {error && <p className="error">{error}</p>}
        <p className="big">مبلغ: {price(cart.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0))}</p>
        <button className="btn" disabled={busy}>
          ثبت سفارش
        </button>
      </form>
    </section>
  );
}
