import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';

type Order = {
  id: string;
  status: string;
  totalKobo: number;
  createdAt: string;
};

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await api.admin.orders.$get();
      if (!response.ok) throw new Error('Unable to load orders');
      setOrders(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load orders');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function update(id: string, status: string) {
    const response = await api.admin.orders[':id'].status.$patch({
      param: { id },
      json: { status: status as 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' },
    });
    if (!response.ok) return;
    setOrders((current) => current.map((order) => (order.id === id ? { ...order, status } : order)));
  }

  return (
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Orders</h1>
        <button onClick={() => void load()} className="underline">Refresh</button>
      </div>
      {loading && <Spinner />}
      {error && <p className="text-red-600">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Order</th>
              <th className="p-2">Total</th>
              <th className="p-2">Status</th>
              <th className="p-2">Update</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b">
                <td className="p-2 font-mono">{order.id.slice(0, 8)}</td>
                <td className="p-2">₦{(order.totalKobo / 100).toLocaleString()}</td>
                <td className="p-2">{order.status}</td>
                <td className="p-2">
                  <select value={order.status} onChange={(e) => void update(order.id, e.target.value)} className="border p-1">
                    <option value="pending">pending</option>
                    <option value="paid">paid</option>
                    <option value="shipped">shipped</option>
                    <option value="delivered">delivered</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}