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
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_FROM: z.string().default('HBstudio <no-reply@example.com>'),
    ADMIN_EMAIL: z.string().optional(),
    PAYMENT_PROVIDER: z.enum(['mock', 'paystack']).default('mock'),
    PAYSTACK_SECRET_KEY: z.string().optional(),
  })
  .refine((e) => e.PAYMENT_PROVIDER !== 'paystack' || e.PAYSTACK_SECRET_KEY, {
    message: 'PAYSTACK_SECRET_KEY is required for paystack',
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.PAYMENT_PROVIDER !== 'mock', {
    message: 'Mock payments are not allowed in production',
  })
  .parse(process.env);
