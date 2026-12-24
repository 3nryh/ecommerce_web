import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { sql } from 'drizzle-orm';
import { db } from './db/client';
import { env } from './env';
import { auth } from './lib/auth';
import { requireAuth } from './middleware/auth';
import { onError } from './middleware/error';
import { rateLimit } from './middleware/rateLimit';
import { requestLogger } from './middleware/requestLogger';
import { requireAdmin } from './middleware/roles';
import { meRoutes } from './modules/me/routes';
import { orderRoutes } from './modules/orders/routes';
import { paymentRoutes } from './modules/payments/routes';
import { webhookRoutes } from './modules/payments/webhook';
import { productRoutes } from './modules/products/routes';
import { profileRoutes } from './modules/profile/routes';
import { contactRoutes } from './modules/contact/routes';
import { recommendationRoutes } from './modules/recommendations/routes';
import { wishlistRoutes } from './modules/wishlist/routes';

const base = new Hono();
base.use(requestLogger);
base.use(cors({ origin: env.FRONTEND_URL, exposeHeaders: ['set-auth-token'] }));
base.use(rateLimit(120));
base.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

export const app = base
  .get('/health', async (c) => {
    await db.execute(sql`select 1`);
    return c.json({ status: 'ok', app: 'HBstudio' });
  })
  .route('/me', meRoutes)
  .route('/products', productRoutes)
  .route('/orders', orderRoutes)
  .route('/profile', profileRoutes)
  .route('/wishlist', wishlistRoutes)
  .route('/recommendations', recommendationRoutes)
  .route('/contact', contactRoutes)
  .route('/payments', paymentRoutes)
  .route('/webhooks', webhookRoutes)
  .get('/admin/ping', requireAuth, requireAdmin, (c) => c.json({ ok: true }));

app.onError(onError);

export type AppType = typeof app;
