import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';

export function Header() {
  const { data: me } = useMe();
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };
  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <Link to="/" className="text-xl font-bold">HBstudio</Link>
        {me ? (
          <div className="flex gap-4 text-sm">
            <span>Hi, {me.name}</span>
            <button onClick={logout} className="underline">Log out</button>
          </div>
        ) : (
          <Link to="/login" className="text-sm underline">Log in</Link>
        )}
      </nav>
    </header>
  );
}
