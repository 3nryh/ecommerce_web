import { useEffect, useRef } from 'react';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { useVerifyPayment } from '../../hooks/useOrders';
import { useCart } from '../../store/cart';

export function PaymentResult() {
  const reference = new URLSearchParams(window.location.search).get('reference');
  const clear = useCart((s) => s.clear);
  const { mutate, data, error, isPending } = useVerifyPayment();
  const started = useRef(false);
  const check = () => reference && mutate(reference, { onSuccess: (r) => {
    if (r.status === 'succeeded') {
      const isBuyNow = localStorage.getItem('hb_buy_now') === '1';
      if (!isBuyNow) clear();
      localStorage.removeItem('hb_buy_now');
    }
  } });

  useEffect(() => {
    if (!started.current) check();
    started.current = true;
  });

  if (!reference) return <p className="py-16 text-center">No payment to check.</p>;
  if (isPending) return <Spinner />;
  return (
    <div className="mx-auto max-w-sm space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">
        {data?.status === 'succeeded' ? 'Payment received' : data?.status === 'failed' ? 'Payment failed' : 'Payment not confirmed yet'}
      </h1>
      {data?.status === 'succeeded' ? (
        <p>Order {data.orderId.slice(0, 8)}. Your receipt is on its way.</p>
      ) : (
        <>
          <p>{error?.message}</p>
          <Button onClick={check}>Check again</Button>
        </>
      )}
    </div>
  );
}
