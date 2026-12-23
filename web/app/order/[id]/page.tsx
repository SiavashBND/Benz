import { notFound } from 'next/navigation';
import Receipt from '@/components/Receipt';
import { api } from '@/lib/api';
import { fa, price } from '@/lib/format';

interface Order {
  id: string;
  status: 'awaiting_payment' | 'awaiting_review' | 'paid' | 'rejected';
  total: number;
  items: { id: string; name: string; qty: number }[];
  payment: { cardNumber: string; holder: string; bank: string };
}

const labels = {
  awaiting_payment: 'در انتظار واریز',
  awaiting_review: 'رسید ثبت شد؛ در انتظار تأیید فروشگاه',
  paid: 'پرداخت تأیید شد ✓',
  rejected: 'رسید تأیید نشد؛ دوباره ثبت کنید یا تماس بگیرید',
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await api<Order>(`/orders/${encodeURIComponent(id)}`);
  if (!order) notFound();
  const placeholder = !/[1-9]/.test(order.payment.cardNumber);

  return (
    <section className="page">
      <h1>سفارش شما</h1>
      <div className="box">
        <h2>{labels[order.status]}</h2>
        {order.items.map((i) => (
          <p key={i.id}>
            {i.name} × {fa(i.qty)}
          </p>
        ))}
        <p className="big">مبلغ: {price(order.total)}</p>
        <p className="muted">نشانی همین صفحه را برای پیگیری نگه دارید.</p>
      </div>
      {(order.status === 'awaiting_payment' || order.status === 'rejected') && (
        <>
          <div className="box">
            <h2>کارت‌به‌کارت</h2>
            {placeholder && <p className="error">شماره کارت نمونه است؛ واریز نکنید.</p>}
            <p className="card-number">{order.payment.cardNumber}</p>
            <p>
              {order.payment.holder} · {order.payment.bank}
            </p>
          </div>
          <Receipt id={order.id} />
        </>
      )}
    </section>
  );
}
