import { useContact } from '../../lib/contact';

export const Footer = () => {
  const { data } = useContact();

  return (
    <footer className="bg-navy px-5 py-12 text-sm text-white/80">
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
            <li><a href="/contact" className="hover:text-gold">Contact</a></li>
            <li><a href="/login" className="hover:text-gold">Sign in</a></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Get started</p>
          <div className="mt-3 flex flex-col gap-2">
            <a href="/register" className="rounded-full bg-gold px-4 py-2 text-center font-bold text-navy hover:bg-gold-hover">Create account</a>
            <a href="/products" className="rounded-full border border-white/30 px-4 py-2 text-center font-semibold text-white hover:bg-white/10">Shop catalog</a>
          </div>
          {data && <p className="mt-4 text-xs text-white/60">{data.phone} · Lagos, Nigeria</p>}
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-6xl text-center text-xs text-white/50">© {new Date().getFullYear()} HBstudio. All rights reserved.</p>
    </footer>
  );
};