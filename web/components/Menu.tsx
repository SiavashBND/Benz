'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  ['/', 'محصولات'],
  ['/about', 'درباره ما'],
  ['/terms', 'قوانین فروش'],
  ['/contact', 'تماس با ما'],
];

export default function Menu() {
  const path = usePathname();
  return (
    <nav className="menu">
      {links.map(([href, label]) => (
        <Link key={href} href={href} className={path === href ? 'on' : ''}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
