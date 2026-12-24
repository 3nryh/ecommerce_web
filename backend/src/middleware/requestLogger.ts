import { createMiddleware } from 'hono/factory';
import { log } from '../lib/logger';

export const requestLogger = createMiddleware(async (c, next) => {
  const start = Date.now();
  await next();
  log.info(`${c.req.method} ${c.req.path} ${c.res.status} ${Date.now() - start}ms`);
});
