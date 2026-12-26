import { Link } from '@tanstack/react-router';
import { ShoppingCart } from 'lucide-react';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useState, useRef, useEffect } from 'react';

export function Header({ overlay = false, dark = false }: { overlay?: boolean; dark?: boolean }) {
  const { data: me } = useMe();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const openCart = useUi((s) => s.setCartOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const logout = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const dropdownBg = isLightText ? 'bg-white border border-slate-200' : 'bg-navy border border-white/10';
  const dropdownItemHover = isLightText ? 'hover:bg-slate-50' : 'hover:bg-white/10';
  const dropdownLinkText = isLightText ? 'text-slate-700 hover:text-gold' : 'text-white hover:text-gold';

  const accountItems = (
    <>
      {me && me.role === 'admin' && (
        <Link to="/admin" onClick={() => setAccountOpen(false)} className={`block px-4 py-2 text-sm font-semibold ${dropdownLinkText} ${dropdownItemHover}`}>
          Dashboard
        </Link>
      )}
      <Link to="/account/profile" onClick={() => setAccountOpen(false)} className={`block px-4 py-2 text-sm font-semibold ${dropdownLinkText} ${dropdownItemHover}`}>
        Profile
      </Link>
      <Link to="/account/addresses" onClick={() => setAccountOpen(false)} className={`block px-4 py-2 text-sm font-semibold ${dropdownLinkText} ${dropdownItemHover}`}>
        Addresses
      </Link>
      <Link to="/account/orders" onClick={() => setAccountOpen(false)} className={`block px-4 py-2 text-sm font-semibold ${dropdownLinkText} ${dropdownItemHover}`}>
        Orders
      </Link>
      <Link to="/account/wishlist" onClick={() => setAccountOpen(false)} className={`block px-4 py-2 text-sm font-semibold ${dropdownLinkText} ${dropdownItemHover}`}>
        Wishlist
      </Link>
      <button onClick={logout} className={`block w-full px-4 py-2 text-sm font-semibold text-[#e5b93b] hover:text-[#0b1320] hover:bg-white/20 rounded-lg transition-colors text-left`}>
        Sign out
      </button>
    </>
  );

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
            {me ? (
              <div ref={accountRef} className="relative">
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  className={`text-sm font-semibold flex items-center gap-1 ${linkColor} hover:text-gold`}
                >
                  My account
                </button>
                {accountOpen && (
                  <div className={`${dropdownBg} absolute right-0 mt-2 w-48 rounded-xl shadow-lg py-2 z-50`}>
                    {accountItems}
                  </div>
                )}
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => openCart(true)} className={`relative p-1.5 transition-colors ${cartColor}`} aria-label="Cart">
              <ShoppingCart className="h-6 w-6" />
              {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-gold px-1.5 text-xs font-bold text-navy">{count}</span>}
            </button>
            {me ? (
              <button onClick={logout} className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-navy hover:bg-gold-hover">
                Sign out
              </button>
            ) : (
              <Link to="/login" className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-navy hover:bg-gold-hover">
                Sign in
              </Link>
            )}
            {!me && (
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className={`p-1 text-2xl font-semibold md:hidden ${menuColor}`}
                aria-label="Menu"
              >
                {menuOpen ? '✕' : '☰'}
              </button>
            )}
            {menuOpen && (
              <div className="absolute right-4 top-16 z-50 bg-navy border border-white/10 rounded-lg shadow-xl py-3 min-w-[180px] md:hidden">
                <div className="flex flex-col gap-1">
                  <Link to="/" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Home</Link>
                  <Link to="/products" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Catalog</Link>
                  <Link to="/contact" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Contact</Link>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-gold">Sign in</Link>
                </div>
              </div>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}