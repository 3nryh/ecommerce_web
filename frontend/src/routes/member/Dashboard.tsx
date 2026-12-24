import { ForYou } from '../../features/profile/ForYou';
import { RecentlyViewed } from '../../features/profile/RecentlyViewed';
import { useMe } from '../../hooks/useMe';

export function Dashboard() {
  const { data: me } = useMe();
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Welcome, {me?.name}</h1>
      <ForYou />
      <RecentlyViewed />
    </div>
  );
}
