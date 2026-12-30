import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';

export function OrderList() {
  const { data } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.orders.$get()).json(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
  if (data && !data.length) return <p>No orders yet.</p>;
  return (
    <ul className="divide-y">
      {data?.map((o) => (
        <li key={o.id}>
          <Link to="/account/orders/$id" params={{ id: o.id }} className="flex justify-between gap-2 py-3">
            <span>{new Date(o.createdAt).toLocaleDateString('en-NG')}</span>
            <span className="capitalize">{o.status}</span>
            <span className="font-bold">{formatPrice(o.totalKobo)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
