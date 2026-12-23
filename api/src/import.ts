import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { parseCsv } from './csv';
import { DATA_DIR, Product } from './products';

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Usage: npm run import -- /path/to/products.csv');
  // npm runs workspace scripts inside api/, so resolve against where the user typed the command.
  const rows = parseCsv(readFileSync(resolve(process.env.INIT_CWD ?? process.cwd(), file), 'utf8'));
  if (!rows.length) throw new Error('No products found in this CSV.');

  const imageDir = join(DATA_DIR, 'images');
  mkdirSync(imageDir, { recursive: true });
  const products: Product[] = [];
  let failed = 0;

  for (const { imageUrl, ...product } of rows) {
    if (imageUrl && /^https?:\/\//.test(imageUrl)) {
      try {
        const res = await fetch(imageUrl, { signal: AbortSignal.timeout(20_000) });
        const type = res.headers.get('content-type') ?? '';
        if (!res.ok || !type.startsWith('image/')) throw new Error(String(res.status));
        const ext = extname(new URL(imageUrl).pathname).toLowerCase();
        const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
        const name = `${product.id}${safeExt}`;
        writeFileSync(join(imageDir, name), Buffer.from(await res.arrayBuffer()));
        product.image = `/images/${name}`;
      } catch {
        failed++;
      }
    }
    products.push(product);
  }

  writeFileSync(join(DATA_DIR, 'products.json'), JSON.stringify(products, null, 2));
  console.log(`Imported ${products.length} products, ${failed} images failed.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
