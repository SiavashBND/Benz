import Link from 'next/link';

export default function NotFound() {
  return (
    <p className="empty">
      این صفحه پیدا نشد. <Link href="/">بازگشت به محصولات</Link>
    </p>
  );
}
