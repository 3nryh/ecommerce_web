import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { sql } from 'drizzle-orm';
import { db } from './db/client';
import { env } from './env';
import { auth } from './lib/auth';
import { onError } from './middleware/error';
import { authRateLimit, rateLimit } from './middleware/rateLimit';
import { requestLogger } from './middleware/requestLogger';
import { suspendGuard } from './middleware/auth';
import { meRoutes } from './modules/me/routes';
import { orderRoutes } from './modules/orders/routes';
import { paymentRoutes } from './modules/payments/routes';
import { webhookRoutes } from './modules/payments/webhook';
import { productRoutes } from './modules/products/routes';
import { profileRoutes } from './modules/profile/routes';
import { adminRoutes } from './modules/admin/routes';
import { accountRoutes } from './modules/account/routes';
import { cardsRoutes } from './modules/cards/routes';
import { cartRoutes } from './modules/cart/routes';
import { checkoutRoutes } from './modules/checkout/routes';
import { contactRoutes } from './modules/contact/routes';
import { recommendationRoutes } from './modules/recommendations/routes';
import { wishlistRoutes } from './modules/wishlist/routes';

const ALLOWED_ORIGINS = [
  env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'https://hbstudio.store',
].filter(Boolean);

const base = new Hono();
base.use(requestLogger);
base.use('*', bodyLimit({ maxSize: 100 * 1024 }));

// Handle OPTIONS preflight before any auth/middleware so CORS preflight always passes.
base.options('*', (c) => {
  const origin = c.req.header('origin') ?? env.FRONTEND_URL;
  return c.json({ ok: true }, {
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Origin',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400',
    },
  });
});

base.use(
  cors({
    origin: (origin) => {
      if (!origin) return env.FRONTEND_URL;
      if (ALLOWED_ORIGINS.includes(origin)) return origin;
      return env.FRONTEND_URL;
    },
    exposeHeaders: ['set-auth-token'],
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Authorization', 'Content-Type', 'Accept', 'Origin'],
    maxAge: 86400,
  }),
);
base.use(rateLimit(120));
base.use('/api/auth/*', authRateLimit);
base.use('/api/auth/*', suspendGuard);
base.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

// Ensure no-cache + CORS headers on every response, including errors.
base.use('*', async (c, next) => {
  await next();
  const origin = c.req.header('origin') ?? env.FRONTEND_URL;
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : env.FRONTEND_URL;
  c.header('Access-Control-Allow-Origin', allowOrigin);
  c.header('Access-Control-Allow-Credentials', 'true');
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate');
  c.header('Pragma', 'no-cache');
  c.header('Expires', '0');
});

base.onError(async (err, c) => {
  const origin = c.req.header('origin') ?? env.FRONTEND_URL;
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : env.FRONTEND_URL;
  const res = await onError(err, c);
  res.headers.set('Access-Control-Allow-Origin', allowOrigin);
  res.headers.set('Access-Control-Allow-Credentials', 'true');
  return res;
});

export const app = base
  .get('/', (c) => c.json({ status: 'ok', app: 'HBstudio' }))
  .get('/health', async (c) => {
    await db.execute(sql`select 1`);
    return c.json({ status: 'ok', app: 'HBstudio' });
  })
  .route('/me', meRoutes)
  .route('/account', accountRoutes)
  .route('/account/cards', cardsRoutes)
  .route('/products', productRoutes)
  .route('/cart', cartRoutes)
  .route('/checkout', checkoutRoutes)
  .route('/orders', orderRoutes)
  .route('/profile', profileRoutes)
  .route('/wishlist', wishlistRoutes)
  .route('/recommendations', recommendationRoutes)
  .route('/contact', contactRoutes)
  .route('/admin', adminRoutes)
  .route('/payments', paymentRoutes)
  .route('/webhooks', webhookRoutes);

export type AppType = typeof app;
