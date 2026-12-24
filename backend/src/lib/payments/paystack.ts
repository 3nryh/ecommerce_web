import { env } from '../../env';
import { AppError } from '../errors';
import type { PaymentProvider } from './provider';

async function call(path: string, body?: object) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json()) as { status: boolean; data: Record<string, unknown> };
  if (!res.ok || !json.status) throw new AppError('Payment service error, please try again');
  return json.data;
}

export const paystackProvider: PaymentProvider = {
  name: 'paystack',
  async initialize({ reference, email, amountKobo }) {
    const data = await call('/transaction/initialize', {
      reference,
      email,
      amount: amountKobo,
      currency: 'NGN',
      callback_url: `${env.FRONTEND_URL}/checkout/result`,
    });
    return String(data.authorization_url);
  },
  async verify(reference) {
    const data = await call(`/transaction/verify/${encodeURIComponent(reference)}`);
    const status =
      data.status === 'success' && data.currency === 'NGN'
        ? 'succeeded'
        : data.status === 'failed'
          ? 'failed'
          : 'pending';
    return { status, amountKobo: Number(data.amount) };
  },
};
