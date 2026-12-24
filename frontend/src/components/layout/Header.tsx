import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';

export function Header() {
  const { data: me } = useMe();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const openCart = useUi((s) => s.setCartOpen);
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };
  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <Link to="/" className="text-xl font-black tracking-widest text-[#333a4a]">HBstudio</Link>
        <Link to="/products" className="text-sm font-semibold">Catalog</Link>
        <button onClick={() => openCart(true)} className="text-sm font-semibold">Cart ({count})</button>
        {me ? (
          <div className="flex gap-4 text-sm">
            {me.role === 'admin' && <Link to="/admin">Admin</Link>}
            <Link to="/account">My account</Link>
            <button onClick={logout} className="underline">Log out</button>
          </div>
        ) : (
          <Link to="/login" className="text-sm underline">Log in</Link>
        )}
      </nav>
    </header>
  );
}
