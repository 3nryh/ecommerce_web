import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { Spinner } from '../../components/ui/Spinner';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';

export function OrderDetail() {
  const { id } = useParams({ strict: false });
  const { data, error } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await api.orders[':id'].$get({ param: { id: id! } });
      if (!res.ok) throw new Error('Order not found');
      return res.json();
    },
  });
  if (error) return <p>{error.message}</p>;
  if (!data) return <Spinner />;
  return (
    <div className="space-y-2">
      <h1 className="text-xl font-bold">Order {data.order.id.slice(0, 8)}</h1>
      <p className="capitalize">Status: {data.order.status}</p>
      {data.items.map((i) => (
        <p key={i.id}>{i.quantity} × {i.title}: {formatPrice(i.unitPriceKobo * i.quantity)}</p>
      ))}
      <p className="font-bold">Total: {formatPrice(data.order.totalKobo)}</p>
    </div>
  );
}
