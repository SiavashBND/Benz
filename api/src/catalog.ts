import type { Product } from './products';

/** Validates the editable fields of a product; unknown fields are ignored. */
export function patchProduct(product: Product, body: unknown): Product {
  const b = (body ?? {}) as Record<string, unknown>;
  const next = { ...product };
  for (const key of ['name', 'code', 'category', 'description'] as const) {
    if (typeof b[key] === 'string') next[key] = (b[key] as string).trim().slice(0, key === 'description' ? 2000 : 120);
  }
  if (!next.name || !next.category) throw new Error('نام و دسته‌بندی لازم است.');
  if (b.price !== undefined) {
    if (b.price !== null && !(Number.isInteger(b.price) && (b.price as number) > 0)) throw new Error('قیمت درست نیست.');
    next.price = b.price as number | null;
  }
  if (typeof b.inStock === 'boolean') next.inStock = b.inStock;
  if (Array.isArray(b.chassis)) {
    next.chassis = [...new Set(b.chassis.filter((c): c is string => typeof c === 'string' && /^[A-Z]\d{2,3}$/.test(c)))];
  }
  return next;
}

/** Raises or lowers prices by a percentage, rounded to 1,000 تومان. */
export function bulkPrice(products: Product[], percent: unknown, match: (p: Product) => boolean) {
  const n = Number(percent);
  if (!Number.isFinite(n) || n === 0 || n < -90 || n > 500) throw new Error('درصد باید بین ۹۰- و ۵۰۰ باشد.');
  let changed = 0;
  const items = products.map((p) => {
    if (p.price === null || !match(p)) return p;
    changed++;
    return { ...p, price: Math.max(1000, Math.round((p.price * (1 + n / 100)) / 1000) * 1000) };
  });
  return { items, changed };
}

const signatures: [string, number[]][] = [
  ['jpg', [0xff, 0xd8, 0xff]],
  ['png', [0x89, 0x50, 0x4e, 0x47]],
  ['webp', [0x52, 0x49, 0x46, 0x46]],
];

/** Accepts a data URL and trusts the bytes, not the declared type. */
export function decodeImage(data: unknown) {
  const base64 = typeof data === 'string' ? data.match(/^data:image\/[a-z]+;base64,(.+)$/)?.[1] : undefined;
  const bytes = Buffer.from(base64 ?? '', 'base64');
  const ext = signatures.find(([, sig]) => sig.every((v, i) => bytes[i] === v))?.[0];
  if (!ext || bytes.length > 2_500_000) throw new Error('فقط عکس JPG، PNG یا WebP تا ۲.۵ مگابایت.');
  return { bytes, ext };
}
