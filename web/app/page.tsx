import Link from 'next/link';
import { AddButton } from '@/components/cart';
import Icon from '@/components/Icon';
import ProductImage from '@/components/ProductImage';
import { api, Category, Chassis, Product } from '@/lib/api';
import { fa, price } from '@/lib/format';

type Params = { q?: string; brand?: string; category?: string; chassis?: string; page?: string };

const href = (params: Params) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return query.size ? `/?${query}#products` : '/';
};

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', brand = '', category = '', chassis = '', page = '1' } = await searchParams;
  const [list, categories, models] = await Promise.all([
    api<{ items: Product[]; total: number; page: number; pages: number }>(
      `/products?${new URLSearchParams({ q, brand, category, chassis, page })}`,
    ),
    api<Category[]>('/categories'),
    api<Chassis[]>('/chassis'),
  ]);

  return (
    <>
      <section className="hero">
        <h1>قطعهٔ خودرو را با کد فنی پیدا کنید</h1>
        <form action="/#products" className="search">
          <input name="q" defaultValue={q} key={q} placeholder="کد قطعه یا نام آن، مثلاً: فیلتر روغن" />
          {category && <input type="hidden" name="category" value={category} />}
          {brand && <input type="hidden" name="brand" value={brand} />}
          {chassis && <input type="hidden" name="chassis" value={chassis} />}
          <button className="btn">جستجو</button>
        </form>
      </section>

      <nav className="brands">
        {[['', 'همه'], ['benz', 'بنز'], ['bmw', 'BMW']].map(([key, label]) => (
          <Link key={key} href={href({ q, category, brand: key })} className={brand === key ? 'on' : ''}>
            {label}
          </Link>
        ))}
      </nav>

      <h2 className="title">انتخاب اتاق و مدل</h2>
      <nav className="models">
        <Link href={href({ q, brand, category })} className={chassis ? '' : 'on'}>
          <b>همه</b>
          <small>همهٔ اتاق‌ها</small>
        </Link>
        {models!.filter((m) => !brand || m.brand === brand).map((m) => (
          <Link key={m.code} href={href({ q, brand, category, chassis: m.code })} className={chassis === m.code ? 'on' : ''}>
            <b>{m.code}</b>
            <small>{m.model}</small>
            <small>{m.years}</small>
          </Link>
        ))}
      </nav>

      <h2 className="title">دسته‌بندی‌ها</h2>
      <nav className="cats">
        {categories!.map((c) => (
          <Link
            key={c.name}
            href={href({ q, brand, chassis, category: category === c.name ? '' : c.name })}
            className={category === c.name ? 'on' : ''}
          >
            <Icon d={c.icon} />
            <span>{c.name}</span>
          </Link>
        ))}
      </nav>

      <p className="muted" id="products">
        {fa(list!.total)} محصول{chassis && ` برای ${chassis}`}
        {category && ` در ${category}`}
        {(q || brand || category || chassis) && (
          <Link href="/" className="clear">
            حذف فیلترها ✕
          </Link>
        )}
      </p>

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
            <Link key={n} href={href({ q, brand, category, chassis, page: n })} className={Number(n) === list!.page ? 'on' : ''}>
              {fa(Number(n))}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
