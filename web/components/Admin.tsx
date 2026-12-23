'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { fa, price } from '@/lib/format';

type Status = 'awaiting_payment' | 'awaiting_review' | 'paid' | 'rejected';
type Point = { label: string; value: number };
type Product = {
  id: string; code: string; name: string; category: string; chassis: string[];
  price: number | null; inStock: boolean; image: string | null; description: string;
};
type Data = {
  stats: {
    revenue: number; average: number; status: Record<Status, number>; daily: Point[];
    byCategory: Point[]; topProducts: Point[]; outOfStock: number; products: number;
  };
  orders: {
    id: string; createdAt: string; status: Status; total: number;
    customer: { name: string; phone: string; address: string };
    items: { id: string; name: string; qty: number }[];
    receipt?: { tracking: string; cardLast4: string };
  }[];
  products: Product[];
  payment: { cardNumber: string; holder: string; bank: string };
  categories: string[];
  chassis: { code: string }[];
};

const statusText: Record<Status, string> = {
  awaiting_payment: '○ منتظر واریز',
  awaiting_review: '◔ منتظر تأیید',
  paid: '✓ پرداخت‌شده',
  rejected: '✕ رد شده',
};
const date = (s: string) => new Date(s).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric', timeZone: 'Asia/Tehran' });

async function call(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.message ?? 'خطا'), { status: res.status });
  return json;
}

