import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  chassis: string[];
  price: number | null;
  inStock: boolean;
  image: string | null;
  description: string;
}

export const DATA_DIR = join(__dirname, '..', 'data');

const digits = '۰۱۲۳۴۵۶۷۸۹';
const arabicDigits = '٠١٢٣٤٥٦٧٨٩';

/** Makes Persian/Arabic input comparable: digits, ي/ك, spacing and case. */
export function normalize(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(digits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .toLowerCase()
    .trim();
}

const compact = (s: string) => normalize(s).replace(/[\s\-._/]/g, '');

export function search(all: Product[], q = '', category = '', page = 1, size = 12, chassis = '', brandCodes?: string[]) {
  const words = normalize(q).split(/\s+/).filter(Boolean);
  const code = compact(q);
  const found = all.filter((p) => {
    if (category && p.category !== category) return false;
    if (chassis && !p.chassis?.includes(chassis)) return false;
    if (brandCodes && !p.chassis?.some((c) => brandCodes.includes(c))) return false;
    if (!words.length) return true;
    const text = normalize(`${p.name} ${p.category}`);
    return words.every((w) => text.includes(w)) || (!!code && compact(p.code).includes(code));
  });
  const pages = Math.max(1, Math.ceil(found.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return {
    items: found.slice((current - 1) * size, current * size),
    total: found.length,
    page: current,
    pages,
  };
}

export const readData = <T>(name: string): T => JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8'));

let cache: { file: string; mtime: number; items: Product[] } | null = null;

/** Imported data (products.json) wins over the bundled sample. */
export function loadProducts(): Product[] {
  const imported = join(DATA_DIR, 'products.json');
  const file = existsSync(imported) ? imported : join(DATA_DIR, 'sample.json');
  const mtime = statSync(file).mtimeMs;
  if (cache?.file !== file || cache.mtime !== mtime) {
    cache = { file, mtime, items: JSON.parse(readFileSync(file, 'utf8')) };
  }
  return cache.items;
}

/** Edits go to products.json, which then replaces the bundled sample. */
export function saveProducts(items: Product[]) {
  const file = join(DATA_DIR, 'products.json');
  writeFileSync(`${file}.tmp`, JSON.stringify(items, null, 2));
  renameSync(`${file}.tmp`, file);
  cache = null;
}
