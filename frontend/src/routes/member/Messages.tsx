import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { ChevronRight, Mail, X } from 'lucide-react';

type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  status: string;
  productId?: string | null;
  productTitle?: string | null;
  productSlug?: string | null;
  adminReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
};

export function Messages() {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Message | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const res = await api.contact.messages.$get();
        if (res.ok) setMsgs(await res.json());
        else setError('Failed to load messages.');
      } catch { setError('Failed to load messages.'); } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Spinner />;
  if (error) return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error}</p>
      <button onClick={() => window.location.reload()} className="mt-4 inline-block rounded-full bg-[#e5b93b] px-6 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">Retry</button>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <section className="bg-[#0b1320] border-b border-white/10 py-8">
        <div className="max-w-5xl mx-auto px-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">MY ACCOUNT</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Messages</h1>
          <p className="mt-2 text-sm text-slate-400">Your inquiries and our replies.</p>
        </div>
      </section>

      <div className="mt-8 flex flex-col lg:flex-row gap-6">
        <div className="lg:w-1/3 border border-slate-200 rounded-2xl bg-white shadow-sm flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-[#0b1320]">Inbox</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold bg-amber-50 text-amber-700`}>{msgs.filter((m) => m.status === 'new').length} new</span>
          </div>
          <div className="overflow-y-auto">
            {msgs.length === 0 ? (
              <div className="p-8 text-center">
                <Mail className="h-10 w-10 mx-auto text-slate-400 mb-2" />
                <p className="text-sm text-slate-500">No messages yet.</p>
                <Link to="/products" className="mt-3 inline-block rounded-full bg-[#e5b93b] px-5 py-2 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">Browse Catalog</Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {msgs.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setOpen(m)}
                    className="w-full p-4 text-left hover:bg-slate-50 flex justify-between items-start border-b border-slate-50 last:border-0"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[#0b1320] text-sm truncate">{m.name}</p>
                      <p className="text-xs text-slate-500 truncate">{m.email}</p>
                      {m.productTitle && (
                        <p className="mt-1 text-[10px] font-bold text-[#b47d11] truncate">Re: {m.productTitle}</p>
                      )}
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2">{m.message}</p>
                    </div>
                    <div className="ml-3 flex-shrink-0">
                      <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${m.status === 'new' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'}`}>
                        {m.status === 'new' ? 'New' : 'Replied'}
                      </span>
                      {m.adminReply && <ChevronRight className="ml-2 h-3 w-3 text-slate-400" />}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
          {open ? (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <button onClick={() => setOpen(null)} className="p-1.5 text-slate-500 hover:text-[#0b1320]"><X className="h-5 w-5" /></button>
                  <h2 className="font-bold text-[#0b1320]">{open.name}</h2>
                  <p className="text-sm text-slate-600">{open.email}</p>
                </div>
                <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${open.status === 'new' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'}`}>
                  {open.status === 'new' ? 'New' : 'Replied'}
                </span>
              </div>
              {open.productTitle && (
                <p className="text-[10px] font-bold text-[#b47d11] mb-3">Product: {open.productTitle}</p>
              )}
              <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase mb-1">Your message</p>
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{open.message}</p>
              </div>
              {open.adminReply ? (
                <div className="bg-[#0b1320] text-white rounded-xl p-4 mb-6 border border-[#0b1320]/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold text-[#e5b93b]">HBstudio Reply</span>
                    {open.repliedAt && <span className="text-xs text-slate-400">{new Date(open.repliedAt).toLocaleString()}</span>}
                  </div>
                  <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{open.adminReply}</p>
                </div>
              ) : (
                <div className="text-slate-400 text-sm mt-2">Awaiting our reply.</div>
              )}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-slate-500">
              <Mail className="h-12 w-12 mb-2 opacity-40" />
              <p>Select a message to read.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
