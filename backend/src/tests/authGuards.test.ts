import { describe, expect, it } from 'vitest';
import { createUser, send } from './helpers';

describe('access control', () => {
  it('blocks visitors', async () => {
    expect((await send('/orders')).status).toBe(401);
    expect((await send('/admin/ping')).status).toBe(401);
  });

  it('keeps customers out of admin routes', async () => {
    const token = await createUser();
    expect((await send('/admin/orders', token)).status).toBe(403);
  });

  it('lets admins in', async () => {
    const token = await createUser('admin');
    expect((await send('/admin/ping', token)).status).toBe(200);
  });
});
