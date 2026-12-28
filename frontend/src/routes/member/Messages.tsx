import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useMessages } from '../../hooks/useProfile';
import { Spinner } from '../../components/ui/Spinner';
import { ArrowLeft, Mail, Send, Trash2 } from 'lucide-react';
import { formatPrice } from '../../lib/format';
import type { MessageThread } from '../../hooks/useProfile';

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

export function Messages() {
  const { data: threads = [], isLoading, error, refetch } = useMessages();
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isSubmittingRef = useRef(false);
  const pollingInterval = useRef<number | null>(null);
  const qc = useQueryClient();
  const isMobile = useIsMobile();

  const openThread: MessageThread | null = openId ? threads.find((t) => t.id === openId) ?? null : null;
  const mobileChat = isMobile && openThread !== null;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [openThread?.id, mobileChat]);

  useEffect(() => {
    const start = () => {
      if (pollingInterval.current !== null) return;
      pollingInterval.current = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void refetch();
        }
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
  }, [refetch]);

  const sendReply = async () => {
    if (isSubmittingRef.current || !draft.trim()) return;
    isSubmittingRef.current = true;
    setSending(true);
    setSendStatus(null);
    const messageText = draft.trim();
    setDraft('');
    try {
      const body: { message: string; threadId?: string } = { message: messageText };
      if (openThread) body.threadId = openThread.id;
      const res = await api.account.messages.$post({ json: body });
      if (!res.ok) throw new Error('Failed to send');
      const data = (await res.json()) as { threadId: string };
      setSendStatus('Sent.');
      setOpenId(data.threadId);
      await qc.invalidateQueries({ queryKey: ['messages'] });
    } catch {
      setSendStatus('Unable to send. Try again.');
      setDraft(messageText);
    } finally {
      setSending(false);
      isSubmittingRef.current = false;
    }
  };

  const deleteThread = async (id: string) => {
    if (!window.confirm('Delete this conversation thread?')) return;
    setDeleting(id);
    try {
      const res = await api.account.messages[':id'].$delete({ param: { id } });
      if (!res.ok) throw new Error('Failed to delete');
      setOpenId(null);
      await qc.invalidateQueries({ queryKey: ['messages'] });
    } catch {
      setSendStatus('Unable to delete thread. Try again.');
    } finally {
      setDeleting(null);
    }
  };

  if (isLoading) return <Spinner />;
  if (error) return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error.message}</p>
      <button
        onClick={() => refetch()}
        className="mt-4 inline-block rounded-full bg-[#e5b93b] px-6 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]"
      >
        Retry
      </button>
    </div>
  );

  const showListOnMobile = openThread === null;
  const showContentOnMobile = openThread !== null;

  if (mobileChat && openThread) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        <header className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <button onClick={() => setOpenId(null)} className="-ml-1 rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0b1320]" aria-label="Back to inbox">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#0b1320]">Admin</p>
            <p className="truncate text-xs text-slate-500">HBstudio Support</p>
          </div>
          <button onClick={() => void deleteThread(openThread.id)} disabled={deleting === openThread.id} className="rounded-lg p-2 text-slate-400 transition-colors hover:text-rose-600" aria-label="Delete conversation">
            <Trash2 className="h-4 w-4" />
          </button>
        </header>
        {openThread.productTitle && (() => {
          const slug = openThread.productSlug || openThread.message.match(/\(([a-z0-9-]+)\)/i)?.[1] || openThread.productTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return (
            <div className="shrink-0 border-b border-slate-200 px-3 py-2">
              <a href={`/products/${slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 transition-colors hover:border-[#e5b93b]">
                {openThread.productImage ? (
                  <img src={openThread.productImage} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#0b1320]">{openThread.productTitle}</p>
                  {openThread.productPrice && <p className="text-xs text-slate-500">{formatPrice(Number(openThread.productPrice))}</p>}
                </div>
                <span className="ml-auto shrink-0 text-xs font-bold text-[#b47d11]">View →</span>
              </a>
            </div>
          );
        })()}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4" ref={scrollRef}>
          {[
            { id: `root-${openThread.id}`, senderRole: 'user' as const, body: openThread.message, createdAt: openThread.createdAt },
            ...openThread.replies,
          ]
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
            .map((r) => {
              const isAdmin = r.senderRole === 'admin';
              return (
                <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">
                    {isAdmin ? 'HBSTUDIO' : 'YOU'} · {dateTime(r.createdAt)}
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
        {openThread.status === 'closed' ? (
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
        {sendStatus && (
          <p className={`shrink-0 pb-2 text-xs text-center ${sendStatus.startsWith('Unable') ? 'text-red-600' : 'text-emerald-600'}`}>{sendStatus}</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="w-full bg-[#0b1320] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">SUPPORT INBOX</p>
          <h1 className="text-2xl sm:text-3xl font-black">My Messages</h1>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 h-[calc(100vh-15rem)] min-h-[520px]">
          <div className={`${showListOnMobile ? 'flex' : 'hidden'} md:flex md:w-1/3 flex-col min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm`}>
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-bold text-[#0b1320]">Inbox</h2>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100">
              {threads.length === 0 ? (
                <div className="p-6 text-center">
                  <Mail className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">No messages yet.</p>
                  <p className="mt-1 text-xs text-slate-400">Inquire on any product or use our Contact form to start a chat.</p>
                </div>
              ) : (
[...threads]
                  .sort((a, b) => {
                    const la = Math.max(new Date(a.createdAt).getTime(), ...a.replies.map((r) => new Date(r.createdAt).getTime()));
                    const lb = Math.max(new Date(b.createdAt).getTime(), ...b.replies.map((r) => new Date(r.createdAt).getTime()));
                    return lb - la;
                  })
                  .map((t) => {
                  const allMessages = [
                    { body: t.message, createdAt: t.createdAt },
                    ...t.replies.map((r) => ({ body: r.body, createdAt: r.createdAt })),
                  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                  const latestMsg = allMessages[0];
                  const snippet = latestMsg?.body ?? t.message;
                  const snippetDate = latestMsg?.createdAt ?? t.createdAt;
                  const isProduct = !!t.productTitle;
                  return (
                    <div
                      key={t.id}
                      className="w-full p-4 text-left hover:bg-slate-50 flex justify-between items-start gap-3 transition-colors border-b border-slate-50 last:border-0 ${openId === t.id ? 'bg-amber-50/60' : ''}"
                    >
                    <div
                      className="flex-1 min-w-0 cursor-pointer group"
                      onClick={async () => {
                        try {
                          await api.account.messages[':id'].read.$patch({ param: { id: t.id } });
                        } catch {
                          // ignore read errors; still open the thread
                        }
                        await qc.invalidateQueries({ queryKey: ['messages'] });
                        setOpenId(t.id);
                      }}
                    >
                        <div className="flex items-start gap-2 mb-1">
                          {isProduct && t.productImage ? (
                            <img
                              src={t.productImage}
                              alt=""
                              className="w-9 h-9 rounded-lg object-cover shrink-0"
                              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 shrink-0 flex items-center justify-center">
                              <Mail className="h-4 w-4 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[#0b1320] text-sm truncate">
                              {isProduct ? `Re: ${t.productTitle}` : 'Admin'}
                            </p>
                            {isProduct ? (
                              <p className="text-[10px] font-bold text-[#b47d11] truncate">Admin</p>
                            ) : (
                              <p className="text-[10px] font-bold text-[#b47d11] truncate">HBstudio Support</p>
                            )}
                            <p className="text-xs text-slate-500 line-clamp-2 mt-1">{snippet}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2 pl-11">
                          <span className="text-[10px] text-slate-400">{new Date(snippetDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                        <div className="flex items-center gap-2">
                          {t.status === 'closed' && (
                            <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                              Closed
                            </span>
                          )}
                          {t.status !== 'closed' && t.unreadCount > 0 && (
                            <span className="w-6 h-6 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                              {t.unreadCount}
                            </span>
                          )}
                          <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteThread(t.id);
                          }}
                          disabled={deleting === t.id}
                          className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                          aria-label="Delete conversation"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className={`${showContentOnMobile ? 'flex' : 'hidden'} md:flex md:flex-1 flex-col min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm`}>
            {openThread ? (
              <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                      onClick={() => setOpenId(null)}
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-[#0b1320] transition-colors"
                      title="Back to Inbox"
                      aria-label="Back to Inbox"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[#0b1320] text-sm truncate">Admin</p>
                      <p className="text-xs text-slate-500 truncate">HBstudio Support</p>
                      {openThread.productTitle && (
                        <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#e5b93b]/15 border border-[#e5b93b]/40 px-2.5 py-0.5">
                          {openThread.productImage ? (
                            <img src={openThread.productImage} alt="" className="w-4 h-4 rounded object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                          ) : null}
                          <span className="text-[10px] font-bold text-[#b47d11] truncate max-w-[180px]">{openThread.productTitle}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => void deleteThread(openThread.id)}
                    disabled={deleting === openThread.id}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {openThread.productTitle && (() => {
                  const slug =
                    openThread.productSlug ||
                    openThread.message.match(/\(([a-z0-9-]+)\)/i)?.[1] ||
                    openThread.productTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                  return (
                    <div className="px-4 py-3 border-b border-slate-200">
                      <p className="text-[10px] font-bold text-[#b47d11] mb-1">Product Inquiry</p>
                      <a
                        href={`/products/${slug}`}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b] transition-colors cursor-pointer"
                      >
                        {openThread.productImage ? (
                          <img
                            src={openThread.productImage}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                            <Mail className="h-4 w-4 text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#0b1320] truncate">{openThread.productTitle}</p>
                          {openThread.productPrice && (
                            <p className="text-xs text-slate-500">{formatPrice(Number(openThread.productPrice))}</p>
                          )}
                        </div>
                        <span className="ml-auto text-xs font-bold text-[#b47d11]">View Product →</span>
                      </a>
                    </div>
                  );
                })()}
                <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                  {[
                    { id: `root-${openThread.id}`, senderRole: 'user' as const, body: openThread.message, createdAt: openThread.createdAt },
                    ...openThread.replies,
                  ]
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                    .map((r) => {
                      const isAdmin = r.senderRole === 'admin';
                      return (
                        <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">
                            {isAdmin ? 'HBSTUDIO' : 'YOU'} · {dateTime(r.createdAt)}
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
                  {openThread.status === 'closed' ? (
                    <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-xs text-slate-500">
                      This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
                    </div>
                  ) : (
                    <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="flex flex-col sm:flex-row gap-2">
                      <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Type your reply…"
                        rows={2}
                        className="flex-1 resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-[#0b1320] placeholder-slate-400 focus:border-[#e5b93b] focus:outline-none focus:ring-0"
                      />
                      <button
                        type="submit"
                        disabled={sending || !draft.trim()}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]"
                      >
                        {sending ? 'Sending…' : <><Send className="h-3.5 w-3.5" /> Send</>}
                      </button>
                    </form>
                  )}
                  {sendStatus && (
                    <p className={`mt-2 text-xs text-center ${sendStatus.startsWith('Unable') ? 'text-red-600' : 'text-emerald-600'}`}>
                      {sendStatus}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full min-h-0 items-center justify-center text-center p-8">
                {threads.length === 0 ? (
                  <>
                    <Mail className="h-12 w-12 mb-3 opacity-30 text-slate-300" />
                    <p className="font-bold text-[#0b1320] text-sm">No messages yet.</p>
                    <p className="mt-1 text-xs text-slate-500">Inquire on any product or use our Contact form to start a chat.</p>
                  </>
                ) : (
                  <>
                    <Mail className="h-12 w-12 mb-3 opacity-30 text-slate-300" />
                    <p className="font-bold text-[#0b1320] text-sm">Select a conversation</p>
                    <p className="mt-1 text-xs text-slate-500">Click a conversation on the left to view messages and reply.</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
