import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const slides = [
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1491553895911-0055eca6402d?q=80&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=2400&auto=format&fit=crop',
];

export function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="relative min-h-[540px] lg:min-h-[600px] overflow-hidden bg-charcoal">
      <div className="absolute inset-0 z-0">
        <img src={slides[i]} alt="" className="h-full w-full object-cover opacity-25 transition-opacity duration-1000" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/80 to-charcoal/50"></div>
      </div>
      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-10">
        <div className="h-full flex flex-col justify-between py-10 lg:py-12 lg:flex-row lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl self-center lg:self-end lg:mb-10"
          >
            <div className="flex items-center gap-2.5 text-xs tracking-[0.2em] uppercase text-amber-400">
              <span className="h-px w-8 bg-amber-400"></span>
              Curated Quality
            </div>
            <h1 className="mt-3 text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] font-semibold text-white">
              Products That <br /><span className="text-amber-400">Stand Out.</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-200/90 max-w-md leading-relaxed">
              Explore premium products curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/products" className="rounded-lg bg-amber-400 px-6 py-3 font-bold text-charcoal hover:bg-amber-300">Explore Catalog</Link>
              <a href="https://wa.me/2349069998852" target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/30 px-6 py-3 font-semibold text-white/90 hover:bg-white/10">Chat on WhatsApp</a>
            </div>
            <div className="mt-8 flex items-center gap-5 pt-4 text-xs text-slate-300/90">
              <span>✦ Authentic</span>
              <span>🛡 Insured Delivery</span>
              <span>Nationwide</span>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 w-full max-w-[310px] lg:mt-0 lg:ml-auto lg:self-end"
          >
            <div className="bg-white text-slate-900 rounded-xl p-5 shadow-2xl border border-slate-200/80" style={{ fontFamily: 'cursive' }}>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse"></span>
                <span className="text-xs font-bold uppercase tracking-widest text-navy" style={{ fontFamily: 'sans-serif' }}>Daily Drops</span>
              </div>
              <h3 className="mt-2.5 text-lg font-semibold leading-snug text-navy" style={{ fontFamily: 'cursive' }}>Fresh Pieces Arrive Every Day.</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600" style={{ fontFamily: 'cursive' }}>Handpicked multi-category drops, restocks, and limited runs—built for everyday rotation.</p>
              <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400" style={{ fontFamily: 'cursive' }}>
                Check back daily — the best pieces go first.{' '}
                <Link to="/products" className="font-semibold text-amber-600 hover:underline" style={{ fontFamily: 'sans-serif' }}>View newest →</Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}