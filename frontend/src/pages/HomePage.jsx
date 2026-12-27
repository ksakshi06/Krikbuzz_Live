import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  Zap,
  Sparkles,
  Trophy,
  MessageSquare,
  ArrowRight,
  Radio,
  MapPin,
} from 'lucide-react';
import api from '../services/api.js';
import { fetchMatch } from '../services/matchApi.js';
import { calculateRunRate } from '../utils/cricket.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

const HERO_LINES = [
  { text: 'EVERY BALL.', className: 'text-white' },
  { text: 'EVERY MOMENT.', className: 'text-white' },
  { text: 'LIVE.', className: 'text-lime-400' },
];

const FEATURES = [
  {
    icon: Zap,
    title: 'Real-Time Streaming',
    description:
      'Native WebSocket ball-by-ball updates with automatic reconnection and missed-ball replay.',
    accent: 'text-lime-400',
    borderHover: 'hover:border-lime-400/45',
  },
  {
    icon: Sparkles,
    title: 'AI Commentary & Q&A',
    description:
      'Instant delivery commentary and match answers grounded strictly in live MongoDB data.',
    accent: 'text-cyan-400',
    borderHover: 'hover:border-cyan-400/45',
  },
  {
    icon: Trophy,
    title: 'Over Predictions',
    description:
      'Call runs per over before first ball, lock in automatically, and climb the leaderboard.',
    accent: 'text-lime-400',
    borderHover: 'hover:border-lime-400/45',
  },
  {
    icon: MessageSquare,
    title: 'Moderated Fan Chat',
    description:
      'Real-time match chat protected by AI moderation and server-side rate limiting.',
    accent: 'text-cyan-400',
    borderHover: 'hover:border-cyan-400/45',
  },
];

function useRevealOnScroll() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

