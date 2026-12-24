import { useParams } from '@tanstack/react-router';
import { Spinner } from '../../components/ui/Spinner';
import { Gallery } from '../../features/catalog/Gallery';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useProduct } from '../../hooks/useProducts';
import { formatPrice } from '../../lib/format';

export function ProductDetail() {
  const { slug } = useParams({ strict: false });
  const { data, error } = useProduct(slug!);
  if (error) return <p>{error.message}</p>;
  if (!data) return <Spinner />;
  const { product, related } = data;
  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <Gallery key={product.id} images={product.images} videos={product.videos} name={product.name} />
        <div>
          <p className="uppercase text-gray-500">{product.brand}</p>
          <h1 className="my-2 text-3xl font-bold">{product.name}</h1>
          <p className="mb-4 text-2xl font-bold text-blue-600">
            {formatPrice(product.priceKobo)}
            {product.originalPriceKobo && (
              <s className="ml-3 text-lg text-gray-400">{formatPrice(product.originalPriceKobo)}</s>
            )}
          </p>
          <p className="mb-4 text-gray-600">{product.description}</p>
          <p className="text-sm">{product.stock > 0 ? 'In stock' : 'Out of stock'}</p>
        </div>
      </div>
      {related.length > 0 && (
        <>
          <h2 className="mb-4 mt-10 text-xl font-bold">More from {product.brand}</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </>
      )}
    </>
  );
}
