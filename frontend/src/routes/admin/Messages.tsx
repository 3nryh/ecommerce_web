import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { Send, XCircle } from 'lucide-react';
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

export function AdminMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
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

  const open = messages.find((message) => message.id === openId) ?? null;

  const markRead = async (id: string) => {
    const response = await api.admin.messages[':id'].status.$patch({
      param: { id },
      json: { status: 'read' },
    });
    if (!response.ok) return;
    setMessages((current) => current.map((message) => (message.id === id ? { ...message, status: 'read' } : message)));
  };

  const sendReply = async () => {
    if (sending) return;
    if (!open || !draft.trim()) return;
    setSending(true);
    try {
      const response = await api.admin.messages[':id'].reply.$patch({
        param: { id: open.id },
        json: { adminReply: draft.trim() },
      });
      if (!response.ok) throw new Error('Failed to send reply');
      setDraft('');
      await load();
    } catch {
      setError('Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const closeChat = async (id: string) => {
    if (!window.confirm('Close this conversation?')) return;
    try {
      await api.admin.messages[':id'].close.$patch({ param: { id } });
      await load();
      setOpenId(null);
    } catch {
      setError('Failed to close conversation.');
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-[#0b1320]">Messages</h1>
        <button onClick={() => void load()} className="text-sm font-bold text-[#0b1320] underline">
          Refresh
        </button>
      </div>
      {loading && <Spinner />}
      {error && <p className="text-red-600">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
        <div className="space-y-3 lg:max-h-[70vh] lg:overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-slate-500">No messages.</p>
          ) : (
            messages.map((message) => (
              <button
                key={message.id}
                onClick={() => {
                  setOpenId(message.id);
                  void markRead(message.id);
                }}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${openId === message.id ? 'border-[#e5b93b] bg-amber-50/60' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-bold text-[#0b1320]">{message.name}</span>
                  <span className="text-xs text-slate-500">
                    {message.status} · {new Date(message.createdAt).toLocaleString()}
                  </span>
                </div>
                {message.status === 'closed' && (
                  <span className="mt-1 inline-block bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                    Closed
                  </span>
                )}
                <p className="mt-2 text-sm text-slate-700 line-clamp-2">
                  {[...message.replies]
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]?.body ?? message.message}
                </p>
                <p className="mt-1 text-xs text-slate-500">{message.email}</p>
              </button>
            ))
          )}
        </div>

        <div className="min-h-[320px] rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          {open ? (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0b1320]">{open.name}</h2>
                <p className="text-sm text-slate-600">{open.email}</p>
                {open.productTitle && (
                  <a
                    href={open.productSlug ? `/products/${open.productSlug}` : undefined}
                    className="mt-1 flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b] transition-colors cursor-pointer"
                  >
                    {open.productImage ? (
                      <img src={open.productImage} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#b47d11]">Product: {open.productTitle}</p>
                      {open.productPrice && <p className="text-xs text-slate-500">{formatPrice(Number(open.productPrice))}</p>}
                    </div>
                    {open.productSlug && <span className="shrink-0 text-[10px] font-bold text-[#b47d11]">View Product →</span>}
                  </a>
                )}
                {open.status === 'closed' && (
                  <span className="mt-1 inline-block bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                    Closed
                  </span>
                )}
              </div>
              <div className="max-h-[45vh] space-y-4 overflow-y-auto rounded-xl bg-slate-50 p-4">
                {[
                  { id: `root-${open.id}`, senderRole: 'user' as const, body: open.message, createdAt: open.createdAt },
                  ...open.replies,
                ]
                  .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                  .map((reply) => {
                    const isAdmin = reply.senderRole === 'admin';
                    return (
                      <div key={reply.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          {isAdmin ? 'HBstudio' : 'Customer'} · {new Date(reply.createdAt).toLocaleString()}
                        </p>
                        <div className={`max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed ${isAdmin ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-white text-slate-800 border border-slate-200'}`}>
                          {reply.body}
                        </div>
                      </div>
                    );
                  })}
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendReply();
                }}
                className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-end"
              >
                {open.status === 'closed' ? (
                  <div className="w-full bg-slate-50 border-t border-slate-200 p-4 text-center text-xs text-slate-500">
                    This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
                  </div>
                ) : (
                  <>
                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder="Type your reply…"
                      rows={3}
                      className="w-full flex-1 resize-none rounded-xl border border-slate-200 p-3 text-sm focus:ring-0"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e5b93b] px-5 py-2.5 text-sm font-extrabold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]"
                    >
                      {sending ? 'Sending…' : <><Send className="h-4 w-4" /> Send Reply</>}
                    </button>
                  </>
                )}
              </form>
              <div className="flex justify-end mt-2">
                <button
                  onClick={() => void closeChat(open.id)}
                  disabled={open.status === 'closed'}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-red-300 hover:text-red-600 text-xs font-semibold text-slate-600 transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <XCircle className="h-3.5 w-3.5" /> Close Chat
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[320px] items-center justify-center text-slate-500">Select a message to read.</div>
          )}
        </div>
      </div>
    </div>
  );
}