import { Link } from '@tanstack/react-router';
import { Modal } from '../../components/ui/Modal';
import { formatPrice } from '../../lib/format';
import { useUi } from '../../store/ui';

export function QuickView() {
  const { quickView: p, openQuickView, notify } = useUi();
  if (!p) return null;
  const close = () => openQuickView(null);
  const share = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/products/${p.slug}`);
    notify('Link copied');
  };
  return (
    <Modal onClose={close}>
      <img src={p.images[0]} alt={p.name} className="aspect-square w-full rounded-lg object-cover" />
      <h2 className="mt-3 text-xl font-bold">{p.name}</h2>
      <p className="font-bold text-[#333a4a]">{formatPrice(p.priceKobo)}</p>
      <p className="my-2 text-sm text-gray-600">{p.description}</p>
      <div className="flex justify-between text-sm underline">
        <Link to="/products/$slug" params={{ slug: p.slug }} onClick={close}>Full details</Link>
        <button onClick={share}>Share</button>
      </div>
    </Modal>
  );
}
