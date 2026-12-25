import { app } from './app';

export default {
  fetch: app.fetch,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scheduled: (_event: any, _env: any, ctx: { waitUntil: (p: Promise<unknown>) => void }) => {
    ctx.waitUntil(Promise.resolve());
  },
};