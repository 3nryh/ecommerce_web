import { Hono } from 'hono';
import { loadSecrets } from '../../lib/secrets';

export const contactRoutes = new Hono().get('/', async (c) => {
  const { phone } = await loadSecrets();
  return c.json({
    phone,
    whatsappUrl: `https://wa.me/${phone.replace(/^0/, '234')}`,
  });
});