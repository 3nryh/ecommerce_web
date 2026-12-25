import { Link } from '@tanstack/react-router';
import { Modal } from '../../components/ui/Modal';
import { formatPrice } from '../../lib/format';
import { cartTotal, useCart } from '../../store/cart';
import { useUi } from '../../store/ui';

export function CartDrawer() {
  const { cartOpen, setCartOpen } = useUi();
  const { items, setQuantity } = useCart();
  if (!cartOpen) return null;
  const close = () => setCartOpen(false);
  return (
    <Modal onClose={close}>
      <h2 className="mb-4 text-xl font-bold">Your cart</h2>
      {!items.length && <p className="py-8 text-center text-gray-500">Your cart is empty.</p>}
      {items.map((i) => (
        <div key={i.id} className="mb-3 flex items-center gap-3">
          <img src={i.image} alt="" className="h-16 w-16 rounded object-cover" />
          <div className="flex-1">
            <p className="font-medium">{i.title}</p>
            <p className="text-sm">{formatPrice(i.priceKobo)}</p>
          </div>
          <button aria-label="Decrease" onClick={() => setQuantity(i.id, i.quantity - 1)} className="px-2 text-xl">−</button>
          <span>{i.quantity}</span>
          <button aria-label="Increase" onClick={() => setQuantity(i.id, i.quantity + 1)} className="px-2 text-xl">+</button>
        </div>
      ))}
      {items.length > 0 && (
        <>
          <p className="my-4 flex justify-between font-bold">Total <span>{formatPrice(cartTotal(items))}</span></p>
          <Link to="/checkout" onClick={close} className="block rounded-lg bg-[#333a4a] py-3 text-center font-semibold text-white">Checkout</Link>
        </>
      )}
    </Modal>
  );
}
