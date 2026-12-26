import { Link } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';

export const Footer = () => {
  const { data: me } = useMe();
  const isLoggedIn = !!me;

  return (
    <footer className="bg-navy px-5 py-12 text-sm text-white/80 border-t border-white/10">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 text-lg font-black text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-black text-navy">HB</span>
            HBstudio
          </p>
          <p className="mt-3 text-white/70">A multi-category store. Authentic products, secure payments, nationwide delivery.</p>
        </div>
        <div>
          <p className="font-bold text-white">Quick links</p>
          <ul className="mt-3 space-y-1">
            <li><a href="/products" className="hover:text-gold">Catalog</a></li>
            <li><Link to="/contact" className="hover:text-gold">Contact</Link></li>
            {!isLoggedIn && (
              <li><Link to="/login" className="hover:text-gold">Sign in</Link></li>
            )}
            {isLoggedIn && (
              <li><Link to="/account" className="hover:text-gold">My account</Link></li>
            )}
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Get started</p>
          <div className="mt-3 flex flex-col gap-2">
            {!isLoggedIn && (
              <Link to="/register" className="rounded-full bg-gold px-4 py-2 text-center font-bold text-navy hover:bg-gold-hover">Create account</Link>
            )}
            <Link to="/products" className="rounded-full border border-white/30 px-4 py-2 text-center font-semibold text-white hover:bg-white/10">Shop catalog</Link>
          </div>
          <p className="mt-4 text-xs text-white/60">HBstudio · Lagos, Nigeria</p>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-6xl text-center text-xs text-white/50">© {new Date().getFullYear()} HBstudio. All rights reserved.</p>
    </footer>
  );
};