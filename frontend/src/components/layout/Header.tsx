import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useState } from 'react';

export function Header({ overlay = false }: { overlay?: boolean }) {
  const { data: me } = useMe();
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
      <header className={overlay ? "h-16 absolute top-0 left-0 right-0 z-50" : "h-16 bg-white border-b sticky top-0 z-40 shadow-sm"}>
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-black ${overlay ? 'bg-gold text-navy' : 'bg-gold text-navy'}`}>HB</span>
            <span className={`font-black tracking-wide ${overlay ? 'text-white' : 'text-navy'}`}>HBstudio</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 whitespace-nowrap">
            <Link to="/" className={`text-sm font-semibold hover:text-gold ${overlay ? 'text-white' : 'text-navy'}`}>Home</Link>
            <Link to="/products" className={`text-sm font-semibold hover:text-gold ${overlay ? 'text-white' : 'text-navy'}`}>Catalog</Link>
            <Link to="/contact" className={`text-sm font-semibold hover:text-gold ${overlay ? 'text-white' : 'text-navy'}`}>Contact</Link>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => openCart(true)} className={`relative p-1.5 text-lg font-semibold ${overlay ? 'text-white' : 'text-navy'}`} aria-label="Cart">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.35-8.49l-8.49 8.49m0 0l8.49 8.49m8.49-8.49l-8.49-8.49M6.75 17.25l-1.125 1.125m0 0l-1.125 1.125m1.125-1.125h12.75m0 0l1.125 1.125m0 0l-1.125 1.125m1.125-1.125L18 17.25m-2.25 0l5.5 5.5" />
              </svg>
              {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-gold px-1.5 text-xs font-bold text-navy">{count}</span>}
            </button>
            {me ? (
              <div className="hidden md:flex items-center gap-3">
                {me.role === 'admin' && <Link to="/admin" className={`text-sm font-semibold hover:text-gold ${overlay ? 'text-white' : 'text-navy'}`}>Admin</Link>}
                <Link to="/account" className={`text-sm font-semibold hover:text-gold ${overlay ? 'text-white' : 'text-navy'}`}>My account</Link>
                <button onClick={logout} className={`text-sm font-semibold underline ${overlay ? 'text-white' : 'text-navy'}`}>Log out</button>
              </div>
            ) : (
              <Link to="/login" className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-navy hover:bg-gold-hover">Sign in</Link>
            )}
            <button onClick={() => setOpen((v) => !v)} className={`p-1 text-lg font-semibold md:hidden ${overlay ? 'text-white' : 'text-navy'}`} aria-label="Menu">☰</button>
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