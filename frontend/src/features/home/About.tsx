const promises = [
  {
    title: 'Authenticated',
    desc: 'Every product verified for genuine quality.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#cfb13f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    title: 'Personal Service',
    desc: 'Direct WhatsApp support. No bots, no queues.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#cfb13f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 12v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5z" />
        <path d="M3 17v-5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5z" />
      </svg>
    ),
  },
  {
    title: 'Nationwide',
    desc: 'Delivered to your door, anywhere in Nigeria.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#cfb13f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10v4c0 1-1 2-2 2h-2c-1 0-2-1-2-2v-4c0-1-1-2-2-2h-2c-1 0-2 1-2 2v4c0 1-1 2-2 2H7c-1 0-2-1-2-2v-4c0-1-1-2-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3z" />
        <path d="m9 8 1.5 1.5L14 11l3-3L21 8z" />
      </svg>
    ),
  },
  {
    title: 'Easy Returns',
    desc: 'Hassle-free returns within 7 days of delivery.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#cfb13f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 4l4 6m0 0L4 10m9 14l9-9" />
        <path d="M4 10l2 4m-2-4L8 14m-4-4L4 10z" />
      </svg>
    ),
  },
];

const ratingStars = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
`;

export const About = () => (
  <section className="w-full bg-navy py-16 border-t border-white/5">
    <div className="mx-auto max-w-6xl px-5 text-center">
      <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gold">Who We Are</p>
      <h2 className="mb-10 text-3xl font-black text-white">Our Story</h2>
      <p className="mb-12 max-w-2xl mx-auto text-sm text-white/70 leading-relaxed">
        HBstudio started from a simple frustration: great products were either impossible to find in
        Nigeria, or came with ridiculous markups. We set out to fix that. From wears and jewelry to
        appliances and electronics, we bring you authentic products at fair prices. Small team, personal
        service, genuine pieces. No shortcuts.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
        {promises.map((p) => (
          <div key={p.title} className="relative group rounded-xl border border-white/10 bg-white/5 p-8 hover:bg-white/10 hover:border-gold/30 transition-all duration-300">
            <div className="mb-4">{p.icon}</div>
            <h3 className="mb-2 font-bold text-white">{p.title}</h3>
            <p className="text-sm text-white/60 leading-relaxed">{p.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
