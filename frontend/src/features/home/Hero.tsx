import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useMe } from '../../hooks/useMe';
import { authClient } from '../../lib/authClient';

const slides = [
  'https://images.unsplash.com/photo-1776566347746-1bb7dcaa12d3?fm=jpg&q=95&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  'https://img.magnific.com/free-photo/leather-suitcase-packed-with-shoes-clothes_23-2149433978.jpg?semt=ais_hybrid&w=2400&q=100',
  'https://images.unsplash.com/photo-1570222094114-d054a817e56b?ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=95&w=2400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1559563458-527698bf5295?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA=',
];

export function Hero() {
  const { data: me } = useMe();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, []);
  const handleSignOut = async () => {
    await authClient.signOut();
    localStorage.removeItem('hb_token');
    window.location.assign('/');
  };
  return (
    <section className="relative h-screen flex flex-col lg:flex-row lg:items-center text-white overflow-hidden bg-navy">
      <div className="absolute inset-0 z-0">
        <img src={slides[i]} alt="" className="h-full w-full object-cover opacity-30 transition-opacity duration-1000" />
        <div className="absolute inset-0 bg-navy/45"></div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto max-w-6xl px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-[14px] lg:gap-16 pt-16 lg:pt-16 hero-zoom"
      >
        <div className="flex items-center justify-between lg:hidden">
            <p className="text-rise text-xs font-bold uppercase tracking-widest text-gold">Curated Quality</p>
            <Link to="/products" className="w-[130px] shrink-0">
              <div className="rotate-[2deg] bg-white rounded-lg border-t-2 border-gold shadow-lg p-2 text-navy">
                <p className="text-rise text-[11px] font-bold leading-tight">📌 Daily Drops</p>
                <p className="text-rise text-[10px] text-stone-600 leading-tight">Fresh pieces →</p>
              </div>
            </Link>
          </div>
          <div className="space-y-6 max-w-xl">
            <p className="hidden lg:block text-rise text-xs font-bold uppercase tracking-widest text-gold">Curated Quality</p>
            <h1 className="text-rise text-4xl font-black sm:text-5xl mt-4 lg:mt-0">Products That <br /><span className="text-gold">Stand Out.</span></h1>
          <p className="text-rise max-w-sm text-sm text-white/80">Explore premium products curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.</p>
          <div className="flex flex-wrap gap-3 text-sm font-bold mt-4 sm:mt-0">
            <Link to="/products" className="rounded-lg bg-gold px-6 py-3 text-navy hover:bg-gold-hover">Explore Catalog</Link>
            {me ? (
              <button onClick={handleSignOut} className="inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-3 hover:bg-white/10">Sign out</button>
            ) : (
              <a href="/login" className="inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-3 hover:bg-white/10">Sign in</a>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-white/60 border-t border-white/10 pt-4 mt-6">
            <span className="rounded-full border border-white/20 px-3 py-1">Authentic</span>
            <span className="rounded-full border border-white/20 px-3 py-1">Secure payment</span>
            <span className="rounded-full border border-white/20 px-3 py-1">Nationwide delivery</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="hidden lg:flex lg:w-80 max-w-sm w-full rotate-3 hover:rotate-0 transition-transform"
        >
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden font-sans">
            <div className="h-1 bg-gold"></div>
            <div className="p-6 space-y-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl shrink-0">📌</span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-navy">Daily Drops</span>
                    <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-navy">Live</span>
                  </div>
                  <h3 className="text-rise text-lg font-black text-navy">Fresh Pieces Arrive Every Day.</h3>
                  <p className="text-rise text-sm text-stone-600">Handpicked multi-category drops, restocks, and limited runs—built for everyday rotation.</p>
                </div>
              </div>
              <p className="text-rise text-xs text-stone-400 border-t border-stone-100 pt-3">
                Check back daily — the best pieces go first.{' '}
                <Link to="/products" className="text-gold font-semibold hover:underline">View newest →</Link>
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
