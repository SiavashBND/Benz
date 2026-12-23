export const fa = (n: number) => n.toLocaleString('fa-IR');
export const price = (n: number | null) => (n === null ? 'تماس بگیرید' : `${fa(n)} تومان`);
