import { useState } from 'react';
import { api } from '../../lib/api';

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setStatus(null);
    const response = await api.contact.$post({ json: form });
    if (!response.ok) {
      setStatus('Unable to send your message. Please try again.');
    } else {
      setStatus('Message received. Thank you.');
      setForm({ name: '', email: '', message: '' });
    }
    setSending(false);
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-black">Contact us</h1>
      <form className="space-y-3" onSubmit={submit}>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className="w-full border p-3" />
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Your email" className="w-full border p-3" />
        <textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="How can we help?" rows={5} className="w-full border p-3" />
        <button disabled={sending} className="bg-[#333a4a] px-5 py-3 text-white disabled:opacity-40">{sending ? 'Sending…' : 'Send message'}</button>
      </form>
      {status && <p className="text-sm">{status}</p>}
    </div>
  );
}