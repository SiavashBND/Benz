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

const API = process.env.API_URL ?? 'http://localhost:4000';

export async function api<T>(path: string): Promise<T | null> {
  const res = await fetch(API + path, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

export interface Category {
  name: string;
  icon: string;
  total: number;
}

export interface Chassis {
  code: string;
  model: string;
  years: string;
  brand: 'benz' | 'bmw';
}
