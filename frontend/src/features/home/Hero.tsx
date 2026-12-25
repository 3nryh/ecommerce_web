import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';

export function Hero() {

  return (
    <section className="relative px-5 py-24 text-white overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="relative h-full w-full bg-[url('https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-navy/70"></div>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 mx-auto max-w-6xl space-y-6">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Curated Quality</p>
        <h1 className="text-4xl font-black sm:text-5xl">Products That <br /><span className="text-gold">Stand Out.</span></h1>
        <p className="max-w-sm text-sm text-white/80">Explore premium products curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.</p>
        <div className="flex flex-wrap gap-3 text-sm font-bold">
          <Link to="/products" className="rounded-lg bg-gold px-6 py-3 text-navy hover:bg-gold-hover">Explore Catalog</Link>
          <button className="rounded-lg border border-white/30 px-6 py-3 hover:bg-white/10">Contact Support</button>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-white/60 border-t border-white/10 pt-4 mt-6">
          <span className="rounded-full border border-white/20 px-3 py-1">Authentic</span>
          <span className="rounded-full border border-white/20 px-3 py-1">Secure payment</span>
          <span className="rounded-full border border-white/20 px-3 py-1">Nationwide delivery</span>
        </div>
      </motion.div>
    </section>
  );
}