export default function HomePage() {
  const [health, setHealth] = useState({ status: 'loading', error: null });
  const [matchPreview, setMatchPreview] = useState(null);
  const [previewRef, previewVisible] = useRevealOnScroll();
  const [featuresRef, featuresVisible] = useRevealOnScroll();

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const { data } = await api.get('/health');
        if (active) {
          setHealth({ status: data?.status === 'ok' ? 'ok' : 'error', error: null });
        }
      } catch (err) {
        if (active) {
          setHealth({ status: 'error', error: err.message });
        }
      }

      try {
        const details = await fetchMatch('demo');
        if (active && details?.match) {
          const activeInnings =
            details.innings?.find((i) => i.inningsNumber === details.match.currentInnings) ||
            details.innings?.[0] ||
            null;
          setMatchPreview({ match: details.match, innings: activeInnings });
        }
      } catch {
        // Preview gracefully omitted if backend is unreachable
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const previewMatch = matchPreview?.match;
  const previewInnings = matchPreview?.innings;
  const totalRuns = previewInnings?.totalRuns ?? previewMatch?.summary?.totalRuns ?? 0;
  const totalWickets = previewInnings?.totalWickets ?? previewMatch?.summary?.totalWickets ?? 0;
  const legalBalls = previewInnings?.legalBalls ?? previewMatch?.summary?.legalBalls ?? 0;
  const overs = previewInnings?.overs ?? previewMatch?.summary?.overs ?? '0.0';
  const crr = calculateRunRate(totalRuns, legalBalls);

  return (
    <div>
      {/* FULL-SCREEN VIDEO HERO (rendered over GlobalVideoBackground) */}
      <section className="relative flex h-screen min-h-[620px] w-full flex-col items-center justify-center px-4 text-center sm:px-6 lg:px-8">
        {/* Hero Foreground Content */}
        <div className="relative z-10 mx-auto max-w-4xl">
          <div
            className="animate-fade-slide-up mb-6 inline-flex items-center gap-2 rounded-full border border-lime-400/40 bg-black/45 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-lime-300 backdrop-blur-sm"
            style={{ animationDelay: '0.05s' }}
          >
            <Activity className="h-3.5 w-3.5" />
            Live Cricket Broadcast &bull; AI Match Centre
          </div>

          <h1 className="text-4xl font-black uppercase leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
            {HERO_LINES.map((line, idx) => (
              <span
                key={line.text}
                className={`animate-word-reveal block ${line.className}`}
                style={{ animationDelay: `${0.15 + idx * 0.14}s` }}
              >
                {line.text}
              </span>
            ))}
          </h1>

          <p
            className="animate-fade-slide-up mx-auto mt-6 max-w-2xl text-base font-medium leading-relaxed text-white/90 sm:text-xl"
            style={{ animationDelay: '0.52s' }}
          >
            Your ultimate cricket destination. Real-time scores, AI-powered insights, predictions
            and match conversations.
          </p>

          <div
            className="animate-fade-slide-up mt-9 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: '0.68s' }}
          >
            <Link
              to="/match/demo"
              className="group inline-flex items-center gap-2 rounded-xl bg-lime-400 px-7 py-3.5 text-sm font-extrabold text-[#050a14] shadow-lg shadow-black/40 transition duration-200 hover:-translate-y-0.5 hover:bg-lime-300"
            >
              <Radio className="h-4 w-4" />
              Explore Live Matches
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/ask"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/40 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-lime-400/60 hover:bg-black/60"
            >
              <Sparkles className="h-4 w-4 text-lime-400" />
              Discover Krikbuzz AI
            </Link>
          </div>

          <div
            className="animate-fade-slide-up mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-4 py-1.5 backdrop-blur-sm"
            style={{ animationDelay: '0.82s' }}
          >
            {health.status === 'loading' && <LoadingSpinner label="Checking API..." />}
            {health.status === 'ok' && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-lime-300">
                <CheckCircle2 className="h-4 w-4" />
                System Online &bull; /api/health ok
              </span>
            )}
            {health.status === 'error' && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
                <AlertCircle className="h-4 w-4" />
                Backend unreachable: {health.error}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* LIVE MATCH PREVIEW SECTION */}
      {previewMatch && (
        <section
          ref={previewRef}
          className={`reveal-section mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 ${
            previewVisible ? 'is-visible' : ''
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
              Live Match Preview
            </h2>
            <Link
              to="/match/demo"
              className="inline-flex items-center gap-1 text-xs font-semibold text-lime-300 transition hover:text-lime-200"
            >
              Open Match Centre <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <Link
            to="/match/demo"
            className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#0a1224] p-6 shadow-2xl transition duration-300 hover:border-lime-400/40 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/40 bg-lime-400/15 px-2.5 py-0.5 font-bold uppercase tracking-wider text-lime-300">
                  <span className="h-2 w-2 rounded-full bg-lime-400 animate-pulse" />
                  {previewMatch.status === 'live' ? 'Live' : previewMatch.status.replace('_', ' ')}
                </span>
                <span className="font-semibold text-slate-300">{previewMatch.format || 'T20'}</span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                  {previewMatch.venue}
                </span>
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Match ID: {previewMatch.matchId}
              </span>
            </div>

            <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-bold text-slate-200">
                  {previewMatch.teams?.teamA?.name}{' '}
                  <span className="text-lime-400">vs</span>{' '}
                  {previewMatch.teams?.teamB?.name}
                </p>
                <div
                  className={`mt-2 flex items-baseline gap-3 ${
                    previewVisible ? 'animate-score-pop' : ''
                  }`}
                >
                  <span className="text-5xl font-black tracking-tight text-white transition-all sm:text-6xl">
                    {totalRuns}
                    <span className="text-lime-400">/{totalWickets}</span>
                  </span>
                  <span className="text-lg font-semibold text-slate-400">{overs} ov</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="rounded-xl border border-white/10 bg-[#050a14]/70 px-4 py-2.5 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    CRR
                  </p>
                  <p className="text-lg font-extrabold text-cyan-400">{crr}</p>
                </div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-lime-400/30 bg-lime-400/10 text-lime-300 transition group-hover:translate-x-1 group-hover:bg-lime-400 group-hover:text-[#050a14]">
                  <ArrowRight className="h-5 w-5" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* FEATURE SECTION */}
      <section
        ref={featuresRef}
        className={`reveal-section mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:px-8 ${
          featuresVisible ? 'is-visible' : ''
        }`}
      >
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Built for Real-Time Cricket Intelligence
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className={`group rounded-2xl border border-white/10 bg-[#0a1224]/75 p-6 transition duration-300 hover:-translate-y-1 ${feature.borderHover}`}
                style={{ transitionDelay: `${idx * 60}ms` }}
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 transition-transform duration-300 group-hover:scale-110">
                  <Icon className={`h-5 w-5 ${feature.accent}`} />
                </div>
                <h3 className="text-sm font-bold text-white">{feature.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
