import { parse } from 'csv-parse/sync';
import { createHash } from 'node:crypto';
import { normalize, Product } from './products';

export type ImportedProduct = Product & { imageUrl: string | null };

/** Column names of the WooCommerce product export (English and Persian). */
const columns = {
  id: ['id', 'شناسه'],
  code: ['sku', 'شناسه محصول', 'کد', 'code'],
  name: ['name', 'نام'],
  category: ['categories', 'دسته ها', 'دسته‌ها', 'category'],
  price: ['regular price', 'قیمت اصلی', 'price'],
  sale: ['sale price', 'قیمت فروش فوق العاده'],
  stock: ['in stock?', 'در انبار؟', 'stock'],
  images: ['images', 'تصاویر', 'image'],
  tags: ['tags', 'برچسب ها', 'برچسب‌ها'],
  description: ['short description', 'توضیح کوتاه', 'description', 'توضیحات'],
  published: ['published', 'منتشر شده'],
};

const stripHtml = (s: string) =>
  s.replace(/\\n/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const toNumber = (s: string) => {
  const n = Number(normalize(s).replace(/[,٬\s]/g, ''));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

export function parseCsv(input: string): ImportedProduct[] {
  const rows: Record<string, string>[] = parse(input, {
    bom: true,
    columns: (header: string[]) => header.map((h) => normalize(h)),
    skip_empty_lines: true,
    relax_column_count: true,
  });
  const get = (row: Record<string, string>, key: keyof typeof columns) => {
    for (const name of columns[key]) {
      const value = row[normalize(name)];
      if (value) return value;
    }
    return '';
  };
  return rows
    .filter((r) => get(r, 'name') && !['0', '-1'].includes(get(r, 'published')))
    .map((r) => {
      const name = stripHtml(get(r, 'name'));
      const code = get(r, 'code').trim();
      const stock = normalize(get(r, 'stock'));
      const rawId = get(r, 'id') || createHash('sha1').update(code + name).digest('hex').slice(0, 10);
      // Chassis codes (W124, R129…) can appear in the name, categories or tags.
      const found = `${name} ${get(r, 'category')} ${get(r, 'tags')}`.toUpperCase().match(/(?<![A-Z0-9])(?:[WRSCV]\d{3}|[EFG]\d{2})(?!\d)/g);
      const category = get(r, 'category')
        .split(',')
        .map((c) => c.split('>').pop()!.trim())
        .find((c) => c && !/^([WRSCV]\d{3}|[EFG]\d{2})$/i.test(c));
      return {
        id: rawId.replace(/[^a-zA-Z0-9_-]/g, ''),
        code,
        name,
        // First category that is not a chassis code; "Parent > Child" keeps the child.
        category: category || 'سایر',
        chassis: [...new Set(found ?? [])],
        price: toNumber(get(r, 'sale')) ?? toNumber(get(r, 'price')),
        inStock: !['0', 'no', 'outofstock', 'ناموجود'].includes(stock),
        image: null,
        imageUrl: get(r, 'images').split(',')[0].trim() || null,
        description: stripHtml(get(r, 'description')),
      };
    });
}
