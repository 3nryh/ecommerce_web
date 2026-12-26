import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Phone, Mail, MapPin, Clock, MessageCircle, Send, ChevronRight } from 'lucide-react';

export const ContactSection = () => {
  const [whatsappUrl, setWhatsappUrl] = useState('https://wa.me/');
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.contact.$get()
      .then((r) => r.json())
      .then((d: { phone?: string; whatsappUrl?: string }) => {
        if (d.whatsappUrl) setWhatsappUrl(d.whatsappUrl);
      })
      .catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const response = await api.contact.$post({
        json: { name: form.name, email: form.phone, message: form.message },
      });
      if (!response.ok) throw new Error('Failed');
      setStatus('Message received. Thank you — we will get back to you soon.');
      setForm({ name: '', phone: '', message: '' });
    } catch {
      setStatus('Unable to send your message. Please try again or message us on WhatsApp.');
    } finally {
      setSending(false);
    }
  }

  const contactItems = [
    { icon: Phone, label: 'Phone', value: '+234 803 000 0000', href: 'tel:+2348030000000' },
    { icon: Mail, label: 'Email', value: 'hello@hbstudio.com', href: 'mailto:hello@hbstudio.com' },
    { icon: Clock, label: 'Business Hours', value: 'Mon – Sat, 9:00 AM – 6:00 PM WAT', href: null },
    { icon: MapPin, label: 'Lagos Hub', value: 'Lekki Phase 1, Lagos', href: null },
  ];

  return (
    <section id="contact" className="w-full bg-navy py-16 border-t border-white/10">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mb-10 text-center">
          <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gold">Get In Touch</p>
          <h2 className="text-3xl font-black text-white">We&apos;re Here to Help</h2>
          <p className="mt-2 text-sm text-white/70">Reach us directly or send a quick inquiry — we respond fast.</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Left: contact info + quick form */}
          <div className="space-y-6">
            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-4 rounded-xl border border-gold/30 bg-amber-500/10 p-4 transition hover:bg-amber-500/20 hover:border-gold/60"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-navy">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold text-white">Chat on WhatsApp</span>
                  <span className="block text-xs text-white/70">Personal assistance, sizing &amp; availability</span>
                </span>
                <ChevronRight className="h-5 w-5 text-gold transition-transform group-hover:translate-x-1" />
              </a>

              <div className="grid gap-3 sm:grid-cols-2">
                {contactItems.map((item) => {
                  const Icon = item.icon;
                  const content = (
                    <>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 border border-white/10 text-gold">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] uppercase tracking-widest text-white/50">{item.label}</span>
                        <span className="block text-sm font-semibold text-white">{item.value}</span>
                      </span>
                    </>
                  );
                  return item.href ? (
                    <a key={item.label} href={item.href} className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10">
                      {content}
                    </a>
                  ) : (
                    <div key={item.label} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={submit} className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-6">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className="w-full rounded border border-white/10 bg-navy/60 p-3 text-sm text-white placeholder-white/40 focus:border-gold/50 focus:outline-none" />
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone / Email" className="w-full rounded border border-white/10 bg-navy/60 p-3 text-sm text-white placeholder-white/40 focus:border-gold/50 focus:outline-none" />
              <textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="How can we help?" rows={3} className="w-full rounded border border-white/10 bg-navy/60 p-3 text-sm text-white placeholder-white/40 focus:border-gold/50 focus:outline-none" />
              <button disabled={sending} type="submit" className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-bold text-navy transition hover:bg-gold-hover disabled:opacity-50">
                {sending ? 'Sending…' : (<><Send className="h-4 w-4" /> Send Message</>)}
              </button>
              {status && <p className="text-sm text-white/80">{status}</p>}
            </form>
          </div>

          {/* Right: location & map */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
              <iframe
                title="HBstudio Lagos location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3962.2!2d3.3745!3d6.4595!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwMjsnMjEuMiJOIDDCozI3JzEyLjUi!5e0!3m2!1sen!2sNG!4v1700000000000!5m2!1sen!2sNG"
                className="h-[320px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-6">
              <p className="text-sm font-bold text-white">HBstudio · Lagos Hub</p>
              <p className="mt-2 text-sm text-white/70 leading-relaxed">
                Lekki Phase 1, Lagos, Nigeria. Nationwide dispatch via trusted couriers with tracking updates to your door.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
