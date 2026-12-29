import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { Spinner } from '../../components/ui/Spinner';
import { useMe } from '../../hooks/useMe';
import { useCheckout, type Shipping } from '../../hooks/useOrders';
import { useProfile, useRefresh } from '../../hooks/useProfile';
import { useProduct } from '../../hooks/useProducts';
import { formatPrice } from '../../lib/format';
import { cartTotal, useCart } from '../../store/cart';
import { api } from '../../lib/api';

const STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];

type Addr = { id: string; label?: string; fullName: string; phone: string; line: string; city: string; state: string; isDefault: boolean };

export function CheckoutForm() {
  const params = new URLSearchParams(window.location.search);
  const buyNow = params.get('mode') === 'buy_now';
  const productId = params.get('productId');
  const qtyParam = Number(params.get('qty') ?? '1');
  const orderId = params.get('orderId');

  const { data: me, isLoading } = useMe();
  const cartItems = useCart((s) => s.items);
  const productRes = useProduct(buyNow && productId ? productId : '');
  const singleProduct = buyNow ? productRes.data?.product : null;

  const checkout = useCheckout();
  const profile = useProfile(!!me);
  const refresh = useRefresh();
  const addresses: Addr[] = (profile.data?.addresses ?? []) as Addr[];

  const [existingOrder, setExistingOrder] = useState<{
    id: string;
    status: string;
    totalKobo: number;
    shipping: Shipping | null;
    items: { productId: string; title: string; unitPriceKobo: number; quantity: number }[];
  } | null>(null);
  const [orderLoading, setOrderLoading] = useState(false);

  useEffect(() => {
    if (!orderId || !me) return;
    (async () => {
      setOrderLoading(true);
      try {
        const res = await api.orders[':id'].$get({ param: { id: orderId } });
        if (res.ok) {
          const data = await res.json();
          setExistingOrder({
            id: data.order.id,
            status: data.order.status,
            totalKobo: data.order.totalKobo,
            shipping: (data.order.shipping as Shipping | null) ?? null,
            items: (data.items ?? []).map((i: { productId: string; title: string; unitPriceKobo: number; quantity: number }) => i),
          });
        } else {
          setExistingOrder(null);
        }
      } catch {
        setExistingOrder(null);
      } finally { setOrderLoading(false); }
    })();
  }, [orderId, me]);

  const items = existingOrder
    ? existingOrder.items.map((i) => ({ id: i.productId, title: i.title, priceKobo: i.unitPriceKobo, stockCount: 10, image: '', quantity: i.quantity }))
    : buyNow && singleProduct
      ? [{ id: singleProduct.id, title: singleProduct.title, priceKobo: singleProduct.priceKobo, stockCount: singleProduct.stockCount ?? 10, image: singleProduct.media?.images?.[0] ?? '', quantity: qtyParam }]
      : cartItems;
  const [selectedAddr, setSelectedAddr] = useState<string | null>(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null);
  const [showAdd, setShowAdd] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: 'Home', fullName: '', phone: '', line: '', city: '', state: 'Lagos', note: '' });
  const [savingAddr, setSavingAddr] = useState(false);

  if (isLoading || profile.isLoading || (buyNow && productRes.isLoading) || orderLoading) return <Spinner />;
  if (buyNow && productRes.isError) return <p className="py-16 text-center text-red-600">Product not found. <Link to="/products" className="underline">Back to catalog</Link></p>;
  if (buyNow && singleProduct && (singleProduct.stockCount ?? 0) <= 0) return <p className="py-16 text-center text-red-600">This product is out of stock. <Link to="/products" className="underline">Back to catalog</Link></p>;
  if (!items.length && !existingOrder) return <p className="py-16 text-center">Your cart is empty.</p>;
  if (!me) return <p className="py-16 text-center">Please <Link to="/login" className="underline">log in</Link> to check out.</p>;

  const activeAddr = addresses.find((a) => a.id === selectedAddr) ?? null;
  const canPay = !!existingOrder || !!activeAddr;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (existingOrder) {
      checkout.mutate({ orderId: existingOrder.id });
      return;
    }
    if (!activeAddr) return;
    // Remember buy_now mode for PaymentResult
    if (buyNow) localStorage.setItem('hb_buy_now', '1');
    else localStorage.removeItem('hb_buy_now');
    checkout.mutate({
      items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
      shipping: { fullName: activeAddr.fullName, phone: activeAddr.phone, line: activeAddr.line, city: activeAddr.city, state: activeAddr.state },
    });
  };

  const saveAddr = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await api.profile.addresses.$post({ json: { fullName: newAddr.fullName, phone: newAddr.phone, line: newAddr.line, city: newAddr.city, state: newAddr.state, isDefault: addresses.length === 0 } });
      refresh('profile');
      setShowAdd(false);
      setNewAddr({ label: 'Home', fullName: '', phone: '', line: '', city: '', state: 'Lagos', note: '' });
    } finally { setSavingAddr(false); }
  };

  const total = existingOrder ? existingOrder.totalKobo : cartTotal(items);

  return (
    <div>
      <section className="bg-[#0b1320] py-10 w-full">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">SECURE CHECKOUT</p>
          <h1 className="mt-1 text-3xl font-black text-white">Complete Your Order</h1>
        </div>
      </section>
      <div className="max-w-6xl mx-auto py-10 px-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {existingOrder ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0b1320] mb-4">Delivery Address</h2>
              {existingOrder.shipping ? (
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="font-bold text-[#0b1320]">{existingOrder.shipping.fullName}</p>
                  <p className="text-sm text-slate-600">{existingOrder.shipping.phone}</p>
                  <p className="text-sm text-slate-600">{existingOrder.shipping.line}, {existingOrder.shipping.city}, {existingOrder.shipping.state}</p>
                  <p className="mt-2 text-xs text-slate-500">Address already saved on this order — cannot be changed.</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No address on file for this order.</p>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0b1320] mb-4">Billing & Delivery Address</h2>
              {addresses.length > 0 && (
                <div className="space-y-3 mb-4">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => setSelectedAddr(a.id)}
                      className={`border-2 rounded-2xl p-4 cursor-pointer ${selectedAddr === a.id ? 'border-[#e5b93b] bg-amber-50/20' : 'border-slate-200'}`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-[#0b1320]">{a.label || 'Address'} {a.isDefault && <span className="ml-2 text-xs text-[#b47d11]">Default</span>}</p>
                        {selectedAddr === a.id && <span className="text-[#e5b93b] font-bold">✓</span>}
                      </div>
                      <p className="text-sm text-slate-600">{a.fullName} · {a.phone}</p>
                      <p className="text-sm text-slate-600">{a.line}, {a.city}, {a.state}</p>
                    </div>
                  ))}
                </div>
              )}
              {!showAdd ? (
                <button onClick={() => setShowAdd(true)} className="text-sm font-bold text-[#b47d11] hover:text-[#0b1320]">+ Add & Save New Address</button>
              ) : (
                <form onSubmit={saveAddr} className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <input placeholder="Label" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="rounded-xl border border-slate-200 p-2" />
                    <input placeholder="Full Name" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="rounded-xl border border-slate-200 p-2" required />
                    <input placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="rounded-xl border border-slate-200 p-2" required />
                    <input placeholder="Street Address" value={newAddr.line} onChange={(e) => setNewAddr({ ...newAddr, line: e.target.value })} className="rounded-xl border border-slate-200 p-2" required />
                    <input placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="rounded-xl border border-slate-200 p-2" required />
                    <select value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="rounded-xl border border-slate-200 p-2">
                      {STATES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <button disabled={savingAddr} className="rounded-xl bg-[#e5b93b] px-6 py-2 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50">
                    {savingAddr ? 'Saving…' : 'Save Billing Address'}
                  </button>
                </form>
              )}
              {addresses.length === 0 && !showAdd && (
                <p className="text-sm text-slate-600">No saved addresses. Add one to unlock payment.</p>
              )}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Payment Method</h2>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked readOnly />
                <span className="text-sm font-semibold text-[#0b1320]">Paystack Online Payment (Card, Bank Transfer, USSD)</span>
              </label>
            </div>
            <p className="mt-3 text-xs text-slate-500">Optional: save a debit card in your Profile for quick reference.</p>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm sticky top-24">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {items.map((i) => (
                <div key={i.id} className="flex items-center gap-3">
                  <img src={i.image} alt={i.title} className="w-12 h-12 rounded-lg object-cover" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#0b1320]">{i.title}</p>
                    <p className="text-xs text-slate-500">Qty {i.quantity}</p>
                  </div>
                  <p className="text-sm font-bold text-[#0b1320]">{formatPrice(i.priceKobo * i.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-600">Subtotal</span><span className="font-bold">{formatPrice(total)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Delivery Fee</span><span className="font-bold">{formatPrice(0)}</span></div>
              <div className="flex justify-between text-lg"><span className="font-extrabold text-[#0b1320]">Total</span><span className="font-extrabold text-[#0b1320]">{formatPrice(total)}</span></div>
            </div>
            <button
              disabled={!canPay || checkout.isPending}
              onClick={() => { const form = document.querySelector('form'); if (form) (form as HTMLFormElement).requestSubmit(); }}
              className="mt-4 w-full py-3.5 rounded-xl bg-[#e5b93b] hover:bg-[#d4a72c] text-[#0b1320] font-extrabold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checkout.isPending ? 'Processing…' : `PAY NOW (${formatPrice(total)})`}
            </button>
            {!canPay && <p className="mt-2 text-xs text-slate-500 text-center">Please select or save a billing address to unlock payment</p>}
            <p role="alert" className="text-sm text-red-600 mt-2">{checkout.error?.message}</p>
          </div>
        </div>
      </div>
      <form onSubmit={submit} className="hidden" />
    </div>
  );
}