function Columns({ points }: { points: Point[] }) {
  const [active, setActive] = useState<Point | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="box">
      <div className="admin-head">
        <h2>فروش روزانه (۳۰ روز اخیر)</h2>
        <button className="ghost" onClick={() => setTable(!table)}>{table ? 'نمودار' : 'جدول'}</button>
      </div>
      {table ? (
        <table>
          <tbody>
            {points.filter((p) => p.value).map((p) => (
              <tr key={p.label}><td>{date(p.label)}</td><td>{price(p.value)}</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <>
          <p className="readout">{active ? `${date(active.label)}: ${price(active.value)}` : `بیشترین روز: ${price(Math.max(0, ...points.map((p) => p.value)))}`}</p>
          <div className="columns" onMouseLeave={() => setActive(null)}>
            {points.map((p) => (
              <button key={p.label} aria-label={`${date(p.label)}: ${price(p.value)}`} onMouseEnter={() => setActive(p)} onFocus={() => setActive(p)} onClick={() => setActive(p)}>
                <i style={{ height: `${(p.value / max) * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="axis"><span>{date(points[0].label)}</span><span>{date(points[points.length - 1].label)}</span></div>
        </>
      )}
    </div>
  );
}

function Bars({ title, points, format }: { title: string; points: Point[]; format: (n: number) => string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="box">
      <h2>{title}</h2>
      {!points.length && <p className="muted">هنوز فروشی ثبت نشده است.</p>}
      {points.map((p) => (
        <div key={p.label} className="hbar" title={`${p.label}: ${format(p.value)}`}>
          <div><span>{p.label}</span><span>{format(p.value)}</span></div>
          <i style={{ width: `${(p.value / max) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}

function Dashboard({ data }: { data: Data }) {
  const s = data.stats;
  const tiles = [
    ['فروش تأییدشده', price(s.revenue)],
    ['سفارش پرداخت‌شده', fa(s.status.paid)],
    ['منتظر تأیید شما', fa(s.status.awaiting_review)],
    ['میانگین هر سفارش', price(s.average)],
    ['منتظر واریز', fa(s.status.awaiting_payment)],
    ['محصول ناموجود', `${fa(s.outOfStock)} از ${fa(s.products)}`],
  ];
  return (
    <>
      <div className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="box"><span className="muted">{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <Columns points={s.daily} />
      <div className="charts">
        <Bars title="فروش بر اساس دسته" points={s.byCategory} format={price} />
        <Bars title="پرفروش‌ترین قطعات" points={s.topProducts} format={(n) => `${fa(n)} عدد`} />
      </div>
    </>
  );
}

type Run = (action: () => Promise<unknown>, done?: string) => Promise<void>;

function Orders({ data, run }: { data: Data; run: Run }) {
  const [filter, setFilter] = useState('');
  const list = data.orders.filter((o) => !filter || o.status === filter);
  const set = (id: string, status: Status) => run(() => call(`orders/${id}`, 'PUT', { status }), 'ثبت شد.');
  return (
    <div className="box">
      <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="وضعیت">
        <option value="">همهٔ سفارش‌ها</option>
        {Object.entries(statusText).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <div className="table-wrap">
        <table>
          <thead><tr><th>تاریخ</th><th>مشتری</th><th>اقلام</th><th>مبلغ</th><th>رسید</th><th>وضعیت</th></tr></thead>
          <tbody>
            {list.slice(0, 100).map((o) => (
              <tr key={o.id}>
                <td>{date(o.createdAt)}</td>
                <td>{o.customer.name}<br />{o.customer.phone}<br /><span className="muted">{o.customer.address}</span></td>
                <td>{o.items.map((i) => <div key={i.id}>{i.name} × {fa(i.qty)}</div>)}</td>
                <td>{price(o.total)}</td>
                <td>{o.receipt ? <>پیگیری: {o.receipt.tracking}<br />کارت: {o.receipt.cardLast4}</> : '—'}</td>
                <td>
                  <span className={`status ${o.status}`}>{statusText[o.status]}</span>
                  {o.status === 'awaiting_review' && (
                    <div className="row">
                      <button className="ghost" onClick={() => set(o.id, 'paid')}>تأیید</button>
                      <button className="ghost" onClick={() => set(o.id, 'rejected')}>رد</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && <p className="muted">سفارشی نیست.</p>}
    </div>
  );
}

function Row({ product: p, run }: { product: Product; run: Run }) {
  const [value, setValue] = useState(String(p.price ?? ''));
  useEffect(() => setValue(String(p.price ?? '')), [p.price]);
  const save = (body: unknown) => run(() => call(`products/${p.id}`, 'PUT', body), `«${p.name}» ذخیره شد.`);

  function upload(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => run(() => call(`products/${p.id}/image`, 'POST', { data: reader.result }), 'عکس ذخیره شد.');
    reader.readAsDataURL(file);
  }

  return (
    <tr>
      <td>{p.image && <img src={p.image} alt="" width={44} height={44} />}
        <label className="ghost">عکس<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files?.[0])} /></label></td>
      <td>{p.name}<br /><code>{p.code}</code></td>
      <td>{p.category}<br /><code>{p.chassis.join(' ')}</code></td>
      <td>
        <form className="row" onSubmit={(e) => { e.preventDefault(); save({ price: value ? Number(value) : null }); }}>
          <input value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} inputMode="numeric" size={10} aria-label="قیمت به تومان" placeholder="تماس بگیرید" />
          {value !== String(p.price ?? '') && <button className="ghost">ذخیره</button>}
        </form>
        <span className="muted">{value ? price(Number(value)) : ''}</span>
      </td>
      <td><button className="ghost" onClick={() => save({ inStock: !p.inStock })}>{p.inStock ? '✓ موجود' : '✕ ناموجود'}</button></td>
    </tr>
  );
}

function Products({ data, run }: { data: Data; run: Run }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [percent, setPercent] = useState('');
  const [limit, setLimit] = useState(30);
  const [confirming, setConfirming] = useState(false);
  const list = data.products.filter((p) => (!category || p.category === category) && `${p.name} ${p.code}`.toLowerCase().includes(q.toLowerCase()));

  function bulk() {
    if (!percent) return;
    // Asks for a second click, since it changes many prices at once.
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    run(() => call('bulk-price', 'POST', { percent: Number(percent), category }), 'قیمت‌ها به‌روز شد.');
  }

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    run(async () => {
      await call('products', 'POST', {
        ...f,
        price: f.price ? Number(f.price) : null,
        chassis: f.chassis.toUpperCase().split(/[\s,،]+/).filter(Boolean),
      });
      form.reset();
    }, 'محصول اضافه شد.');
  }

  return (
    <>
      <details className="box">
        <summary>افزودن محصول جدید</summary>
        <form onSubmit={add} className="form">
          <input name="name" placeholder="نام قطعه" required />
          <input name="code" placeholder="کد فنی" />
          <select name="category" required>{data.categories.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="chassis" placeholder="اتاق‌ها، مثلاً: W124 E39" />
          <input name="price" placeholder="قیمت (تومان)" inputMode="numeric" pattern="[0-9]*" />
          <textarea name="description" placeholder="توضیحات" />
          <button className="btn">افزودن</button>
        </form>
      </details>
      <div className="box">
        <div className="row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام یا کد" />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setConfirming(false); }} aria-label="دسته">
            <option value="">همهٔ دسته‌ها</option>
            {data.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input value={percent} onChange={(e) => { setPercent(e.target.value); setConfirming(false); }} placeholder="درصد تغییر" size={8} />
          <button className="ghost" onClick={bulk}>
            {confirming ? `تأیید: ${percent}٪ روی ${category || 'همهٔ محصولات'}` : 'تغییر گروهی قیمت'}
          </button>
        </div>
        <p className="muted">{fa(list.length)} محصول</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>عکس</th><th>قطعه</th><th>دسته و اتاق</th><th>قیمت (تومان)</th><th>موجودی</th></tr></thead>
            <tbody>{list.slice(0, limit).map((p) => <Row key={p.id} product={p} run={run} />)}</tbody>
          </table>
        </div>
        {list.length > limit && <button className="ghost" onClick={() => setLimit(limit + 30)}>بیشتر</button>}
      </div>
    </>
  );
}

function Settings({ data, run }: { data: Data; run: Run }) {
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    run(() => call('payment', 'PUT', body), 'ذخیره شد.');
  }
  return (
    <form onSubmit={save} className="form box">
      <h2>کارت دریافت وجه</h2>
      <label>شماره کارت<input name="cardNumber" defaultValue={data.payment.cardNumber} required /></label>
      <label>به نام<input name="holder" defaultValue={data.payment.holder} required /></label>
      <label>بانک<input name="bank" defaultValue={data.payment.bank} required /></label>
      <button className="btn">ذخیره</button>
    </form>
  );
}

const tabs = ['داشبورد', 'سفارش‌ها', 'محصولات', 'تنظیمات'];

export default function Admin() {
  const [data, setData] = useState<Data | null>(null);
  const [login, setLogin] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState(0);

  const load = useCallback(async () => {
    try {
      setData(await call('overview'));
      setLogin(false);
    } catch (e) {
      if ((e as { status?: number }).status === 401) setLogin(true);
      else setMessage('ارتباط با سرور برقرار نشد.');
    }
  }, []);
  useEffect(() => void load(), [load]);

  const run: Run = async (action, done = '') => {
    try {
      await action();
      setMessage(done);
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  if (login)
    return (
      <form
        className="page form box"
        onSubmit={(e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get('password');
          run(() => call('login', 'POST', { password }));
        }}
      >
        <h2>ورود به پنل مدیریت</h2>
        <label>رمز عبور<input name="password" type="password" required autoFocus /></label>
        {message && <p className="error">{message}</p>}
        <button className="btn">ورود</button>
      </form>
    );
  if (!data) return <p className="empty">{message || 'در حال بارگذاری…'}</p>;

  return (
    <section className="admin">
      <div className="admin-head">
        <div className="tabs">
          {tabs.map((t, i) => (
            <button key={t} className={i === tab ? 'on' : ''} onClick={() => { setTab(i); setMessage(''); }}>{t}</button>
          ))}
        </div>
        <div className="tabs">
          <button onClick={() => load()}>به‌روزرسانی</button>
          <button onClick={() => run(() => call('logout', 'POST'))}>خروج</button>
        </div>
      </div>
      <p className="readout" role="status">{message}</p>
      {tab === 0 && <Dashboard data={data} />}
      {tab === 1 && <Orders data={data} run={run} />}
      {tab === 2 && <Products data={data} run={run} />}
      {tab === 3 && <Settings data={data} run={run} />}
    </section>
  );
}
