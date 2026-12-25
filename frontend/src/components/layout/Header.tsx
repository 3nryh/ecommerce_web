import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useState } from 'react';

export function Header() {
  const { data: me } = useMe();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const openCart = useUi((s) => s.setCartOpen);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem('hb_announce_dismissed') === '1'; } catch { return false; }
  });
  const dismiss = () => { try { localStorage.setItem('hb_announce_dismissed', '1'); } catch { /* ignore */ } setDismissed(true); };
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };
  return (
    <>
      {!dismissed && (
        <div className="bg-stone-950 text-xs text-white/90 border-b border-stone-800">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1.5">
            <span>New multi-category drops live · Nationwide insured delivery</span>
            <div className="flex items-center gap-3">
              <a href="/contact" className="text-gold hover:underline">Contact</a>
              <button onClick={dismiss} aria-label="Dismiss" className="text-white/60 hover:text-white">×</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-navy text-xs text-white/80 border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
          <span>HBstudio · Lagos, Nigeria</span>
          <span>Authentic · Secure payment · Nationwide delivery</span>
        </div>
      </div>
      <header className="h-16 bg-white border-b sticky top-0 z-40 shadow-sm">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-black text-navy">HB</span>
            <span className="font-black text-navy tracking-wide">HBstudio</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 whitespace-nowrap">
            <Link to="/" className="text-sm font-semibold text-navy hover:text-gold">Home</Link>
            <Link to="/products" className="text-sm font-semibold text-navy hover:text-gold">Catalog</Link>
            <Link to="/products" className="text-sm font-semibold text-navy hover:text-gold">Collections</Link>
            <Link to="/contact" className="text-sm font-semibold text-navy hover:text-gold">Contact</Link>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => openCart(true)} className="relative text-sm font-semibold text-navy">
              Cart
              {count > 0 && <span className="ml-1 rounded-full bg-gold px-1.5 text-[10px] font-bold text-navy">{count}</span>}
            </button>
            {me ? (
              <div className="hidden md:flex items-center gap-3">
                {me.role === 'admin' && <Link to="/admin" className="text-sm font-semibold text-navy hover:text-gold">Admin</Link>}
                <Link to="/account" className="text-sm font-semibold text-navy hover:text-gold">My account</Link>
                <button onClick={logout} className="text-sm font-semibold text-navy underline">Log out</button>
              </div>
            ) : (
              <Link to="/login" className="rounded-full bg-gold px-4 py-1.5 text-xs font-bold text-navy hover:bg-gold-hover">Sign in</Link>
            )}
            <button className="md:hidden text-navy" onClick={() => setOpen((v) => !v)} aria-label="Menu">☰</button>
          </div>
          {open && (
            <div className="md:hidden border-t border-gray-200 px-4 py-3">
              <div className="flex flex-col gap-2">
                <Link to="/" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">Home</Link>
                <Link to="/products" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">Catalog</Link>
                <Link to="/contact" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">Contact</Link>
                {me ? (
                  <>
                    <Link to="/account" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">My account</Link>
                    {me.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">Admin</Link>}
                    <button onClick={logout} className="text-sm font-semibold text-navy underline">Log out</button>
                  </>
                ) : (
                  <Link to="/login" onClick={() => setOpen(false)} className="text-sm font-semibold text-navy hover:text-gold">Sign in</Link>
                )}
              </div>
            </div>
          )}
        </nav>
      </header>
    </>
  );
}