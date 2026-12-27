import { Link } from '@tanstack/react-router';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { useCheckout } from '../../hooks/useOrders';
import { useMe } from '../../hooks/useMe';
import { useProduct } from '../../hooks/useProducts';
import { useProfile } from '../../hooks/useProfile';
import { formatPrice } from '../../lib/format';
import { cartTotal, useCart } from '../../store/cart';

export function CheckoutForm() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const buyNow = mode === 'buy_now';
  const productId = params.get('productId');
  const qtyParam = Number(params.get('qty') ?? '1');
  const { data: me, isLoading } = useMe();
  const cartItems = useCart((s) => s.items);
  const productRes = useProduct(buyNow && productId ? productId : '');
  const singleProduct = buyNow ? productRes.data?.product : null;
  const items = buyNow && singleProduct
    ? [{ id: singleProduct.id, title: singleProduct.title, priceKobo: singleProduct.priceKobo, stockCount: singleProduct.stockCount ?? 10, image: singleProduct.media?.images?.[0] ?? '', quantity: qtyParam }]
    : cartItems;
  const checkout = useCheckout();
  const profile = useProfile(!!me);
  const saved = profile.data?.addresses?.[0];
  if (isLoading || profile.isLoading || (buyNow && productRes.isLoading)) return <Spinner />;
  if (!items.length) return <p className="py-16 text-center">Your cart is empty.</p>;
  if (!me) {
    return <p className="py-16 text-center">Please <Link to="/login" className="underline">log in</Link> to check out. Your cart is saved.</p>;
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    checkout.mutate({
      items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
      shipping: { fullName: f.fullName, phone: f.phone, line: f.line, city: f.city, state: f.state },
      note: f.note || undefined,
    });
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4 py-6">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <Input label="Full name" name="fullName" defaultValue={saved?.fullName ?? me.name} minLength={2} />
      <Input label="Phone" name="phone" type="tel" minLength={7} defaultValue={saved?.phone} />
      <Input label="Address" name="line" defaultValue={saved?.line} minLength={2} />
      <Input label="City" name="city" defaultValue={saved?.city} minLength={2} />
      <Input label="State" name="state" defaultValue={saved?.state} minLength={2} />
      <Input label="Note (optional)" name="note" required={false} />
      <p className="flex justify-between font-bold">Total <span>{formatPrice(cartTotal(items))}</span></p>
      <p role="alert" className="text-sm text-red-600">{checkout.error?.message}</p>
      <Button disabled={checkout.isPending || checkout.isSuccess}>Pay now</Button>
    </form>
  );
}
