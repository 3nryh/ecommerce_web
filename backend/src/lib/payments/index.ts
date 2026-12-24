import { env } from '../../env';
import { mockProvider } from './mock';
import { paystackProvider } from './paystack';

export const payments = env.PAYMENT_PROVIDER === 'paystack' ? paystackProvider : mockProvider;
