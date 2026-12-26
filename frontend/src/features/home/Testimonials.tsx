import { Card } from '../../components/ui/Card';

const testimonials = [
  { name: "Chidi O.", location: "Ikeja, Lagos", text: "My order arrived in 4 days, perfectly packaged. The quality is exactly as described. Will definitely shop again.", rating: 5 },
  { name: "Amara K.", location: "Port Harcourt", text: "Finally, a Nigerian store that understands premium. The WhatsApp support was instant and helpful.", rating: 5 },
  { name: "Tunde B.", location: "Abuja", text: "Third purchase this year. Every product is authentic and exactly as described. Highly recommend.", rating: 5 },
  { name: "Ngozi E.", location: "Lekki, Lagos", text: "Bought a gift for my husband. He has not stopped talking about it. Worth every kobo.", rating: 5 },
  { name: "Ibrahim S.", location: "Kano", text: "Delivery to the North was seamless. The product arrived in perfect condition with all papers intact.", rating: 5 },
  { name: "Folake A.", location: "Ibadan", text: "The personal touch is unmatched. They even helped me pick the right size over WhatsApp voice note.", rating: 5 },
];

export const Testimonials = () => (
  <section className="bg-navy w-full py-16 text-white/80">
    <h2 className="mb-8 text-center text-xl font-black text-white">What They Say</h2>
    <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
      {testimonials.map((t) => (
        <Card key={t.name} className="border-white/10 bg-white/5">
          <p className="mb-3 text-sm text-white/80">“{t.text}”</p>
          <p className="text-xs font-bold text-gold">{t.name}, {t.location}</p>
        </Card>
      ))}
    </div>
  </section>
);
