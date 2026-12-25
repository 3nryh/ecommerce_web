import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useContact } from '../../lib/contact';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useState } from 'react';

export function Header() {
  const { data: me } = useMe();
  const { data: contact } = useContact();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const openCart = useUi((s) => s.setCartOpen);
  const [open, setOpen] = useState(false);
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };
  return (
    <>
      <div className="bg-navy text-xs text-white/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
          <span>{contact?.phone ?? '+234 800 000 0000'} · Lagos, Nigeria</span>
          <span>Authentic · Secure payment · Nationwide delivery</span>
        </div>
      </div>
      <header className="sticky top-0 z-40 bg-navy text-white shadow">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-sm font-black text-navy">HB</span>
            <span className="text-lg font-black tracking-wide">HBstudio</span>
          </Link>
          <div className="hidden items-center gap-6 md:flex">
            <Link to="/" className="text-sm font-semibold hover:text-gold">Home</Link>
            <Link to="/products" className="text-sm font-semibold hover:text-gold">Catalog</Link>
            <Link to="/products" className="text-sm font-semibold hover:text-gold">Collections</Link>
            <Link to="/contact" className="text-sm font-semibold hover:text-gold">Contact</Link>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => openCart(true)} className="relative text-sm font-semibold">
              Cart
              {count > 0 && <span className="absolute -right-3 -top-2 rounded-full bg-gold px-1.5 text-xs font-bold text-navy">{count}</span>}
            </button>
            {me ? (
              <div className="hidden items-center gap-3 md:flex">
                {me.role === 'admin' && <Link to="/admin" className="text-sm font-semibold hover:text-gold">Admin</Link>}
                <Link to="/account" className="text-sm font-semibold hover:text-gold">My account</Link>
                <button onClick={logout} className="rounded-full border border-white/30 px-3 py-1 text-sm">Log out</button>
              </div>
            ) : (
              <Link to="/login" className="rounded-full bg-gold px-4 py-1.5 text-sm font-bold text-navy hover:bg-gold-hover">Sign in</Link>
            )}
            <button className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">☰</button>
          </div>
        </nav>
        {open && (
          <div className="border-t border-white/10 px-4 py-3 md:hidden">
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setOpen(false)}>Home</Link>
              <Link to="/products" onClick={() => setOpen(false)}>Catalog</Link>
              <Link to="/contact" onClick={() => setOpen(false)}>Contact</Link>
              {me ? (
                <>
                  <Link to="/account" onClick={() => setOpen(false)}>My account</Link>
                  {me.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)}>Admin</Link>}
                  <button onClick={logout}>Log out</button>
                </>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)}>Sign in</Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}