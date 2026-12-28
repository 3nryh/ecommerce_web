import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { ArrowLeft, Mail, Send, Trash2 } from 'lucide-react';
import { formatPrice } from '../../lib/format';

type MessageReply = { id: string; senderRole: 'user' | 'admin'; body: string; isRead: boolean; createdAt: string };

type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  status: string;
  createdAt: string;
  unreadCount: number;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  replies: MessageReply[];
};

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

const dateTime = (value: string) => new Date(value).toLocaleString();

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isMobile;
}

export function AdminMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const scrollRef = useRef<HTMLDivElement>(null);
  const pollingInterval = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await api.admin.messages.$get();
      if (!response.ok) throw new Error('Unable to load messages');
      setMessages((await response.json()) as Message[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load messages');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const start = () => {
      if (pollingInterval.current !== null) return;
      pollingInterval.current = window.setInterval(() => {
        if (document.visibilityState === 'visible') void load();
      }, 5000);
    };
    const stop = () => {
      if (pollingInterval.current !== null) {
        window.clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };
    onVisibility();
    window.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [load]);

  const open = messages.find((m) => m.id === openId) ?? null;
  const mobileChat = isMobile && openId !== null && open !== null;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [open?.id, mobileChat]);

  const markRead = async (id: string) => {
    try {
      const response = await api.admin.messages[':id'].status.$patch({ param: { id }, json: { status: 'read' } });
      if (!response.ok) return;
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, unreadCount: 0 } : m)));
    } catch {
      // swallow mark-read failures; they don't block the UI
    }
  };

  const openThread = (id: string) => {
    setOpenId(id);
    void markRead(id);
  };

  const sendReply = async () => {
    if (sending || !open || !draft.trim()) return;
    setSending(true);
    try {
      const response = await api.admin.messages[':id'].reply.$patch({ param: { id: open.id }, json: { adminReply: draft.trim() } });
      if (!response.ok) throw new Error('Failed to send reply');
      setDraft('');
      await load();
    } catch {
      setError('Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const deleteThread = async (id: string) => {
    if (!window.confirm('Delete this conversation?')) return;
    setDeleting(id);
    try {
      await api.admin.messages[':id'].$delete({ param: { id } });
      setOpenId(null);
      await load();
    } catch {
      setError('Failed to delete thread.');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <p className="text-red-600">{error}</p>;

  const showListOnMobile = openId === null;
  const showContentOnMobile = openId !== null;

  if (mobileChat && open) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        <header className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <button onClick={() => setOpenId(null)} className="-ml-1 rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0b1320]" aria-label="Back to inbox">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-bold text-[#0b1320]">{open.name}</p>
              {open.status === 'closed' && (
                <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500">{open.email}</p>
          </div>
          <button onClick={() => void deleteThread(open.id)} disabled={deleting === open.id} className="rounded-lg p-2 text-slate-400 transition-colors hover:text-rose-600" aria-label="Delete conversation">
            <Trash2 className="h-4 w-4" />
          </button>
        </header>
        {open.productTitle && (() => {
          const slug = open.productSlug || open.message.match(/\(([a-z0-9-]+)\)/i)?.[1] || open.productTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return (
            <div className="shrink-0 border-b border-slate-200 px-3 py-2">
              <a href={`/products/${slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 transition-colors hover:border-[#e5b93b]">
                {open.productImage ? (
                  <img src={open.productImage} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#b47d11]">{open.productTitle}</p>
                  {open.productPrice && <p className="text-xs text-slate-500">{formatPrice(Number(open.productPrice))}</p>}
                </div>
                <span className="ml-auto shrink-0 text-xs font-bold text-[#b47d11]">View →</span>
              </a>
            </div>
          );
        })()}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4" ref={scrollRef}>
          {[{ id: `root-${open.id}`, senderRole: 'user' as const, body: open.message, createdAt: open.createdAt }, ...open.replies]
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
            .map((r) => {
              const isAdmin = r.senderRole === 'admin';
              return (
                <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">
                    {isAdmin ? 'HBstudio' : 'Customer'} · {dateTime(r.createdAt)}
                  </p>
                  <div className={`max-w-[85%] ${isAdmin ? 'self-start' : 'self-end'}`}>
                    <div className={`rounded-2xl p-3 text-sm leading-relaxed ${isAdmin ? 'bg-[#0b1320] text-white rounded-tl-none' : 'bg-[#e5b93b] text-[#0b1320] rounded-tr-none'}`}>
                      {r.body}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
        {open.status === 'closed' ? (
          <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-3 py-3 text-center text-xs text-slate-500">
            This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-3 py-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your reply…"
              rows={1}
              className="min-h-0 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-[#0b1320] placeholder-slate-400 focus:border-[#e5b93b] focus:outline-none focus:ring-0"
            />
            <button type="submit" disabled={sending || !draft.trim()} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5b93b] text-[#0b1320] transition-colors hover:bg-[#d4a72c] disabled:opacity-50" aria-label="Send reply">
              {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0b1320]/30 border-t-[#0b1320]" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-white min-h-[100dvh] flex flex-col">
      <header className="w-full bg-[#0b1320] text-white border-b border-white/10 shrink-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">HBSTUDIO STORE COMMAND</p>
          <h1 className="text-2xl sm:text-3xl font-black">Messages</h1>
        </div>
      </header>
      <main className="flex-1 min-h-0 w-full">
        <div className="flex flex-col md:flex-row h-full border-t border-slate-200 bg-white max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`${showListOnMobile ? 'flex' : 'hidden'} md:flex md:w-1/3 flex-col min-h-0 bg-white border-r border-slate-200 md:border border-slate-200 md:rounded-2xl md:shadow-sm`}>
            <div className="p-4 border-b border-slate-200 shrink-0 flex items-center justify-between">
              <h2 className="font-bold text-[#0b1320]">Inbox</h2>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100 min-h-0">
              {messages.length === 0 ? (
                <div className="p-6 text-center">
                  <Mail className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">No messages.</p>
                </div>
              ) : (
[...messages]
                  .sort((a, b) => {
                    const la = Math.max(new Date(a.createdAt).getTime(), ...a.replies.map((r) => new Date(r.createdAt).getTime()));
                    const lb = Math.max(new Date(b.createdAt).getTime(), ...b.replies.map((r) => new Date(r.createdAt).getTime()));
                    return lb - la;
                  })
                  .map((m) => {
                  const allMessages = [
                    { body: m.message, createdAt: m.createdAt },
                    ...m.replies.map((r) => ({ body: r.body, createdAt: r.createdAt })),
                  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                  const latestMsg = allMessages[0];
                  const snippet = latestMsg?.body ?? m.message;
                  const snippetDate = latestMsg?.createdAt ?? m.createdAt;
                  const isProduct = !!m.productTitle;
                  return (
                    <div key={m.id} className="w-full p-4 text-left hover:bg-slate-50 flex justify-between items-start gap-3 transition-colors border-b border-slate-50 last:border-0">
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openThread(m.id)}>
                        <div className="flex items-start gap-2 mb-1">
                          {isProduct && m.productImage ? (
                            <img src={m.productImage} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 shrink-0 flex items-center justify-center">
                              <Mail className="h-4 w-4 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[#0b1320] text-sm truncate">{m.name}</p>
                            {m.productTitle && <p className="text-[10px] font-bold text-[#b47d11] truncate">{m.productTitle}</p>}
                            <p className="text-xs text-slate-500 line-clamp-2 mt-1">{snippet}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2 pl-11">
                          <span className="text-[10px] text-slate-400">{new Date(snippetDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center flex-nowrap gap-2">
                        {m.status === 'closed' && (
                          <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>
                        )}
                        {m.unreadCount > 0 && (
                          <span className="w-6 h-6 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{m.unreadCount}</span>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); void deleteThread(m.id); }} disabled={deleting === m.id} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors" aria-label="Delete conversation">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className={`${showContentOnMobile ? 'flex' : 'hidden'} md:flex md:flex-1 flex-col min-h-0 bg-white border-t border-slate-200 md:border border-slate-200 md:rounded-2xl md:shadow-sm`}>
            {open ? (
              <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b border-slate-200 flex items-center gap-3">
                  <button onClick={() => setOpenId(null)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-[#0b1320] transition-colors" title="Back to Inbox" aria-label="Back to Inbox">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button onClick={() => void deleteThread(open.id)} disabled={deleting === open.id} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors" aria-label="Delete conversation">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-[#0b1320] text-sm truncate">{open.name}</p>
                      {open.status === 'closed' && (
                        <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{open.email}</p>
                  </div>
                </div>
                {open.productTitle && (() => {
                  const slug = open.productSlug || open.message.match(/\(([a-z0-9-]+)\)/i)?.[1] || open.productTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                  return (
                    <div className="px-4 py-3 border-b border-slate-200">
                      <a href={`/products/${slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b] transition-colors cursor-pointer">
                        {open.productImage ? (
                          <img src={open.productImage} alt="" className="w-10 h-10 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                            <Mail className="h-4 w-4 text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#b47d11] truncate">{open.productTitle}</p>
                          {open.productPrice && <p className="text-xs text-slate-500">{formatPrice(Number(open.productPrice))}</p>}
                        </div>
                        <span className="ml-auto text-xs font-bold text-[#b47d11]">View Product →</span>
                      </a>
                    </div>
                  );
                })()}
                <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                  {[{ id: `root-${open.id}`, senderRole: 'user' as const, body: open.message, createdAt: open.createdAt }, ...open.replies]
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                    .map((r) => {
                      const isAdmin = r.senderRole === 'admin';
                      return (
                        <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">
                            {isAdmin ? 'HBstudio' : 'Customer'} · {dateTime(r.createdAt)}
                          </p>
                          <div className={`max-w-[85%] ${isAdmin ? 'self-start' : 'self-end'}`}>
                            <div className={`rounded-2xl p-3 text-sm leading-relaxed ${isAdmin ? 'bg-[#0b1320] text-white rounded-tl-none' : 'bg-[#e5b93b] text-[#0b1320] rounded-tr-none'}`}>
                              {r.body}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
                <div className="border-t border-slate-200 p-4 bg-white">
                  {open.status === 'closed' ? (
                    <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-xs text-slate-500">
                      This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
                    </div>
                  ) : (
                    <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="flex flex-col sm:flex-row gap-2">
                      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type your reply…" rows={2} className="flex-1 resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-[#0b1320] placeholder-slate-400 focus:border-[#e5b93b] focus:outline-none focus:ring-0" />
                      <button type="submit" disabled={sending || !draft.trim()} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]">
                        {sending ? 'Sending…' : <><Send className="h-3.5 w-3.5" /> Send</>}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full min-h-0 items-center justify-center text-center p-8">
                <Mail className="h-12 w-12 mb-3 opacity-30 text-slate-300" />
                <p className="font-bold text-[#0b1320] text-sm">Select a conversation to view messages and reply</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
