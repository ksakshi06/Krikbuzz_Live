import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { fetchChatHistory, sendChatMessage } from '../services/chatApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';

function buildWsUrl(matchId) {
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    const parsed = new URL(apiBase);
    const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${parsed.host}/ws?matchId=${encodeURIComponent(matchId)}&since=0`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=0`;
}

export default function ChatPanel({ matchId = 'demo' }) {
  const { isAuthenticated, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [wsConnected, setWsConnected] = useState(false);

  const seenIdsRef = useRef(new Set());
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    seenIdsRef.current = new Set();
    setLoading(true);

    fetchChatHistory(matchId)
      .then((history) => {
        if (!active) return;
        for (const msg of history) {
          seenIdsRef.current.add(msg.messageId);
        }
        setMessages(history);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [matchId]);

  useEffect(() => {
    let unmounted = false;
    let reconnectTimer = null;
    let ws = null;

    function connect() {
      if (unmounted) return;
      ws = new WebSocket(buildWsUrl(matchId));

      ws.onopen = () => {
        if (!unmounted) setWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === 'chat_message' && payload.data?.messageId) {
            const msg = payload.data;
            if (seenIdsRef.current.has(msg.messageId)) return;
            seenIdsRef.current.add(msg.messageId);
            setMessages((prev) => [...prev, msg]);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setWsConnected(false);
        reconnectTimer = setTimeout(connect, 2500);
      };
    }

    connect();
    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setSending(true);
    setError('');
    try {
      const saved = await sendChatMessage(matchId, trimmed);
      if (saved?.messageId && !seenIdsRef.current.has(saved.messageId)) {
        seenIdsRef.current.add(saved.messageId);
        setMessages((prev) => [...prev, saved]);
      }
      setText('');
    } catch (err) {
      setError(err.message || 'Unable to send message');
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="flex h-[540px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c1836]/80 shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-extrabold tracking-wide text-white">Live Fan Chat</h2>
        </div>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
            wsConnected ? 'text-emerald-400' : 'text-amber-300'
          }`}
        >
          {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {wsConnected ? 'Live' : 'Reconnecting'}
        </span>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <LoadingSpinner label="Loading chat..." />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
            <MessageSquare className="mb-2 h-6 w-6 text-slate-600" />
            No messages yet. Be the first to cheer!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id && msg.userId === user.id;
            return (
              <div
                key={msg.messageId}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  isMine
                    ? 'border-[#2589ff]/35 bg-[#2589ff]/15'
                    : 'border-white/10 bg-[#060d1f]/70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-cyan-300">{msg.displayName}</span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 break-words text-xs leading-relaxed text-slate-200">
                  {msg.text}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/10 p-3">
        {error && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isAuthenticated ? (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="Say something about the match..."
              className="flex-1 rounded-lg border border-white/15 bg-[#060d1f] px-3 py-2 text-xs text-white outline-none focus:border-[#2589ff]"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2589ff] text-white transition hover:bg-[#56a6ff] disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <p className="text-center text-xs text-slate-400">
            <Link to="/login" className="font-semibold text-[#56a6ff] hover:underline">
              Sign in
            </Link>{' '}
            to join the live fan chat.
          </p>
        )}
      </div>
    </aside>
  );
}
