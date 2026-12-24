import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';

type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  status: string;
  createdAt: string;
};

export function AdminMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await api.admin.messages.$get();
      if (!response.ok) throw new Error('Unable to load messages');
      setMessages(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load messages');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead(id: string) {
    const response = await api.admin.messages[':id'].status.$patch({
      param: { id },
      json: { status: 'read' } as { status: 'read' },
    });
    if (!response.ok) return;
    setMessages((current) => current.map((message) => (message.id === id ? { ...message, status: 'read' } : message)));
  }

  return (
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Messages</h1>
        <button onClick={() => void load()} className="underline">Refresh</button>
      </div>
      {loading && <Spinner />}
      {error && <p className="text-red-600">{error}</p>}
      <div className="space-y-3">
        {messages.map((message) => (
          <div key={message.id} className="border p-4">
            <div className="flex justify-between text-sm">
              <span className="font-bold">{message.name}</span>
              <span>{message.status} · {new Date(message.createdAt).toLocaleString()}</span>
            </div>
            <p className="mt-2 text-sm">{message.message}</p>
            <p className="text-xs text-gray-600">{message.email}</p>
            {message.status === 'new' && (
              <button onClick={() => void markRead(message.id)} className="mt-2 underline">Mark read</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}