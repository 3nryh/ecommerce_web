import { serve } from '@hono/node-server';
import { app } from './app';
import { env } from './env';
import { log } from './lib/logger';

serve({ fetch: app.fetch, port: env.PORT }, () => log.info(`API on http://localhost:${env.PORT}`));
