import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useMe } from '../../hooks/useMe';
import { Send, Lock } from 'lucide-react';

export const ContactSection = () => {
  const [form, setForm] = useState({ name: '', contact: '', message: '' });
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const { data: me, isLoading } = useMe();

  useEffect(() => {
    if (me && !form.name) {
      setForm((prev) => ({ ...prev, name: me.name ?? '', contact: me.email }));
    }
  }, [me, form.name]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setStatus(null);
    try {
      const response = isLoggedIn && me
        ? await api.account.messages.$post({
            json: { message: form.message },
          })
        : await api.contact.$post({
            json: { name: form.name, email: form.contact, message: form.message },
          });
      if (!response.ok) throw new Error('Failed');
      setStatus('Message received. Thank you — we will get back to you soon.');
      setForm({ name: '', contact: '', message: '' });
    } catch {
      setStatus('Unable to send your message. Please try again.');
    } finally {
      setSending(false);
    }
  }

  if (isLoading) {
    return null;
  }

  const isLoggedIn = !!me;

  return (
    <section id="contact" className="scroll-mt-16 w-full bg-navy py-16 border-b border-white/10">
      <div className="mx-auto max-w-4xl px-4">
        <div className="mb-10 text-center">
          <p className="text-rise mb-4 text-xs font-bold uppercase tracking-widest text-[#b4860b]">Get In Touch</p>
          <h2 className="text-rise text-3xl font-black text-white">Send Us a Message</h2>
          <p className="text-rise mt-2 text-sm text-slate-300">Fill in the form and our team will get back to you promptly.</p>
        </div>

        {!isLoggedIn && (
          <div className="mb-8 p-4 rounded-xl bg-white/5 border border-white/10 text-center text-sm text-slate-300">
            <p>
              Please{' '}
              <a
                href="/login?redirect=/contact"
                className="text-[#e5b93b] font-semibold hover:underline transition-colors"
              >
                sign in
              </a>{' '}
              to send us a message. Your message will be tracked against your account.
            </p>
          </div>
        )}

        <form
          onSubmit={submit}
          className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 p-8 shadow-sm"
        >
          <div className="space-y-4">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold text-slate-200">
                Full Name
              </label>
              <input
                id="contact-name"
                required
                readOnly={isLoggedIn}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className={`w-full rounded-lg border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                  isLoggedIn ? 'bg-white/10 opacity-75 cursor-not-allowed select-none' : ''
                }`}
              />
              {isLoggedIn && <p className="text-rise mt-1 flex items-center gap-1 text-xs text-slate-400"><Lock className="h-3 w-3" /> Linked to your signed-in account</p>}
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold text-slate-200">
                Email
              </label>
              <input
                id="contact-email"
                required
                type="email"
                readOnly={isLoggedIn}
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="you@example.com"
                className={`w-full rounded-lg border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                  isLoggedIn ? 'bg-white/10 opacity-75 cursor-not-allowed select-none' : ''
                }`}
              />
              {isLoggedIn && <p className="text-rise mt-1 flex items-center gap-1 text-xs text-slate-400"><Lock className="h-3 w-3" /> Linked to your signed-in account</p>}
            </div>
            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold text-slate-200">
                Message
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help?"
                className="w-full resize-y rounded-lg border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>
          <button disabled={sending || !isLoggedIn} type="submit" className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-bold text-navy transition hover:bg-gold-hover disabled:opacity-50">
            {sending ? 'Sending…' : (<><Send className="h-4 w-4" /> Send Message</>)}
          </button>
          {status && <p className="text-rise mt-4 text-sm text-slate-300">{status}</p>}
        </form>
      </div>
    </section>
  );
};
