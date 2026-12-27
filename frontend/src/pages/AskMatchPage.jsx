import { useRef, useState } from 'react';
import { Sparkles, Send, AlertCircle } from 'lucide-react';
import { askMatchQuestion } from '../services/aiApi.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

const MATCH_ID = 'demo';
const SUGGESTED_QUESTIONS = [
  'Who is the highest scorer?',
  'How many runs were scored in the last 5 overs?',
  'Which bowler has taken the most wickets?',
  "What is India's current run rate?",
  'How many wickets have fallen?',
  'Summarize the last 10 deliveries.',
  'What is the current match situation?',
];

export default function AskMatchPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Ask me anything about the live India vs Australia match — scores, top batter, bowling stats, run rate, or recent overs.',
    },
  ]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  async function submitQuestion(textToAsk) {
    const trimmed = textToAsk.trim();
    if (!trimmed || loading) return;

    setError('');
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    try {
      const res = await askMatchQuestion(MATCH_ID, trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, provider: res.provider },
      ]);
    } catch (err) {
      setError(err.message || 'Unable to get an answer right now.');
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex h-[640px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c1836]/85 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2589ff]/15 text-[#56a6ff]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white">Ask the Match</h1>
            <p className="text-xs text-slate-400">
              AI answers grounded strictly in live MongoDB match data
            </p>
          </div>
        </div>

        {/* Suggested questions */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 bg-[#060d1f]/50 px-4 py-3">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => submitQuestion(q)}
              disabled={loading}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-[#2589ff]/50 hover:text-white disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Conversation */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#2589ff] text-white'
                    : 'border border-white/10 bg-[#060d1f]/80 text-slate-200'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-white/10 bg-[#060d1f]/80 px-4 py-3">
                <LoadingSpinner label="Analyzing match data..." />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-white/10 p-4">
          {error && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(question);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="Ask about scores, batters, bowlers, or recent overs..."
              className="flex-1 rounded-lg border border-white/15 bg-[#060d1f] px-4 py-2.5 text-sm text-white outline-none focus:border-[#2589ff]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2589ff] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#56a6ff] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
