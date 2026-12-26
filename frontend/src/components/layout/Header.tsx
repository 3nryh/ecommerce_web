import { Link } from '@tanstack/react-router';
import { ShoppingCart } from 'lucide-react';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useState } from 'react';

export function Header({ overlay = false, dark = false }: { overlay?: boolean; dark?: boolean }) {
  const { data: me } = useMe();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const openCart = useUi((s) => s.setCartOpen);
  const [open, setOpen] = useState(false);
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };

  const isLightText = overlay || dark;
  const headerBg = overlay
    ? 'h-16 absolute top-0 left-0 right-0 z-50'
    : dark
      ? 'h-16 bg-navy border-b sticky top-0 z-40 shadow-sm'
      : 'h-16 bg-white border-b sticky top-0 z-40 shadow-sm';
  const linkColor = isLightText ? 'text-white hover:text-gold' : 'text-navy hover:text-gold';
  const cartColor = isLightText ? 'text-slate-200 hover:text-white' : 'text-navy hover:text-gold';
  const brandColor = isLightText ? 'text-white' : 'text-navy';
  const menuColor = isLightText ? 'text-white' : 'text-navy';
  const signOutColor = isLightText ? 'text-white underline' : 'text-navy underline';

  return (
    <>
      <header className={headerBg}>
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-black text-navy">HB</span>
            <span className={`font-black tracking-wide ${brandColor}`}>HBstudio</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 whitespace-nowrap">
            <Link to="/" className={`text-sm font-semibold ${linkColor}`}>Home</Link>
            <Link to="/products" className={`text-sm font-semibold ${linkColor}`}>Catalog</Link>
            <Link to="/contact" className={`text-sm font-semibold ${linkColor}`}>Contact</Link>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => openCart(true)} className={`relative p-1.5 transition-colors ${cartColor}`} aria-label="Cart">
              <ShoppingCart className="h-6 w-6" />
              {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-gold px-1.5 text-xs font-bold text-navy">{count}</span>}
            </button>
            {me ? (
              <div className="hidden md:flex items-center gap-3">
                {me.role === 'admin' && <Link to="/admin" className={`text-sm font-semibold ${linkColor}`}>Admin</Link>}
                <Link to="/account" className={`text-sm font-semibold ${linkColor}`}>My account</Link>
                <button onClick={logout} className={`text-sm font-semibold ${signOutColor}`}>Log out</button>
              </div>
            ) : (
              <Link to="/login" className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-navy hover:bg-gold-hover">Sign in</Link>
            )}
            <button onClick={() => setOpen((v) => !v)} className={`p-1 text-2xl font-semibold md:hidden ${menuColor}`} aria-label="Menu">{open ? '✕' : '☰'}</button>
            {open && (
              <div className="absolute right-4 top-16 z-50 bg-navy border border-white/10 rounded-lg shadow-xl py-3 min-w-[180px] md:hidden">
                <div className="flex flex-col gap-1">
                  <Link to="/" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Home</Link>
                  <Link to="/products" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Catalog</Link>
                  <Link to="/contact" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Contact</Link>
                  {me ? (
                    <>
                      <Link to="/account" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">My account</Link>
                      {me.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Admin</Link>}
                      <button onClick={logout} className="block w-full px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 text-left underline">Log out</button>
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}