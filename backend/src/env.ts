import { z } from 'zod';

export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().url(),
    SECRETS_KEY: z.string().min(32),
    PORT: z.coerce.number().default(3000),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.string().url().default('http://localhost:3000'),
    FRONTEND_URL: z.string().url().default('http://localhost:5173'),
    MAILJET_API_KEY: z.string().optional(),
    MAILJET_SECRET_KEY: z.string().optional(),
    MAILJET_FROM_EMAIL: z.string().email().optional(),
    MAILJET_FROM_NAME: z.string().default('HBstudio'),
    ADMIN_EMAIL: z.string().optional(),
    PAYMENT_PROVIDER: z.enum(['mock', 'paystack']).default('mock'),
    PAYSTACK_SECRET_KEY: z.string().optional(),
    ALLOW_MOCK_PAYMENTS: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  })
  .refine((e) => e.PAYMENT_PROVIDER !== 'paystack' || e.PAYSTACK_SECRET_KEY, {
    message: 'PAYSTACK_SECRET_KEY is required for paystack',
  })
  .refine((e) => e.NODE_ENV !== 'production' || (e.PAYMENT_PROVIDER !== 'mock' || e.ALLOW_MOCK_PAYMENTS), {
    message: 'Mock payments require ALLOW_MOCK_PAYMENTS=true in production',
  })
  .parse(process.env);