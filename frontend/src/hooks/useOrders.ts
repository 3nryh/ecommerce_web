import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';

export type Shipping = { fullName: string; phone: string; line: string; city: string; state: string };

async function fail(res: { json: () => Promise<unknown> }): Promise<never> {
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  throw new Error(typeof body?.error === 'string' ? body.error : 'Something went wrong');
}

export const useCheckout = () =>
  useMutation({
    mutationFn: async (json: {
      orderId?: string;
      items?: { productId: string; quantity: number }[];
      shipping?: Shipping;
      note?: string;
    }) => {
      let orderId: string;
      if (json.orderId) {
        orderId = json.orderId;
      } else {
        const orderRes = await api.orders.$post({ json: { items: json.items!, shipping: json.shipping!, note: json.note } });
        if (!orderRes.ok) return fail(orderRes);
        const order = await orderRes.json();
        orderId = order.id;
      }
      const payRes = await api.payments.$post({ json: { orderId } });
      if (!payRes.ok) return fail(payRes);
      return payRes.json();
    },
    onSuccess: ({ url }) => window.location.assign(url),
  });

export const useVerifyPayment = () =>
  useMutation({
    mutationFn: async (reference: string) => {
      const res = await api.payments[':reference'].verify.$post({ param: { reference } });
      if (!res.ok) return fail(res);
      return res.json();
    },
  });
