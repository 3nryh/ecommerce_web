import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { AppError } from '../lib/errors';
import { log } from '../lib/logger';

export const onError: ErrorHandler = (err, c) => {
  if (err instanceof AppError) return c.json({ error: err.message }, err.status);
  if (err instanceof HTTPException && err.status === 413) return c.json({ error: 'Payload too large' }, 413);
  log.error(err.stack ?? err.message);
  return c.json({ error: 'Something went wrong' }, 500);
};
