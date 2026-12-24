import { env } from '../../env';
import type { PaymentProvider } from './provider';

export const mockProvider: PaymentProvider = {
  name: 'mock',
  initialize: async ({ reference }) => `${env.FRONTEND_URL}/checkout/mock?reference=${reference}`,
  verify: async (_reference, expectedKobo) => ({ status: 'succeeded', amountKobo: expectedKobo }),
};
