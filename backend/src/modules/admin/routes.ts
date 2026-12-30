import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { listErrorLogs, getUnresolvedErrorCount, resolveErrorLog } from '../errors/service';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { requireAdmin } from '../../middleware/roles';
import {
  adjustStock,
  batchSoftDeleteProducts,
  createCollection,
  createProduct,
  deleteBrand,
  deleteMember,
  deleteTag,
  getOverview,
  getAdminOrder,
  closeMessage,
  listAdminBrands,
  listAdminCollections,
  listAdminProducts,
  listAdminTags,
  listAuditLogs,
  listAllOrders,
  deleteMessage,
  listMessages,
  listUsers,
  renameBrand,
  renameTag,
  restoreProduct,
  softDeleteCollection,
  softDeleteProduct,
  sendMemberMessage,
  suspendMember,
  updateCollection,
  updateMessageReply,
  updateMessageStatus,
  updateOrderStatus,
  updateProduct,
  updateUserRole,
} from './service';
import {
  collectionInput,
  productInput,
  stockInput,
  updateCollectionInput,
  updateProductInput,
} from './schemas';

const idParam = z.object({ id: z.string().uuid() });
const memberIdParam = z.object({ id: z.string().min(1) });
const orderStatus = z.enum(['pending', 'paid', 'shipped', 'delivered', 'failed']);
const suspendInput = z.object({
  suspendedUntil: z.string().nullable().optional(),
  suspensionReason: z.string().nullish().optional(),
  duration: z.enum(['24h', '3d', '7d', '30d', 'indefinite']).optional(),
  reason: z.string().optional(),
  unsuspend: z.boolean().optional(),
});

