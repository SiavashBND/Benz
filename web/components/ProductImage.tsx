import type { Product } from '@/lib/api';

// Original line drawings, shown when a product has no photo.
const icons: Record<string, string> = {
  ترمز: 'M32 8a24 24 0 1 0 0 48 24 24 0 0 0 0-48Zm0 16a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM32 13v5M32 46v5M13 32h5M46 32h5',
  فیلتر: 'M18 14h28M20 14v36h24V14M26 22v20M32 22v20M38 22v20',
  موتور: 'M22 14h14M29 14v8M16 22h28l6 8h6v18h-6l-6 6H24l-8-8V22M8 30v16M8 38h8',
  جلوبندی: 'M32 6v8M24 14h16M22 22l20 6-20 6 20 6-20 6M24 50h16M32 50v8',
  'برق و روشنایی': 'M36 6 16 36h14l-4 22 22-32H34Z',
};
const fallback = 'M32 8 52 20v24L32 56 12 44V20ZM12 20l20 12 20-12M32 32v24';

export default function ProductImage({ product }: { product: Product }) {
  return (
    <div className="thumb">
      {product.image ? (
        <img src={product.image} alt={product.name} loading="lazy" />
      ) : (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path d={icons[product.category] ?? fallback} />
        </svg>
      )}
    </div>
  );
}
