const fallback = 'M32 8 52 20v24L32 56 12 44V20ZM12 20l20 12 20-12M32 32v24';

export default function Icon({ d }: { d?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d={d || fallback} />
    </svg>
  );
}