export const adminRoutes = new Hono<AuthEnv>()
  .use(requireAuth, requireAdmin)
  .get('/ping', (c) => c.json({ ok: true }))
  .get('/overview', async (c) => c.json(await getOverview(c.req.query('range'))))
  .get('/products', async (c) => {
    const limit = Number(c.req.query('limit') ?? 10);
    const offset = Number(c.req.query('offset') ?? 0);
    const q = c.req.query('q') ?? undefined;
    const collectionId = c.req.query('collectionId') ?? undefined;
    const status = c.req.query('status') ?? undefined;
    return c.json(await listAdminProducts({ limit, offset, q, collectionId, status }));
  })
  .post('/products', zValidator('json', productInput), async (c) =>
    c.json(await createProduct(c.get('user').id, c.req.valid('json')), 201),
  )
  .patch(
    '/products/:id',
    zValidator('param', idParam),
    zValidator('json', updateProductInput),
    async (c) => c.json(await updateProduct(c.get('user').id, c.req.valid('param').id, c.req.valid('json'))),
  )
  .delete('/products/:id', zValidator('param', idParam), async (c) =>
    c.json(await softDeleteProduct(c.get('user').id, c.req.valid('param').id)),
  )
  .post(
    '/products/:id/stock',
    zValidator('param', idParam),
    zValidator('json', stockInput),
    async (c) =>
      c.json(await adjustStock(c.get('user').id, c.req.valid('param').id, c.req.valid('json'))),
  )
  .patch('/products/:id/restore', zValidator('param', idParam), async (c) =>
    c.json(await restoreProduct(c.get('user').id, c.req.valid('param').id)),
  )
  .post('/products/batch-delete', zValidator('json', z.object({ ids: z.array(z.string().uuid()) })), async (c) =>
    c.json(await batchSoftDeleteProducts(c.get('user').id, c.req.valid('json').ids)),
  )
  .get('/brands', async (c) => c.json(await listAdminBrands()))
  .patch('/brands/:name', zValidator('json', z.object({ newName: z.string().min(1) })), async (c) =>
    c.json(await renameBrand(c.get('user').id, c.req.param('name'), c.req.valid('json').newName)),
  )
  .delete('/brands/:name', async (c) => {
    let reassignTo: string | undefined;
    try {
      const body = await c.req.json().catch(() => ({}));
      reassignTo = body.reassignTo ?? undefined;
    } catch {
      // no body
    }
    return c.json(await deleteBrand(c.get('user').id, c.req.param('name'), reassignTo));
  })
  .get('/tags', async (c) => c.json(await listAdminTags()))
  .patch('/tags/:name', zValidator('json', z.object({ newName: z.string().min(1) })), async (c) =>
    c.json(await renameTag(c.get('user').id, c.req.param('name'), c.req.valid('json').newName)),
  )
  .delete('/tags/:name', async (c) =>
    c.json(await deleteTag(c.get('user').id, c.req.param('name'))),
  )
  .get('/collections', async (c) => c.json(await listAdminCollections()))
  .post('/collections', zValidator('json', collectionInput), async (c) =>
    c.json(await createCollection(c.get('user').id, c.req.valid('json')), 201),
  )
  .patch(
    '/collections/:id',
    zValidator('param', idParam),
    zValidator('json', updateCollectionInput),
    async (c) => c.json(await updateCollection(c.get('user').id, c.req.valid('param').id, c.req.valid('json'))),
  )
  .delete('/collections/:id', zValidator('param', idParam), async (c) => {
    let reassignTo: string | undefined;
    try {
      const body = await c.req.json().catch(() => ({}));
      reassignTo = body.reassignTo ?? undefined;
    } catch {
      // no body
    }
    return c.json(await softDeleteCollection(c.get('user').id, c.req.valid('param').id, reassignTo));
  })
  .get('/orders', async (c) => c.json(await listAllOrders()))
  .get('/orders/:id', zValidator('param', idParam), async (c) => c.json(await getAdminOrder(c.req.valid('param').id)))
  .patch(
    '/orders/:id/status',
    zValidator('param', idParam),
    zValidator('json', z.object({ status: orderStatus })),
    async (c) =>
      c.json(await updateOrderStatus(c.get('user').id, c.req.valid('param').id, c.req.valid('json').status)),
  )
  .get('/errors/unresolved-count', async (c) => c.json({ count: await getUnresolvedErrorCount() }))
  .get('/errors', async (c) => {
    const resolved = c.req.query('resolved');
    const source = c.req.query('source') ?? undefined;
    const limit = Number(c.req.query('limit') ?? 100);
    const offset = Number(c.req.query('offset') ?? 0);
    return c.json(await listErrorLogs({
      limit, offset, source,
      resolved: resolved === 'true' ? true : resolved === 'false' ? false : undefined,
    }));
  })
  .patch('/errors/:id/resolve', zValidator('param', idParam), async (c) => {
    await resolveErrorLog(c.req.valid('param').id, c.get('user').id);
    return c.json({ ok: true });
  })
  .get('/messages', async (c) => c.json(await listMessages()))
  .patch(
    '/messages/:id/status',
    zValidator('param', idParam),
    zValidator('json', z.object({ status: z.enum(['new', 'read']) })),
    async (c) => c.json(await updateMessageStatus(c.req.valid('param').id, c.req.valid('json').status)),
  )
  .patch(
    '/messages/:id/reply',
    zValidator('param', idParam),
    zValidator('json', z.object({ adminReply: z.string().min(1) })),
    async (c) => {
      try {
        return c.json(await updateMessageReply(c.req.valid('param').id, c.get('user').id, c.req.valid('json').adminReply));
      } catch (err) {
        console.error('[admin] reply error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .patch(
    '/messages/:id/close',
    zValidator('param', idParam),
    async (c) => c.json(await closeMessage(c.req.valid('param').id)),
  )
  .delete(
    '/messages/:id',
    zValidator('param', idParam),
    async (c) => c.json(await deleteMessage(c.req.valid('param').id)),
  )
  .post(
    '/messages/:id/read',
    zValidator('param', idParam),
    async (c) => {
      try {
        return c.json(await updateMessageStatus(c.req.valid('param').id, 'read'));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .get('/members', async (c) => c.json(await listUsers()))
  .patch(
    '/members/:id/role',
    zValidator('param', memberIdParam),
    zValidator('json', z.object({ role: z.string().trim().toLowerCase().refine((r) => r === 'customer' || r === 'admin', { message: 'Invalid role' }) })),
    async (c) => {
      try {
        return c.json(await updateUserRole(c.get('user').id, c.req.valid('param').id, c.req.valid('json').role as 'customer' | 'admin'));
      } catch (err) {
        console.error('[admin] role error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .post(
    '/members/:id/role',
    zValidator('param', memberIdParam),
    zValidator('json', z.object({ role: z.string().trim().toLowerCase().refine((r) => r === 'customer' || r === 'admin', { message: 'Invalid role' }) })),
    async (c) => {
      try {
        return c.json(await updateUserRole(c.get('user').id, c.req.valid('param').id, c.req.valid('json').role as 'customer' | 'admin'));
      } catch (err) {
        console.error('[admin] role error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .post(
    '/members/:id/message',
    zValidator('param', memberIdParam),
    zValidator('json', z.object({ body: z.string().min(1).max(5000) })),
    async (c) => {
      try {
        return c.json(await sendMemberMessage(c.get('user').id, c.req.valid('param').id, c.req.valid('json').body), 201);
      } catch (err) {
        console.error('[admin] message error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .patch(
    '/members/:id/suspend',
    zValidator('param', memberIdParam),
    zValidator('json', suspendInput),
    async (c) => {
      try {
        return c.json(await suspendMember(c.get('user').id, c.req.valid('param').id, c.req.valid('json')));
      } catch (err) {
        console.error('[admin] suspend error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .post(
    '/members/:id/suspend',
    zValidator('param', memberIdParam),
    zValidator('json', suspendInput),
    async (c) => {
      try {
        return c.json(await suspendMember(c.get('user').id, c.req.valid('param').id, c.req.valid('json')));
      } catch (err) {
        console.error('[admin] suspend error:', err);
        const message = err instanceof Error ? err.message : 'Server error';
        const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
        return c.json({ error: message }, { status });
      }
    },
  )
  .delete('/members/:id', zValidator('param', memberIdParam), async (c) => {
    try {
      return c.json(await deleteMember(c.get('user').id, c.req.valid('param').id));
    } catch (err) {
      console.error('[admin] delete error:', err);
      const message = err instanceof Error ? err.message : 'Server error';
      const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
      return c.json({ error: message }, { status });
    }
  })
  .post('/members/:id', zValidator('param', memberIdParam), async (c) => {
    try {
      return c.json(await deleteMember(c.get('user').id, c.req.valid('param').id));
    } catch (err) {
      console.error('[admin] delete error:', err);
      const message = err instanceof Error ? err.message : 'Server error';
      const status = ((err as { status?: number }).status ?? 500) as ContentfulStatusCode;
      return c.json({ error: message }, { status });
    }
  });