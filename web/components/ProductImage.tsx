import categories from '../../api/data/categories.json';
import type { Product } from '@/lib/api';
import Icon from './Icon';

export default function ProductImage({ product }: { product: Product }) {
  return (
    <div className="thumb">
      {product.image ? (
        <img src={product.image} alt={product.name} loading="lazy" />
      ) : (
        <Icon d={categories.find((c) => c.name === product.category)?.icon} />
      )}
    </div>
  );
}
