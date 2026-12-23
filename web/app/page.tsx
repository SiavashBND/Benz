import Link from 'next/link';
import { AddButton } from '@/components/cart';
import ProductImage from '@/components/ProductImage';
import { api, Product } from '@/lib/api';
import { fa, price } from '@/lib/format';

type Params = { q?: string; category?: string; page?: string };

const href = (params: Params) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return query.size ? `/?${query}` : '/';
};

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', category = '', page = '1' } = await searchParams;
  const [list, categories] = await Promise.all([
    api<{ items: Product[]; total: number; page: number; pages: number }>(
      `/products?${new URLSearchParams({ q, category, page })}`,
    ),
    api<{ name: string; total: number }[]>('/categories'),
  ]);

  return (
    <>
      <section className="hero">
        <h1>قطعهٔ خودرو را با کد فنی پیدا کنید</h1>
        <form action="/" className="search">
          <input name="q" defaultValue={q} key={q} placeholder="کد قطعه یا نام آن، مثلاً: فیلتر روغن" />
          {category && <input type="hidden" name="category" value={category} />}
          <button className="btn">جستجو</button>
        </form>
      </section>

      <nav className="chips">
        <Link href={href({ q })} className={category ? '' : 'on'}>
          همه
        </Link>
        {categories!.map((c) => (
          <Link key={c.name} href={href({ q, category: c.name })} className={category === c.name ? 'on' : ''}>
            {c.name} <small>{fa(c.total)}</small>
          </Link>
        ))}
      </nav>

      <p className="muted">{fa(list!.total)} محصول</p>

      {list!.items.length ? (
        <ul className="grid">
          {list!.items.map((p) => (
            <li key={p.id} className="card">
              <Link href={`/products/${p.id}`}>
                <ProductImage product={p} />
                <h2>{p.name}</h2>
                <code>{p.code}</code>
              </Link>
              <strong>{price(p.price)}</strong>
              <AddButton item={{ id: p.id, name: p.name, code: p.code, price: p.price }} disabled={!p.inStock} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">محصولی پیدا نشد. کد یا نام دیگری را امتحان کنید.</p>
      )}

      {list!.pages > 1 && (
        <nav className="pager">
          {Array.from({ length: list!.pages }, (_, i) => String(i + 1)).map((n) => (
            <Link key={n} href={href({ q, category, page: n })} className={Number(n) === list!.page ? 'on' : ''}>
              {fa(Number(n))}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
