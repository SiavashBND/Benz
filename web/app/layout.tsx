import '@fontsource-variable/vazirmatn';
import './globals.css';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CartLink } from '@/components/cart';
import Logo from '@/components/Logo';
import Menu from '@/components/Menu';

export const metadata = { title: 'یدک‌استار | فروشگاه قطعات یدکی', description: 'جستجوی قطعه با نام یا کد فنی' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <header>
          <div className="wrap bar">
            <Link href="/" className="logo">
              <Logo />
              <b>
                یدک&zwnj;<span>استار</span>
              </b>
            </Link>
            <Menu />
            <CartLink />
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap">یدک‌استار · قطعات یدکی بنز و BMW</footer>
      </body>
    </html>
  );
}
