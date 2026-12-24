import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { WHATSAPP_URL } from '../../components/layout/WhatsAppButton';

export const Hero = () => (
  <section className="bg-[#333a4a] px-5 py-24 text-white">
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl space-y-5">
      <p className="text-xs font-bold uppercase tracking-widest text-[#c9a96e]">Handcrafted Precision</p>
      <h1 className="text-4xl font-black sm:text-5xl">Timepieces That <br /><span className="text-[#c9a96e]">Command Respect.</span></h1>
      <p className="max-w-sm text-sm text-white/70">Explore premium wristwear curated for modern style and reliability. Delivered straight to your doorstep across Nigeria.</p>
      <div className="flex flex-wrap gap-3 text-sm font-bold">
        <Link to="/products" className="rounded-lg bg-[#e8e4dc] px-6 py-3 text-[#16181d]">Explore Catalog</Link>
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/30 px-6 py-3">Chat on WhatsApp</a>
      </div>
    </motion.div>
  </section>
);
