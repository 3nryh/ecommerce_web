import { Link } from '@tanstack/react-router';
import { Modal } from '../../components/ui/Modal';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';

export function QuickView() {
  const { quickView: p, openQuickView, notify } = useUi();
  const add = useCart((s) => s.add);
  if (!p) return null;
  const close = () => openQuickView(null);
  const share = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/products/${p.slug}`);
    notify('Link copied');
  };
  return (
    <Modal onClose={close}>
      <img src={(p.media?.images ?? [''])[0]} alt={p.title} className="aspect-square w-full rounded-lg object-cover" />
      <h2 className="mt-3 text-xl font-bold">{p.title}</h2>
      <p className="font-bold text-[#333a4a]">{formatPrice(p.priceKobo)}</p>
      <p className="my-2 text-sm text-gray-600">{p.description}</p>
      <button disabled={!p.stockCount} onClick={() => { add(p); notify('Added to cart'); }} className="mb-3 w-full rounded-lg bg-[#333a4a] py-2 text-white disabled:bg-gray-400">{p.stockCount ? 'Add to cart' : 'Out of stock'}</button>
      <div className="flex justify-between text-sm underline">
        <Link to="/products/$slug" params={{ slug: p.slug }} onClick={close}>Full details</Link>
        <button onClick={share}>Share</button>
      </div>
    </Modal>
  );
}
