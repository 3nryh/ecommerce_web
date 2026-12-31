import { ShieldCheck, MessageCircle, Truck, RotateCcw } from 'lucide-react';

const promises = [
  {
    title: 'Authenticated',
    desc: 'Every product verified for genuine quality.',
    Icon: ShieldCheck,
  },
  {
    title: 'Personal Service',
    desc: 'Direct WhatsApp support. No bots, no queues.',
    Icon: MessageCircle,
  },
  {
    title: 'Nationwide',
    desc: 'Delivered to your door, anywhere in Nigeria.',
    Icon: Truck,
  },
  {
    title: 'Easy Returns',
    desc: 'Hassle-free returns within 7 days of delivery.',
    Icon: RotateCcw,
  },
];

export const About = () => (
  <section className="w-full bg-navy py-16 border-t border-white/5">
    <div className="mx-auto max-w-6xl px-5 text-center">
      <p className="text-rise mb-4 text-xs font-bold uppercase tracking-widest text-gold">Who We Are</p>
      <h2 className="text-rise mb-10 text-3xl font-black text-white">Our Story</h2>
      <p className="text-rise mb-12 max-w-2xl mx-auto text-sm text-white/70 leading-relaxed">
        HBstudio started from a simple frustration: great products were either impossible to find in
        Nigeria, or came with ridiculous markups. We set out to fix that. From wears and jewelry to
        appliances and electronics, we bring you authentic products at fair prices. Small team, personal
        service, genuine pieces. No shortcuts.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
        {promises.map(({ title, desc, Icon }) => (
          <div key={title} className="relative group rounded-xl border border-white/10 bg-white/5 p-8 hover:bg-white/10 hover:border-gold/30 transition-all duration-300 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 group-hover:bg-amber-500/20 transition-colors duration-300">
              <Icon className="w-5 h-5 text-gold" />
            </div>
            <h3 className="text-rise mb-2 font-bold text-white">{title}</h3>
            <p className="text-rise text-sm text-white/60 text-center leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
