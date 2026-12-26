const faqs = [
  { q: "How do I place an order?", a: "Browse our catalog, select your item, and complete your purchase securely right here on our site. Not sure which product fits you? Reach out on WhatsApp first — we are happy to answer questions and help you decide, but all orders are processed and paid for through the website." },
  { q: "What happens after I place an order?", a: "We inspect your item one final time, package it carefully, and send you tracking details. Most orders leave our Lagos hub within 24 hours." },
  { q: "Can I see the product before it ships?", a: "Absolutely. We send detailed photos and a short video of your exact item before it leaves our hands. What you see is exactly what arrives at your door." },
  { q: "Do you offer free delivery?", a: "Delivery is calculated at checkout based on your location. We offer nationwide delivery anywhere in Nigeria, and free shipping on orders above ₦100,000." },
  { q: "What is your return policy?", a: "We offer hassle-free returns within 7 days of delivery for items in their original condition and packaging. Contact us on WhatsApp to start a return." },
  { q: "What sets HBstudio apart?", a: "We are not a marketplace. Every product is hand-inspected by our team, sourced from verified distributors, and delivered with a personal touch you will not find elsewhere." },
];

export const Faq = () => (
  <section className="mx-auto max-w-3xl space-y-3 px-5 py-16">
    <h2 className="mb-6 text-center text-xl font-black text-white">Common Questions</h2>
    {faqs.map((f) => (
      <details key={f.q} className="rounded-xl border border-white/10 bg-white/5 p-4">
        <summary className="cursor-pointer text-sm font-bold text-white">{f.q}</summary>
        <p className="mt-2 text-sm text-white/70">{f.a}</p>
      </details>
    ))}
  </section>
);