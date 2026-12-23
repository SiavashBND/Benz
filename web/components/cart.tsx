'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { fa } from '@/lib/format';

export type Line = { id: string; name: string; code: string; price: number | null; qty: number };

const KEY = 'cart';
const EMPTY: Line[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let lines: Line[] = EMPTY;

function read(): Line[] {
  const next = localStorage.getItem(KEY);
  if (next !== raw) {
    raw = next;
    try {
      lines = next ? JSON.parse(next) : EMPTY;
    } catch {
      lines = EMPTY;
    }
  }
  return lines;
}

export function setCart(next: Line[]) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function useCart() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      window.addEventListener('storage', l);
      return () => {
        listeners.delete(l);
        window.removeEventListener('storage', l);
      };
    },
    read,
    () => EMPTY,
  );
}

export function AddButton({ item, disabled }: { item: Omit<Line, 'qty'>; disabled?: boolean }) {
  const cart = useCart();
  const qty = cart.find((l) => l.id === item.id)?.qty ?? 0;
  const add = () =>
    setCart(
      qty
        ? cart.map((l) => (l.id === item.id ? { ...l, qty: qty + 1 } : l))
        : [...cart, { ...item, qty: 1 }],
    );
  return (
    <button className="btn" onClick={add} disabled={disabled}>
      {disabled ? 'ناموجود' : qty ? `در سبد: ${fa(qty)} ＋` : 'افزودن به سبد'}
    </button>
  );
}

export function CartLink() {
  const count = useCart().reduce((s, l) => s + l.qty, 0);
  return (
    <Link href="/cart" className="cart-link">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4h2l2.5 11h10L20 7H6M9 20h.1M17 20h.1" />
      </svg>
      <span>سبد خرید</span> <b>{fa(count)}</b>
    </Link>
  );
}
