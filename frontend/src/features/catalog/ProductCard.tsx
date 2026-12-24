import { Link } from '@tanstack/react-router';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';

export const ProductCard = ({ product }: { product: Product }) => (
  <Link to="/products/$slug" params={{ slug: product.slug }} className="group block">
    <img
      src={product.images[0]}
      alt={product.name}
      className="aspect-square w-full rounded-lg bg-gray-100 object-cover group-hover:opacity-90"
    />
    <p className="mt-2 text-xs uppercase text-gray-500">{product.brand}</p>
    <p className="font-medium">{product.name}</p>
    <p className="font-bold text-blue-600">{formatPrice(product.priceKobo)}</p>
  </Link>
);
