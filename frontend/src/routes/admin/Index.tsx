import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

export function Admin() {
  const [overview, setOverview] = useState<{ totalSalesKobo?: number; orderCount?: number; lowStockCount?: number } | null>(null);
  const [messages, setMessages] = useState<{ id: string; name: string; email: string; message: string }[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/overview').then((r) => r.json()),
      fetch('/api/admin/messages').then((r) => r.json()),
    ]).then(([ov, msgs]) => {
      setOverview(ov);
      setMessages(msgs);
    });
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-8">
      <h1 className="text-2xl font-black text-navy">Admin Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 rounded-xl border border-navy/10 bg-navy/5">
          <p className="text-sm font-bold text-navy/70">Total Sales</p>
          <p className="text-2xl font-black">₦{(overview?.totalSalesKobo ?? 0) / 100}</p>
        </div>
        <div className="p-4 rounded-xl border border-navy/10 bg-navy/5">
          <p className="text-sm font-bold text-navy/70">Orders</p>
          <p className="text-2xl font-black">{overview?.orderCount ?? 0}</p>
        </div>
        <div className="p-4 rounded-xl border border-navy/10 bg-navy/5">
          <p className="text-sm font-bold text-navy/70">Low Stock</p>
          <p className="text-2xl font-black">{overview?.lowStockCount ?? 0}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="p-4 rounded-xl border border-navy/10 bg-navy/5">
          <p className="text-sm font-bold text-navy/70 mb-3">Messages</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-sm text-navy/50">No messages yet.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-3 rounded border border-white/20 bg-white/5">
                  <p className="text-sm font-bold">{m.name}</p>
                  <p className="text-xs text-navy/60">{m.email}</p>
                  <p className="text-sm">{m.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-navy/10 bg-navy/5">
          <p className="text-sm font-bold text-navy/70 mb-3">Quick Actions</p>
          <div className="space-y-2">
            <Link to="/admin/products" className="block border p-3 rounded-lg text-center font-bold hover:bg-navy/5">Products</Link>
            <Link to="/admin/orders" className="block border p-3 rounded-lg text-center font-bold hover:bg-navy/5">Orders</Link>
            <Link to="/admin/messages" className="block border p-3 rounded-lg text-center font-bold hover:bg-navy/5">Messages</Link>
          </div>
        </div>
      </div>
    </div>
  );
}