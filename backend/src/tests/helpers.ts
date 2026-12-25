import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { app } from '../app';
import { db } from '../db/client';
import { products, user } from '../db/schema';

export function send(path: string, token?: string, body?: unknown, method = body ? 'POST' : 'GET') {
  return app.request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function createUser(role: 'customer' | 'admin' = 'customer') {
  const email = `${randomUUID()}@example.com`;
  const password = 'Passw0rd!234';
  await send('/api/auth/sign-up/email', undefined, { name: 'Test User', email, password });
  await db.update(user).set({ emailVerified: true, role }).where(eq(user.email, email));
  const res = await send('/api/auth/sign-in/email', undefined, { email, password });
  const token = res.headers.get('set-auth-token');
  if (!token) throw new Error(`Login failed: ${res.status}`);
  return token;
}

export async function createProduct(stock = 5) {
  const id = randomUUID();
  const [row] = await db
    .insert(products)
    .values({ title: `Test ${id}`, slug: `test-${id}`, brand: 'Test', priceKobo: 500_000, stockCount: stock })
    .returning();
  return row!;
}

export const shipping = { fullName: 'Test User', phone: '08000000000', line: '1 Test Street', city: 'Ikeja', state: 'Lagos' };

export async function placeOrder(token: string, productId: string, quantity = 1) {
  const res = await send('/orders', token, { items: [{ productId, quantity }], shipping });
  return { res, order: (await res.json()) as { id: string; totalKobo: number } };
}
