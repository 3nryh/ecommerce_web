import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { idParam } from '../../modules/profile/schemas';
import { cardInput, addSavedCard, listSavedCards, removeSavedCard } from './service';

export const cardsRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await listSavedCards(c.get('user').id)))
  .post('/', zValidator('json', cardInput), async (c) => {
    const card = await addSavedCard(c.get('user').id, c.req.valid('json'));
    return c.json(card, 201);
  })
  .delete('/:id', zValidator('param', idParam), async (c) => {
    await removeSavedCard(c.get('user').id, c.req.valid('param').id);
    return c.json({ ok: true });
  });
