export type Verification = { status: 'succeeded' | 'failed' | 'pending'; amountKobo: number };

export interface PaymentProvider {
  name: 'mock' | 'paystack';
  initialize(input: { reference: string; email: string; amountKobo: number }): Promise<string>;
  verify(reference: string, expectedKobo: number): Promise<Verification>;
}
