import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AddButton } from '@/components/cart';
import ProductImage from '@/components/ProductImage';
import { api, Product } from '@/lib/api';
import { price } from '@/lib/format';

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await api<Product>(`/products/${encodeURIComponent(id)}`);
  if (!p) notFound();

  return (
    <article className="product">
      <ProductImage product={p} />
      <div>
        <Link href={`/?category=${encodeURIComponent(p.category)}`} className="muted">
          {p.category} ←
        </Link>
        <h1>{p.name}</h1>
        <p>
          کد فنی: <code>{p.code || '—'}</code>
        </p>
        <p className="tags">
          {p.chassis?.map((c) => (
            <Link key={c} href={`/?chassis=${c}`}>
              {c}
            </Link>
          ))}
        </p>
        <p className={p.inStock ? 'ok' : 'muted'}>{p.inStock ? 'موجود در انبار' : 'ناموجود'}</p>
        <p className="desc">{p.description}</p>
        <strong className="big">{price(p.price)}</strong>
        <AddButton item={{ id: p.id, name: p.name, code: p.code, price: p.price }} disabled={!p.inStock} />
      </div>
    </article>
  );
}
