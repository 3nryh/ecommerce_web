import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { ChevronRight, Mail, Send, X } from 'lucide-react';

type Thread = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  adminReply: string | null;
  repliedAt: string | null;
  status: string;
  createdAt: string;
  replies: {
    id: string;
    senderRole: 'user' | 'admin';
    body: string;
    createdAt: string;
  }[];
  lastActivity: string;
};

type ReplyInput = {
  message: string;
  threadId?: string;
  productId?: string;
  productTitle?: string;
  productImage?: string;
  productPrice?: string;
};

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

export function Messages() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [openThread, setOpenThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState<ReplyInput>({ message: '' });
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const res = await api.account.messages.$get();
        if (res.ok) {
          const data: Thread[] = await res.json();
          setThreads(data);
          if (!openThread && data.length > 0) setOpenThread(data[0]);
        } else {
          setError('Failed to load messages.');
        }
      } catch {
        setError('Failed to load messages.');
      } finally { setLoading(false); }
    })();
  }, [openThread]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [openThread]);

  const loadThreads = async () => {
    const res = await api.account.messages.$get();
    if (res.ok) setThreads(await res.json());
  };

  const sendReply = async () => {
    if (!replyInput.message.trim()) return;
    setSending(true);
    setSendStatus(null);
    try {
      const body: ReplyInput = { message: replyInput.message.trim() };
      if (openThread) {
        body.threadId = openThread.id;
      } else {
        body.productId = undefined;
        body.productTitle = undefined;
        body.productImage = undefined;
        body.productPrice = undefined;
      }
      const res = await api.account.messages.$post({ json: body });
      if (!res.ok) throw new Error('Failed to send');
      const data = await res.json();
      setReplyInput({ message: '' });
      setSendStatus('Sent.');
      await loadThreads();
      if (data.threadId) {
        const res2 = await api.account.messages.$get();
        if (res2.ok) {
          const updated: Thread[] = await res2.json();
          setThreads(updated);
          const thread = updated.find((t) => t.id === data.threadId);
          if (thread) setOpenThread(thread);
        }
      }
    } catch {
      setSendStatus('Unable to send. Try again.');
    } finally {
      setSending(false);
    }
  };

  const startNew = () => {
    setOpenThread(null);
    setReplyInput({ message: '' });
    setSendStatus(null);
  };

  if (loading) return <Spinner />;
  if (error) return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error}</p>
      <button
        onClick={() => window.location.reload()}
        className="mt-4 inline-block rounded-full bg-[#e5b93b] px-6 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]"
      >
        Retry
      </button>
    </div>
  );

  const unreadCount = threads.reduce((n, t) => n + (t.status === 'open' ? 1 : 0), 0);

  return (
    <div className="min-h-screen bg-[#0b1320]">
      <section className="border-b border-white/10 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">SUPPORT INBOX</p>
            <h1 className="text-3xl font-black text-white">My Messages</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={startNew}
              className="rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]"
            >
              <Send className="h-3.5 w-3.5 mr-1.5" /> New Message
            </button>
            {unreadCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-[#0b1320]">
                {unreadCount} unread
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {threads.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20">
            <Mail className="h-14 w-14 mx-auto text-slate-600 mb-4 opacity-50" />
            <h2 className="text-2xl font-bold text-white mb-2">No messages yet</h2>
            <p className="text-slate-400 mb-8 max-w-sm">
              Have a question about a product or order? Start a conversation and we will get back to you.
            </p>
            <button
              onClick={startNew}
              className="rounded-full bg-[#e5b93b] px-8 py-3 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[48px]"
            >
              <Send className="h-4 w-4 mr-2" /> Start a Conversation
            </button>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 h-[70vh]">
            <div className="lg:w-1/3 border border-white/10 rounded-2xl bg-white/5 shadow-sm flex flex-col min-w-0">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="font-bold text-white">Inbox</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${unreadCount > 0 ? 'bg-amber-500 text-[#0b1320]' : 'bg-emerald-500 text-[#0b1320]'}`}>
                  {unreadCount} {unreadCount === 1 ? 'new' : 'unread'}
                </span>
              </div>
              <div className="overflow-y-auto divide-y divide-white/10">
                {threads.map((t) => {
                  const latestReply = t.replies[t.replies.length - 1];
                  const snippet = latestReply ? latestReply.body : t.message;
                  const isProduct = !!t.productTitle;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setOpenThread(t)}
                      className={`w-full p-4 text-left hover:bg-white/10 flex justify-between items-start border-b border-white/5 last:border-0 transition-colors ${openThread?.id === t.id ? 'bg-white/10 border-l-2 border-[#e5b93b]' : ''}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 mb-1">
                          {isProduct && t.productImage ? (
                            <img
                              src={t.productImage}
                              alt=""
                              className="w-8 h-8 rounded-lg object-cover shrink-0"
                              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-slate-800 shrink-0 flex items-center justify-center">
                              <Mail className="h-4 w-4 text-slate-500" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-white text-sm truncate">
                              {isProduct ? `Re: ${t.productTitle}` : t.name}
                            </p>
                            {t.productTitle && (
                              <p className="text-[10px] font-bold text-[#e5b93b] truncate">
                                {t.productTitle}
                              </p>
                            )}
                            <p className="text-xs text-slate-400 line-clamp-2 mt-1">{snippet}</p>
                          </div>
                        </div>
                        <div className="flex items-end gap-2 mt-2">
                          <span
                            className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${
                              t.status === 'open'
                                ? 'bg-amber-500 text-[#0b1320]'
                                : 'bg-emerald-500 text-[#0b1320]'
                            }`}
                          >
                            {t.status === 'open' ? 'Open' : 'Replied'}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {new Date(t.lastActivity).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-500 flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 bg-white/5 rounded-2xl shadow-sm border border-white/10 flex flex-col min-w-0">
              {openThread ? (
                <div className="flex flex-col h-full">
                  <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => setOpenThread(null)}
                        className="p-1.5 text-slate-400 hover:text-white"
                        aria-label="Close"
                      >
                        <X className="h-5 w-5" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-white text-sm">{openThread.name}</p>
                        <p className="text-xs text-slate-400">{openThread.email}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${
                        openThread.status === 'open' ? 'bg-amber-500 text-[#0b1320]' : 'bg-emerald-500 text-[#0b1320]'
                      }`}
                    >
                      {openThread.status === 'open' ? 'Open' : 'Replied'}
                    </span>
                  </div>
                  {openThread.productTitle && (
                    <div className="px-4 py-2 border-b border-white/10">
                      <p className="text-[10px] font-bold text-[#b47d11] mb-1">Product Inquiry</p>
                      <div className="flex items-center gap-3">
                        {openThread.productImage ? (
                          <img
                            src={openThread.productImage}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                            <Mail className="h-4 w-4 text-slate-500" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{openThread.productTitle}</p>
                          {openThread.productPrice && (
                            <p className="text-xs text-slate-400">₦{openThread.productPrice}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                    <div className="flex flex-col gap-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                        You · {new Date(openThread.createdAt).toLocaleString()}
                      </p>
                      <div className="max-w-[80%] self-end">
                        <div className="bg-[#e5b93b] text-[#0b1320] rounded-2xl rounded-tr-none p-3 text-sm leading-relaxed">
                          {openThread.message}
                        </div>
                      </div>
                    </div>
                    {openThread.replies.map((r) => (
                      <div
                        key={r.id}
                        className={`flex flex-col gap-1 ${
                          r.senderRole === 'admin' ? 'items-start' : 'items-end'
                        }`}
                      >
                        {r.senderRole === 'admin' ? (
                          <>
                            <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                              HBstudio · {new Date(r.createdAt).toLocaleString()}
                            </p>
                            <div className="max-w-[80%] self-start">
                              <div className="bg-[#0b1320] text-white rounded-2xl rounded-tl-none p-3 text-sm leading-relaxed border border-white/10">
                                {r.body}
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                              You · {new Date(r.createdAt).toLocaleString()}
                            </p>
                            <div className="max-w-[80%] self-end">
                              <div className="bg-[#e5b93b] text-[#0b1320] rounded-2xl rounded-tr-none p-3 text-sm leading-relaxed">
                                {r.body}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-white/10 p-4 bg-white/5">
                    <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="flex gap-2">
                      <textarea
                        value={replyInput.message}
                        onChange={(e) => setReplyInput({ ...replyInput, message: e.target.value })}
                        placeholder="Type your reply…"
                        rows={2}
                        className="flex-1 resize-none rounded-xl border border-white/20 bg-white/10 p-3 text-white placeholder-slate-500 focus:border-[#e5b93b] focus:outline-none focus:ring-0"
                      />
                      <button
                        type="submit"
                        disabled={sending || !replyInput.message.trim()}
                        className="rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]"
                      >
                        {sending ? 'Sending…' : <><Send className="h-3.5 w-3.5" /> Send</>}
                      </button>
                    </form>
                    {sendStatus && (
                      <p className="mt-2 text-xs text-center {sendStatus.startsWith('Unable') ? 'text-red-400' : 'text-emerald-400'}">
                        {sendStatus}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-slate-500">
                  <Mail className="h-12 w-12 mb-2 opacity-30" />
                  <p>Select a conversation to read.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
