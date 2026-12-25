import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useContact } from '../../lib/contact';

export const Hero = () => {
  const { data } = useContact();

  return (
    <section className="bg-navy px-5 py-24 text-white">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl space-y-5">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Curated Quality</p>
        <h1 className="text-4xl font-black sm:text-5xl">Products That <br /><span className="text-gold">Stand Out.</span></h1>
        <p className="max-w-sm text-sm text-white/70">Explore premium products curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.</p>
        <div className="flex flex-wrap gap-3 text-sm font-bold">
          <Link to="/products" className="rounded-lg bg-gold px-6 py-3 text-navy hover:bg-gold-hover">Explore Catalog</Link>
          {data ? (
            <a href={data.whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/30 px-6 py-3">Chat on WhatsApp</a>
          ) : (
            <span className="rounded-lg border border-white/30 px-6 py-3 opacity-60">Chat on WhatsApp</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-white/60">
          <span className="rounded-full border border-white/20 px-3 py-1">Authentic</span>
          <span className="rounded-full border border-white/20 px-3 py-1">Secure payment</span>
          <span className="rounded-full border border-white/20 px-3 py-1">Nationwide delivery</span>
        </div>
      </motion.div>
    </section>
  );
};