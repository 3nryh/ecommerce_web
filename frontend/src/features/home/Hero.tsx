import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const slides = [
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=2000&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=2000&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=2000&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?q=80&w=2000&auto=format&fit=crop',
];

export function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="relative min-h-screen flex items-center text-white overflow-hidden bg-navy">
      <div className="absolute inset-0 z-0">
        <img src={slides[i]} alt="" className="h-full w-full object-cover opacity-30 transition-opacity duration-1000" />
        <div className="absolute inset-0 bg-navy/60"></div>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 mx-auto max-w-6xl px-5 space-y-6">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Curated Quality</p>
        <h1 className="text-5xl font-black sm:text-6xl">Products That <br /><span className="text-gold">Stand Out.</span></h1>
        <p className="max-w-sm text-sm text-white/80">Explore premium products curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.</p>
        <div className="flex flex-wrap gap-3 text-sm font-bold">
          <Link to="/products" className="rounded-lg bg-gold px-6 py-3 text-navy hover:bg-gold-hover">Explore Catalog</Link>
          <button className="rounded-lg border border-white/30 px-6 py-3 hover:bg-white/10">Contact Support</button>
        </div>
      </motion.div>
    </section>
  );
}