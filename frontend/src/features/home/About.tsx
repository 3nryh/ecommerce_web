const promises = [
  ['Authenticated', 'Every product verified for genuine quality.'],
  ['Personal Service', 'Direct WhatsApp support. No bots, no queues.'],
  ['Nationwide', 'Delivered to your door, anywhere in Nigeria.'],
];

export const About = () => (
  <section className="mx-auto max-w-3xl px-5 py-16 text-center">
    <h2 className="mb-4 text-xl font-black text-navy">Our Story</h2>
    <p className="mb-8 text-sm text-gray-600">
      HBstudio started from a simple frustration: great products were either impossible to find in
      Nigeria, or came with ridiculous markups. We set out to fix that. Small team, personal service,
      authentic pieces. No shortcuts.
    </p>
    <div className="grid gap-6 sm:grid-cols-3">
      {promises.map(([title, desc]) => (
        <div key={title}>
          <h3 className="font-bold text-navy">{title}</h3>
          <p className="text-sm text-gray-500">{desc}</p>
        </div>
      ))}
    </div>
  </section>
);