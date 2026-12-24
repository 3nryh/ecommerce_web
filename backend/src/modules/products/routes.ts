import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { listQuery } from './schemas';
import { getFacets, getProduct, listProducts } from './service';

export const productRoutes = new Hono()
  .get('/', zValidator('query', listQuery), async (c) =>
    c.json(await listProducts(c.req.valid('query'))),
  )
  .get('/facets', async (c) => c.json(await getFacets()))
  .get('/:slug', async (c) => c.json(await getProduct(c.req.param('slug'))));
