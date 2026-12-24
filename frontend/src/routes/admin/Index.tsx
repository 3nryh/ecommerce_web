import { Link } from '@tanstack/react-router';

export function Admin() {
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-black">Admin</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/admin/orders" className="border p-4 font-bold">Orders</Link>
        <Link to="/admin/messages" className="border p-4 font-bold">Messages</Link>
      </div>
    </div>
  );
}