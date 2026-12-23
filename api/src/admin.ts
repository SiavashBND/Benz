import {
  BadRequestException, Body, CanActivate, Controller, ExecutionContext, Get, HttpException, Injectable,
  NotFoundException, Param, Post, Put, Req, Res, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bulkPrice, decodeImage, patchProduct } from './catalog';
import { readOrders, writeOrders } from './orders';
import { DATA_DIR, loadProducts, Product, readData, saveProducts } from './products';
import { stats } from './stats';

export const adminPassword = process.env.ADMIN_PASSWORD || randomBytes(6).toString('base64url');

const sessions = new Set<string>();
const failures: number[] = [];
const hash = (s: string) => createHash('sha256').update(s).digest();
const session = (req: Request) => req.headers.cookie?.match(/(?:^|; )admin=([a-f0-9]{64})/)?.[1] ?? '';
const cookie = (value: string, age: number) => `admin=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;

@Injectable()
class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (!sessions.has(session(context.switchToHttp().getRequest()))) throw new UnauthorizedException();
    return true;
  }
}

function attempt<T>(run: () => T): T {
  try {
    return run();
  } catch (e) {
    if (e instanceof HttpException) throw e;
    throw new BadRequestException((e as Error).message);
  }
}

function update(id: string, change: (p: Product) => Product) {
  const products = loadProducts();
  const index = products.findIndex((p) => p.id === id);
  if (index < 0) throw new NotFoundException();
  const next = change(products[index]);
  saveProducts(products.map((p, i) => (i === index ? next : p)));
  return next;
}

@Controller('admin')
export class AdminController {
  @Post('login')
  login(@Body() body: { password?: unknown }, @Res({ passthrough: true }) res: Response) {
    // At most 10 wrong passwords per 15 minutes.
    while (failures.length && failures[0] < Date.now() - 15 * 60_000) failures.shift();
    if (failures.length >= 10) throw new HttpException('تلاش زیاد؛ کمی بعد دوباره امتحان کنید.', 429);
    if (!timingSafeEqual(hash(String(body?.password ?? '')), hash(adminPassword))) {
      failures.push(Date.now());
      throw new UnauthorizedException('رمز درست نیست.');
    }
    const token = randomBytes(32).toString('hex');
    sessions.add(token);
    res.setHeader('set-cookie', cookie(token, 12 * 3600));
    return { ok: true };
  }

  @Post('logout')
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    sessions.delete(session(req));
    res.setHeader('set-cookie', cookie('', 0));
    return { ok: true };
  }

  @Get('overview')
  @UseGuards(AdminGuard)
  overview() {
    const orders = readOrders();
    const products = loadProducts();
    return {
      stats: stats(orders, products),
      orders: orders.slice().reverse(),
      products,
      payment: readData('payment.json'),
      categories: readData<{ name: string }[]>('categories.json').map((c) => c.name),
      chassis: readData('chassis.json'),
    };
  }

  @Put('orders/:id')
  @UseGuards(AdminGuard)
  order(@Param('id') id: string, @Body() body: { status?: unknown }) {
    const orders = readOrders();
    const order = orders.find((o) => o.id === id);
    if (!order) throw new NotFoundException();
    if (body?.status !== 'paid' && body?.status !== 'rejected') throw new BadRequestException();
    order.status = body.status;
    writeOrders(orders);
    return order;
  }

  @Post('products')
  @UseGuards(AdminGuard)
  create(@Body() body: unknown) {
    return attempt(() => {
      const empty: Product = {
        id: randomBytes(6).toString('hex'), code: '', name: '', category: '', chassis: [],
        price: null, inStock: true, image: null, description: '',
      };
      const product = patchProduct(empty, body);
      saveProducts([product, ...loadProducts()]);
      return product;
    });
  }

  @Put('products/:id')
  @UseGuards(AdminGuard)
  edit(@Param('id') id: string, @Body() body: unknown) {
    return attempt(() => update(id, (p) => patchProduct(p, body)));
  }

  @Post('products/:id/image')
  @UseGuards(AdminGuard)
  image(@Param('id') id: string, @Body() body: { data?: unknown }) {
    return attempt(() =>
      update(id, (p) => {
        const { bytes, ext } = decodeImage(body?.data);
        const name = `${p.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}.${ext}`;
        mkdirSync(join(DATA_DIR, 'images'), { recursive: true });
        writeFileSync(join(DATA_DIR, 'images', name), bytes);
        return { ...p, image: `/images/${name}` };
      }),
    );
  }

  @Post('bulk-price')
  @UseGuards(AdminGuard)
  bulk(@Body() body: { percent?: unknown; category?: unknown }) {
    return attempt(() => {
      const { items, changed } = bulkPrice(loadProducts(), body?.percent, (p) => !body?.category || p.category === body.category);
      saveProducts(items);
      return { changed };
    });
  }

  @Put('payment')
  @UseGuards(AdminGuard)
  payment(@Body() body: Record<string, unknown>) {
    const value = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 60) : '');
    const payment = { cardNumber: value(body?.cardNumber), holder: value(body?.holder), bank: value(body?.bank) };
    writeFileSync(join(DATA_DIR, 'payment.json'), JSON.stringify(payment, null, 1));
    return payment;
  }
}
