import { z } from 'zod';

export const startPayment = z.object({ orderId: z.string().uuid() });
