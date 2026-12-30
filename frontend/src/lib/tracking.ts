const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:3000' : 'https://ecommerce-web-api.henrysmart7878.workers.dev');

const getVisitorId = (): string => {
  try {
    let id = localStorage.getItem('hb_visitor_id');
    if (!id) {
      id = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `v${Date.now()}${Math.random().toString(16).slice(2)}`);
      localStorage.setItem('hb_visitor_id', id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
};

const send = (eventType: string, metadata?: unknown, userId?: string | null) => {
  try {
    fetch(`${API_URL}/tracking/track`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId: getVisitorId(), eventType, userId: userId ?? null, metadata }),
    }).catch(() => {});
  } catch { /* ignore */ }
};

export const trackVisit = (userId?: string | null) => send('visit', undefined, userId);
export const trackAddToCart = () => send('add_to_cart');
export const trackWishlistSave = () => send('wishlist_save');

export const linkVisitor = (userId: string) => {
  try {
    fetch(`${API_URL}/tracking/track/link`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId: getVisitorId(), userId }),
    }).catch(() => {});
  } catch { /* ignore */ }
};

let visitTracked = false;
export const initTracking = (userId?: string | null) => {
  if (visitTracked) return;
  visitTracked = true;
  trackVisit(userId);
};