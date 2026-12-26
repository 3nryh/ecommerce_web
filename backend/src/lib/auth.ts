import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer } from 'better-auth/plugins';
import { db } from '../db/client';
import * as schema from '../db/schema/auth';
import { env } from '../env';
import { sendEmail } from './email';

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [
    env.FRONTEND_URL,
    ...(env.NODE_ENV === 'development' ? ['http://localhost:5173', 'http://localhost:3000'] : []),
  ],
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: ({ user, url }) =>
      sendEmail(user.email, 'Reset your HBstudio password', url),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: ({ user, url }) =>
      sendEmail(user.email, 'Verify your HBstudio email', url),
  },
  user: {
    additionalFields: {
      role: { type: 'string', defaultValue: 'customer', input: false },
      status: { type: 'string', defaultValue: 'active', input: false },
    },
  },
  rateLimit: { enabled: env.NODE_ENV !== 'test', window: 60, max: 30 },
  plugins: [bearer()],
});

export type AuthUser = typeof auth.$Infer.Session.user;
