import { Card } from '../../components/ui/Card';

const testimonials = [
  { name: "Chidi O.", location: "Ikeja, Lagos", text: "My Apex Automatic arrived in 4 days. The packaging felt like unboxing a ₦500k watch.", rating: 5 },
  { name: "Amara K.", location: "Port Harcourt", text: "Finally, a Nigerian store that understands premium. The WhatsApp support was instant.", rating: 5 },
  { name: "Tunde B.", location: "Abuja", text: "Third purchase this year. Every piece is authenticated and exactly as described.", rating: 5 },
  { name: "Ngozi E.", location: "Lekki, Lagos", text: "Bought the Summit Gold for my husband. He has not stopped talking about it. Worth every kobo.", rating: 5 },
  { name: "Ibrahim S.", location: "Kano", text: "Delivery to the North was seamless. The watch arrived in perfect condition with all papers intact.", rating: 5 },
  { name: "Folake A.", location: "Ibadan", text: "The personal touch is unmatched. They even helped me pick the right size over WhatsApp voice note.", rating: 5 },
];

export const Testimonials = () => (
  <section className="bg-navy px-5 py-16 text-white/80">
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
