import { Link, Outlet } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { Spinner } from '../ui/Spinner';

const links = [
  ['/account', 'Dashboard'],
  ['/account/profile', 'Profile'],
  ['/account/addresses', 'Addresses'],
  ['/account/orders', 'Orders'],
  ['/account/wishlist', 'Wishlist'],
] as const;

export function MemberLayout() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <Spinner />;
  if (!me) return <p className="py-16 text-center">Please <Link to="/login" className="underline">log in</Link>.</p>;
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-4 border-b pb-3 text-sm font-semibold">
        {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
      </nav>
      <Outlet />
    </div>
  );
}
