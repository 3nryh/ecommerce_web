const testimonials = [
  { name: "Chidi O.", location: "Ikeja, Lagos", text: "My order arrived in 4 days, perfectly packaged. The quality is exactly as described. Will definitely shop again.", rating: 5 },
  { name: "Amara K.", location: "Port Harcourt", text: "Finally, a Nigerian store that understands premium. The WhatsApp support was instant and helpful.", rating: 5 },
  { name: "Tunde B.", location: "Abuja", text: "Third purchase this year. Every product is authentic and exactly as described. Highly recommend.", rating: 5 },
  { name: "Ngozi E.", location: "Lekki, Lagos", text: "Bought a gift for my husband. He has not stopped talking about it. Worth every kobo.", rating: 5 },
  { name: "Ibrahim S.", location: "Kano", text: "Delivery to the North was seamless. The product arrived in perfect condition with all papers intact.", rating: 5 },
  { name: "Folake A.", location: "Ibadan", text: "The personal touch is unmatched. They even helped me pick the right size over WhatsApp voice note.", rating: 5 },
];

const ratingStars = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
<svg width="14" height="14" viewBox="0 0 24 24" fill="#cfb13f"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
`;

export const Testimonials = () => (
  <section className="w-full bg-navy py-16 border-t border-white/5">
    <div className="mx-auto max-w-6xl px-5 text-center">
      <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gold">Customer Reviews</p>
      <h2 className="mb-12 text-3xl font-black text-white">What They Say</h2>
      <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
        {testimonials.map((t) => (
          <div key={t.name} className="relative rounded-xl border border-white/10 bg-white/5 p-8 hover:bg-white/10 hover:border-gold/30 transition-all duration-300 flex flex-col h-full">
            <div className="absolute top-4 left-4 text-white/5 text-6xl italic">“</div>
            <div className="flex flex-wrap gap-1 mb-4">
              {ratingStars}
            </div>
            <p className="mb-6 text-sm text-white/80 leading-relaxed">“{t.text}”</p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-4 border-t border-white/5">
              <p className="text-sm font-bold text-white">{t.name}</p>
              <p className="text-xs font-bold text-gold">{t.location}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
