const faqs = [
  { q: "How do I place an order?", a: "Browse our catalog, select your piece, and complete your purchase securely right here on our site. Not sure which model fits you? Reach out on WhatsApp first — we are happy to answer questions and help you decide, but all orders are processed and paid for through the website." },
  { q: "What happens after I place an order?", a: "We inspect your watch one final time, package it in our signature box, and send you tracking details. Most orders leave our Lagos hub within 24 hours." },
  { q: "Can I see the watch before it ships?", a: "Absolutely. We send detailed photos and a short video of your exact piece before it leaves our hands. What you see is exactly what arrives at your door." },
  { q: "Do you help with strap sizing?", a: "Every order includes a complimentary sizing guide. If you need extra links removed or a strap swapped, we handle it at no cost before shipping." },
  { q: "What sets HBstudio apart?", a: "We are not a marketplace. Every watch is hand-inspected by our team, sourced from verified distributors, and delivered with a personal touch you will not find elsewhere." },
  { q: "How should I care for my new watch?", a: "Keep it away from magnets, wipe it down weekly with a soft cloth, and store it in the box when not in use. For automatic pieces, a watch winder keeps things running smoothly." },
];

export const Faq = () => (
  <section className="mx-auto max-w-3xl space-y-3 px-5 py-16">
    <h2 className="mb-6 text-center text-xl font-black text-[#333a4a]">Common Questions</h2>
    {faqs.map((f) => (
      <details key={f.q} className="rounded-xl border border-[#e8e4dc] bg-[#faf8f3] p-4">
        <summary className="cursor-pointer text-sm font-bold">{f.q}</summary>
        <p className="mt-2 text-sm text-gray-600">{f.a}</p>
      </details>
    ))}
  </section>
);
