import { Link } from '@tanstack/react-router';
import { Heart, ShoppingCart, Menu, X } from 'lucide-react';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useWishlist } from '../../store/wishlist';
import { useState, useRef, useEffect } from 'react';

export function Header({ overlay = false }: { overlay?: boolean } = {}) {
  const { data: me } = useMe();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const wishCount = useWishlist((s) => s.items.length);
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

  const headerBg = overlay
    ? 'h-16 absolute top-0 left-0 right-0 z-50'
    : 'h-16 bg-[#0b1320] border-b border-white/10 sticky top-0 z-40 shadow-sm';

  const brandColor = 'text-white';
  const linkColor = 'text-white hover:text-[#e5b93b]';
  const cartColor = 'text-white hover:text-[#e5b93b]';
  const menuColor = 'text-white';

  const dropdownBg = 'bg-[#0b1320] border border-white/10';
  const dropdownItemHover = 'hover:bg-white/10';
  const dropdownLinkText = 'text-white hover:text-[#e5b93b]';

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

  const mobileDrawer = (
    <div className="fixed top-16 left-0 right-0 z-50 bg-[#0b1320] border-b border-white/10 shadow-xl">
      <div className="flex flex-col gap-1 py-4 px-4">
        <Link to="/" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
          Home
        </Link>
        <Link to="/products" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
          Catalog
        </Link>
        <Link to="/contact" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
          Contact
        </Link>
        {me ? (
          <>
            <Link to="/account/profile" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
              My account
            </Link>
            <Link to="/account/orders" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
              Orders
            </Link>
            <Link to="/account/wishlist" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
              Wishlist
            </Link>
            <button onClick={logout} onClickCapture={() => setMenuOpen(false)} className="w-full text-left px-4 py-2 text-sm font-semibold text-[#e5b93b] hover:bg-white/10 rounded-lg transition-colors">
              Sign out
            </button>
          </>
        ) : (
          <Link to="/login" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 hover:text-[#e5b93b] rounded-lg">
            Sign in
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      <header className={headerBg}>
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5b93b] text-xs font-black text-[#0b1320]">HB</span>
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
                  className={`text-sm font-semibold flex items-center gap-1 ${linkColor} hover:text-[#e5b93b]`}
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
              {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#e5b93b] px-1.5 text-xs font-bold text-[#0b1320]">{count}</span>}
            </button>
            <Link to="/account/wishlist" className={`relative p-1.5 transition-colors ${cartColor}`} aria-label="Wishlist">
              <Heart className="h-6 w-6" />
              {wishCount > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#e5b93b] px-1.5 text-xs font-bold text-[#0b1320]">{wishCount}</span>}
            </Link>
            {me ? (
              <button onClick={logout} className={`rounded-full bg-[#e5b93b] px-3 py-1 text-sm font-semibold text-[#0b1320] hover:bg-[#b38910]`}>
                Sign out
              </button>
            ) : (
              <Link to="/login" className={`rounded-full bg-[#e5b93b] px-3 py-1 text-sm font-semibold text-[#0b1320] hover:bg-[#b38910]`}>
                Sign in
              </Link>
            )}
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className={`p-1 text-2xl font-semibold md:hidden ${menuColor}`}
              aria-label="Menu"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </nav>
      </header>
      {menuOpen && mobileDrawer}
    </>
  );
}
