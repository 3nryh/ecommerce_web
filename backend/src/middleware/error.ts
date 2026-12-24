import type { ErrorHandler } from 'hono';
import { AppError } from '../lib/errors';
import { log } from '../lib/logger';

export const onError: ErrorHandler = (err, c) => {
  if (err instanceof AppError) return c.json({ error: err.message }, err.status);
  log.error(err.stack ?? err.message);
  return c.json({ error: 'Something went wrong' }, 500);
};
