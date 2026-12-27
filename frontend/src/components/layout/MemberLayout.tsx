import { Link, Outlet } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { Spinner } from '../ui/Spinner';

export function MemberLayout() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <Spinner />;
  if (!me) return <p className="py-16 text-center">Please <Link to="/login" className="underline">log in</Link>.</p>;
  return <Outlet />;
}
