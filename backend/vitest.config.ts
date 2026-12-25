import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

// tests write data, so they only ever read .env.test
if (!existsSync('.env.test')) throw new Error('Create backend/.env.test with your Neon TEST branch');

export default defineConfig({
  test: {
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      ...(parseEnv(readFileSync('.env.test', 'utf8')) as Record<string, string>),
      NODE_ENV: 'test',
      USE_PG: 'true',
      PAYMENT_PROVIDER: 'mock',
      PAYSTACK_SECRET_KEY: 'test_secret',
      SMTP_HOST: '',
      BREVO_API_KEY: '',
      ADMIN_EMAIL: '',
    },
  },
});
