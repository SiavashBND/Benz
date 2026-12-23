import 'reflect-metadata';
import { Controller, Get, Module, NotFoundException, Param, Query } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { DATA_DIR, loadProducts, search } from './products';

const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 100) : '');

@Controller()
class ProductsController {
  @Get('products')
  list(@Query('q') q?: unknown, @Query('category') category?: unknown, @Query('page') page?: unknown) {
    return search(loadProducts(), text(q), text(category), Number(page));
  }

  @Get('products/:id')
  one(@Param('id') id: string) {
    const product = loadProducts().find((p) => p.id === id);
    if (!product) throw new NotFoundException();
    return product;
  }

  @Get('categories')
  categories() {
    const count = new Map<string, number>();
    for (const p of loadProducts()) count.set(p.category, (count.get(p.category) ?? 0) + 1);
    return [...count].map(([name, total]) => ({ name, total }));
  }
}

@Module({ controllers: [ProductsController] })
class AppModule {}

async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets(join(DATA_DIR, 'images'), { prefix: '/images/' });
  await app.listen(Number(process.env.PORT) || 4000);
}
main();
