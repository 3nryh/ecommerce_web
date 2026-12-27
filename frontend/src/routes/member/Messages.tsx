import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useMessages } from '../../hooks/useProfile';
import { Spinner } from '../../components/ui/Spinner';
import { ArrowLeft, Mail, Plus, Send } from 'lucide-react';
import type { MessageThread } from '../../hooks/useProfile';

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

const dateTime = (value: string) => new Date(value).toLocaleString();

export function Messages() {
  const { data: threads = [], isLoading, error, refetch } = useMessages();
  const [openId, setOpenId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'chat' | 'compose'>('list');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches,
  );
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const qc = useQueryClient();

  const openThread: MessageThread | null = openId ? threads.find((t) => t.id === openId) ?? null : null;

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isLoading || error) return;
    if (!initialized.current && threads.length > 0 && isDesktop) {
      initialized.current = true;
      setOpenId(threads[0].id);
      setMobileView('chat');
    }
  }, [threads, isLoading, error, isDesktop]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [openThread?.id]);

  const sendReply = async () => {
    if (!draft.trim()) return;
    setSending(true);
    setSendStatus(null);
    try {
      const body: { message: string; threadId?: string } = { message: draft.trim() };
      if (openThread) body.threadId = openThread.id;
      const res = await api.account.messages.$post({ json: body });
      if (!res.ok) throw new Error('Failed to send');
      const data = (await res.json()) as { threadId: string };
      setDraft('');
      setSendStatus('Sent.');
      setOpenId(data.threadId);
      setMobileView('chat');
      await qc.invalidateQueries({ queryKey: ['messages'] });
    } catch {
      setSendStatus('Unable to send. Try again.');
    } finally {
      setSending(false);
    }
  };

  const startNew = () => {
    setOpenId(null);
    setDraft('');
    setSendStatus(null);
    setMobileView('compose');
  };

  const backToThreads = () => {
    setOpenId(null);
    setMobileView('list');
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

  const showListOnMobile = openThread === null && mobileView !== 'compose';
  const showContentOnMobile = openThread !== null || mobileView === 'compose';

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
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="font-bold text-[#0b1320]">Inbox</h2>
              <button
                onClick={startNew}
                aria-label="Start a new message"
                title="New message"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-[#0b1320] hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100">
              {threads.length === 0 ? (
                <div className="p-6 text-center">
                  <Mail className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">No messages yet.</p>
                  <p className="mt-1 text-xs text-slate-400">Have a question about a product or order?</p>
                  <button
                    onClick={startNew}
                    className="mt-4 inline-flex items-center justify-center rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]"
                  >
                    Start a Conversation
                  </button>
                </div>
              ) : (
                threads.map((t) => {
                  const replies = [...t.replies].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                  const latest = replies[replies.length - 1];
                  const snippet = latest?.body ?? t.adminReply ?? t.message;
                  const isProduct = !!t.productTitle;
                  const hasReply = Boolean(t.adminReply || t.repliedAt);
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setOpenId(t.id);
                        setMobileView('chat');
                      }}
                      className={`w-full p-4 text-left hover:bg-slate-50 flex justify-between items-start gap-3 transition-colors ${openId === t.id ? 'bg-amber-50/60' : ''}`}
                    >
                      <div className="flex-1 min-w-0">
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
                              {isProduct ? `Re: ${t.productTitle}` : t.name}
                            </p>
                            {t.productTitle && (
                              <p className="text-[10px] font-bold text-[#b47d11] truncate">{t.productTitle}</p>
                            )}
                            <p className="text-xs text-slate-500 line-clamp-2 mt-1">{snippet}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2 pl-11">
                          <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${hasReply ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {hasReply ? 'Replied' : 'Open'}
                          </span>
                          <span className="text-[10px] text-slate-400">{new Date(t.lastActivity).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={`${showContentOnMobile ? 'flex' : 'hidden'} md:flex md:flex-1 flex-col min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm`}>
            {openThread ? (
              <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b border-slate-200 flex items-center gap-3">
                  <button
                    onClick={backToThreads}
                    className="md:hidden inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold text-[#0b1320] hover:bg-slate-100"
                    aria-label="Back to messages"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#0b1320] text-sm truncate">{openThread.name}</p>
                    <p className="text-xs text-slate-500 truncate">{openThread.email}</p>
                  </div>
                  <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${openThread.adminReply || openThread.repliedAt ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {openThread.adminReply || openThread.repliedAt ? 'Replied' : 'Open'}
                  </span>
                </div>
                {openThread.productTitle && (
                  <div className="px-4 py-3 border-b border-slate-200">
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
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                          <Mail className="h-4 w-4 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0b1320] truncate">{openThread.productTitle}</p>
                        {openThread.productPrice && (
                          <p className="text-xs text-slate-500">₦{openThread.productPrice}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                  {[
                    { id: `root-${openThread.id}`, senderRole: 'user' as const, body: openThread.message, createdAt: openThread.createdAt },
                    ...openThread.replies,
                    ...(openThread.adminReply ? [{ id: `admin-${openThread.id}`, senderRole: 'admin' as const, body: openThread.adminReply, createdAt: openThread.repliedAt ?? openThread.createdAt }] : []),
                  ]
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                    .map((r) => {
                      const isAdmin = r.senderRole === 'admin';
                      return (
                        <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">
                            {isAdmin ? 'HBstudio' : 'You'} · {dateTime(r.createdAt)}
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
                  {sendStatus && (
                    <p className={`mt-2 text-xs text-center ${sendStatus.startsWith('Unable') ? 'text-red-600' : 'text-emerald-600'}`}>
                      {sendStatus}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b border-slate-200">
                  <p className="font-bold text-[#0b1320]">New Message</p>
                  <p className="text-xs text-slate-500">Start a conversation with the HBstudio team.</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="space-y-3">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Type your message…"
                      rows={4}
                      className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-[#0b1320] placeholder-slate-400 focus:border-[#e5b93b] focus:outline-none focus:ring-0"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#e5b93b] px-6 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]"
                    >
                      {sending ? 'Sending…' : <><Send className="h-3.5 w-3.5" /> Send Message</>}
                    </button>
                  </form>
                  {sendStatus && (
                    <p className={`mt-2 text-xs text-center ${sendStatus.startsWith('Unable') ? 'text-red-600' : 'text-emerald-600'}`}>
                      {sendStatus}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}