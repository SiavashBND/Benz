'use client';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function Receipt({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const res = await fetch(`/api/orders/${id}/receipt`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null);
    if (res?.ok) router.refresh();
    else setError((await res?.json().catch(() => null))?.message ?? 'ارتباط برقرار نشد.');
  }

  return (
    <form onSubmit={submit} className="form box">
      <h2>پس از واریز، رسید را ثبت کنید</h2>
      <label>
        کد پیگیری
        <input name="tracking" required inputMode="numeric" />
      </label>
      <label>
        چهار رقم آخر کارت شما
        <input name="cardLast4" required inputMode="numeric" maxLength={4} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn">ثبت رسید</button>
    </form>
  );
}
