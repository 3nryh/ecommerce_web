const promises = [
  ['Authenticated', 'Every product verified for genuine quality.'],
  ['Personal Service', 'Direct WhatsApp support. No bots, no queues.'],
  ['Nationwide', 'Delivered to your door, anywhere in Nigeria.'],
  ['Easy Returns', 'Hassle-free returns within 7 days of delivery.'],
];

export const About = () => (
  <section className="w-full bg-navy py-16">
    <div className="mx-auto max-w-6xl px-5 text-center">
      <h2 className="mb-4 text-xl font-black text-white">Our Story</h2>
      <p className="mb-8 text-sm text-white/70">
        HBstudio started from a simple frustration: great products were either impossible to find in
        Nigeria, or came with ridiculous markups. We set out to fix that. From wears and jewelry to
        appliances and electronics, we bring you authentic products at fair prices. Small team, personal
        service, genuine pieces. No shortcuts.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
        {promises.map(([title, desc]) => (
          <div key={title} className="rounded-xl border border-white/10 bg-white/5 p-6">
            <h3 className="mb-2 font-bold text-white">{title}</h3>
            <p className="text-sm text-white/60">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);