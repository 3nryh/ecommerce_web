import { useEffect } from 'react';
import { useParams } from '@tanstack/react-router';
import { Spinner } from '../../components/ui/Spinner';
import { Gallery } from '../../features/catalog/Gallery';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useMe } from '../../hooks/useMe';
import { useRefresh } from '../../hooks/useProfile';
import { useWishlist } from '../../hooks/useWishlist';
import { api } from '../../lib/api';
import { useProduct } from '../../hooks/useProducts';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';

export function ProductDetail() {
  const { slug } = useParams({ strict: false });
  const { data, error } = useProduct(slug!);
  const add = useCart((s) => s.add);
  const openCart = useUi((s) => s.setCartOpen);
  const { data: me } = useMe();
  const { data: wishes } = useWishlist(!!me);
  const refresh = useRefresh();
  const productId = data?.product.id;
  const userId = me?.id;
  useEffect(() => {
    if (!productId || !userId) return;
    void api.profile.viewed[':productId'].$post({ param: { productId } }).then(() => refresh('viewed'));
    // record once per product and user
  }, [productId, userId]);
  if (error) return <p>{error.message}</p>;
  if (!data) return <Spinner />;
  const { product, related } = data;
  const wished = wishes?.some((w) => w.id === product.id);
  const toggleWish = async () => {
    const route = api.wishlist[':productId'];
    const param = { productId: product.id };
    await (wished ? route.$delete({ param }) : route.$put({ param }));
    await refresh('wishlist');
  };
  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <Gallery key={product.id} images={(product.media?.images ?? [])} videos={(product.media?.videos ?? [])} name={product.title} />
        <div>
          <p className="uppercase text-gray-500">{product.brand}</p>
          <h1 className="my-2 text-3xl font-bold">{product.title}</h1>
          <p className="mb-4 text-2xl font-bold text-blue-600">
            {formatPrice(product.priceKobo)}
            {product.compareAtKobo && (
              <s className="ml-3 text-lg text-gray-400">{formatPrice(product.compareAtKobo)}</s>
            )}
          </p>
          <p className="mb-4 text-gray-600">{product.description}</p>
          <p className="text-sm">{product.stockCount > 0 ? 'In stock' : 'Out of stock'}</p>
          <button disabled={!product.stockCount} onClick={() => { add(product); openCart(true); }} className="mt-4 w-full rounded-lg bg-[#333a4a] py-3 font-semibold text-white disabled:bg-gray-400">Add to cart</button>
          {me && (
            <button onClick={toggleWish} className="mt-3 text-sm underline">
              {wished ? 'Remove from wishlist' : 'Save to wishlist'}
            </button>
          )}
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
