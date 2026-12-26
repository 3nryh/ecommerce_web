import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'How do I place an order on HBstudio?',
    a: "Browse our catalog, add your items to your cart, and check out seamlessly — or tap our direct WhatsApp support if you'd like personal assistance confirming sizing, availability, or custom requests before paying.",
  },
  {
    q: 'How do I know every item I buy is 100% authentic?',
    a: "Every piece in our store goes through strict quality and authenticity verification before it is listed or dispatched. We source directly from trusted suppliers and never sell knockoffs or unverified items.",
  },
  {
    q: 'Can I request a live photo or video of my item before dispatch?',
    a: "Yes! Once your order is confirmed, our team can share real-time photos or a quick WhatsApp voice/video note of your exact item being packed so you know exactly what is arriving.",
  },
  {
    q: 'How long does delivery take within Lagos and to other states in Nigeria?',
    a: "Orders within Lagos typically arrive within 24–48 hours. Nationwide deliveries to Abuja, Port Harcourt, Kano, and other states take 2–5 business days via trusted courier partners, with tracking updates sent straight to you.",
  },
  {
    q: 'What is your return and exchange policy?',
    a: "We offer hassle-free returns and exchanges within 7 days of delivery for items in their original, unused condition with all tags and packaging intact. Reach out to our team on WhatsApp and we will guide you through it quickly.",
  },
  {
    q: "What if I'm looking for a specific item that isn't currently in your catalog?",
    a: "Send us a message on WhatsApp with a photo or description of what you need. Our small team specializes in sourcing genuine, hard-to-find pieces at fair prices without inflated markups.",
  },
];

export const Faq = () => {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="w-full bg-navy py-16 border-t border-white/5">
      <div className="mx-auto max-w-3xl px-5">
        <p className="mb-4 text-center text-xs font-bold uppercase tracking-widest text-gold">Support &amp; FAQ</p>
        <h2 className="mb-10 text-center text-3xl font-black text-white">Common Questions</h2>
        <div className="space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-sm font-bold text-white">{f.q}</span>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/30 text-gold transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                    <ChevronDown size={16} />
                  </span>
                </button>
                <div className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm leading-relaxed text-white/70">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
