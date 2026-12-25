import { Link } from '@tanstack/react-router';
import { Badge } from '../../components/ui/Badge';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useUi } from '../../store/ui';

export function ProductCard({ product }: { product: Product }) {
  const openQuickView = useUi((s) => s.openQuickView);
  return (
    <div>
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
        <img src={(product.media?.images ?? [''])[0]} alt={product.title} className="aspect-square w-full rounded-lg bg-[#edeae4] object-cover hover:opacity-90" />
        <p className="mt-2 flex justify-between text-xs uppercase text-gray-500">
          {product.brand} {(product.tags ?? [])[0] && <Badge text={(product.tags ?? [])[0]} />}
        </p>
        <p className="font-medium">{product.title}</p>
        <p className="font-bold text-[#333a4a]">{formatPrice(product.priceKobo)}</p>
      </Link>
      <button onClick={() => openQuickView(product)} className="text-xs underline">Quick view</button>
    </div>
  );
}
