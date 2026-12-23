import '@fontsource-variable/vazirmatn';
import './globals.css';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CartLink } from '@/components/cart';

export const metadata = { title: 'یدک‌استار | فروشگاه قطعات یدکی', description: 'جستجوی قطعه با نام یا کد فنی' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <header>
          <div className="wrap bar">
            <Link href="/" className="logo">
              یدک&zwnj;<span>استار</span>
            </Link>
            <CartLink />
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap">یدک‌استار · فروشگاه قطعات یدکی</footer>
      </body>
    </html>
  );
}
