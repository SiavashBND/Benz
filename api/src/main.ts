import 'reflect-metadata';
import { BadRequestException, Body, Controller, Get, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AdminController, adminPassword } from './admin';
import { createOrder, findOrder, publicOrder, submitReceipt } from './orders';
import { DATA_DIR, loadProducts, readData, search } from './products';

const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 100) : '');

@Controller()
class ProductsController {
  @Get('products')
  list(@Query('q') q?: unknown, @Query('category') category?: unknown, @Query('page') page?: unknown, @Query('chassis') chassis?: unknown, @Query('brand') brand?: unknown) {
    const codes = text(brand)
      ? readData<{ code: string; brand: string }[]>('chassis.json').filter((c) => c.brand === text(brand)).map((c) => c.code)
      : undefined;
    return search(loadProducts(), text(q), text(category), Number(page), 12, text(chassis), codes);
  }

  @Get('products/:id')
  one(@Param('id') id: string) {
    const product = loadProducts().find((p) => p.id === id);
    if (!product) throw new NotFoundException();
    return product;
  }

  /** The full category list, plus any extra categories found in imported data. */
  @Get('categories')
  categories() {
    const count = new Map<string, number>();
    for (const p of loadProducts()) count.set(p.category, (count.get(p.category) ?? 0) + 1);
    const known = readData<{ name: string; icon: string }[]>('categories.json');
    const extra = [...count.keys()].filter((n) => !known.some((c) => c.name === n)).map((name) => ({ name, icon: '' }));
    return [...known, ...extra].map((c) => ({ ...c, total: count.get(c.name) ?? 0 }));
  }

  @Get('chassis')
  chassis() {
    return readData('chassis.json');
  }
}

/** Turns validation errors from the order logic into HTTP 400. */
function attempt<T>(run: () => T): T {
  try {
    return run();
  } catch (e) {
    throw new BadRequestException((e as Error).message);
  }
}

@Controller('orders')
class OrdersController {
  @Post()
  create(@Body() body: unknown) {
    return attempt(() => publicOrder(createOrder(body, loadProducts())));
  }

  @Get(':id')
  one(@Param('id') id: string) {
    const order = findOrder(id);
    if (!order) throw new NotFoundException();
    return { ...publicOrder(order), payment: readData('payment.json') };
  }

  @Post(':id/receipt')
  receipt(@Param('id') id: string, @Body() body: unknown) {
    return attempt(() => publicOrder(submitReceipt(id, body)));
  }
}

@Module({ controllers: [ProductsController, OrdersController, AdminController] })
class AppModule {}

async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '4mb' }); // product photos arrive as base64
  app.useStaticAssets(join(DATA_DIR, 'images'), { prefix: '/images/' });
  await app.listen(Number(process.env.PORT) || 4000);
  if (!process.env.ADMIN_PASSWORD) console.log(`\nرمز پنل ادمین (تا خاموش‌شدن سرور): ${adminPassword}\n`);
}
main();
