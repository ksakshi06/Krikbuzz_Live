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

const HERO_WORDS = [
  { text: 'KRIKBUZZ', className: 'text-white' },
  { text: 'LIVE', className: 'text-lime-400 drop-shadow-[0_0_24px_rgba(163,230,53,0.45)]' },
];

const PARTICLES = [
  { top: '18%', left: '12%', size: 'h-1.5 w-1.5', delay: '0s', color: 'bg-lime-300/60' },
  { top: '28%', left: '82%', size: 'h-1 w-1', delay: '1.2s', color: 'bg-cyan-300/70' },
  { top: '62%', left: '16%', size: 'h-1 w-1', delay: '2.4s', color: 'bg-cyan-300/50' },
  { top: '70%', left: '78%', size: 'h-1.5 w-1.5', delay: '0.8s', color: 'bg-lime-300/50' },
  { top: '42%', left: '68%', size: 'h-1 w-1', delay: '3.1s', color: 'bg-white/40' },
  { top: '54%', left: '34%', size: 'h-1 w-1', delay: '1.9s', color: 'bg-lime-200/45' },
];

const FEATURES = [
  {
    icon: Zap,
    title: 'Real-Time Streaming',
    description:
      'Native WebSocket ball-by-ball updates with automatic reconnection and missed-ball replay.',
    accent: 'text-lime-400',
    borderHover: 'hover:border-lime-400/45 hover:shadow-[0_0_30px_rgba(163,230,53,0.08)]',
  },
  {
    icon: Sparkles,
    title: 'AI Commentary & Q&A',
    description:
      'Instant delivery commentary and match answers grounded strictly in live MongoDB data.',
    accent: 'text-cyan-400',
    borderHover: 'hover:border-cyan-400/45 hover:shadow-[0_0_30px_rgba(34,211,238,0.08)]',
  },
  {
    icon: Trophy,
    title: 'Over Predictions',
    description:
      'Call runs per over before first ball, lock in automatically, and climb the leaderboard.',
    accent: 'text-lime-400',
    borderHover: 'hover:border-lime-400/45 hover:shadow-[0_0_30px_rgba(163,230,53,0.08)]',
  },
  {
    icon: MessageSquare,
    title: 'Moderated Fan Chat',
    description:
      'Real-time match chat protected by AI moderation and server-side rate limiting.',
    accent: 'text-cyan-400',
    borderHover: 'hover:border-cyan-400/45 hover:shadow-[0_0_30px_rgba(34,211,238,0.08)]',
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
    <div className="relative overflow-hidden">
      {/* FULL-SCREEN CINEMATIC HERO */}
      <section className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 text-center sm:px-6 lg:px-8">
        {/* Stadium floodlight glow cones */}
        <div
          className="animate-floodlight pointer-events-none absolute -top-32 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(163, 230, 53, 0.18), rgba(34, 211, 238, 0.10) 45%, transparent 72%)',
          }}
        />
        <div
          className="pointer-events-none absolute -left-24 top-10 -z-10 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(34, 211, 238, 0.25), transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-10 -z-10 h-80 w-80 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(163, 230, 53, 0.22), transparent 70%)' }}
        />

        {/* Ambient floating particles */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className={`animate-particle absolute rounded-full ${p.size} ${p.color}`}
              style={{ top: p.top, left: p.left, animationDelay: p.delay }}
            />
          ))}
        </div>

        {/* Diagonal cricket ball streak with motion trail */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="animate-ball-streak absolute bottom-1/4 left-0 flex items-center -rotate-[18deg]">
            <div className="h-1 w-28 rounded-full bg-gradient-to-r from-transparent via-lime-400/50 to-lime-300/90 blur-[1px] sm:w-44" />
            <div className="relative -ml-1 h-4 w-4 rounded-full bg-gradient-to-br from-lime-300 via-lime-400 to-emerald-500 shadow-[0_0_20px_rgba(163,230,53,0.9)]" />
          </div>
        </div>

        {/* Subtle stadium pitch horizon lines */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 opacity-20"
          style={{
            background:
              'linear-gradient(to top, rgba(163, 230, 53, 0.14), transparent 70%)',
          }}
        />

        {/* Hero badge */}
        <div
          className="animate-fade-slide-up mb-6 inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-lime-300 backdrop-blur-sm"
          style={{ animationDelay: '0.05s' }}
        >
          <Activity className="h-3.5 w-3.5" />
          AI-Powered Real-Time Cricket Match Centre
        </div>

        {/* Staggered word-by-word headline */}
        <h1 className="flex flex-wrap items-center justify-center gap-x-4 text-5xl font-black tracking-tight sm:text-7xl lg:text-8xl">
          {HERO_WORDS.map((word, idx) => (
            <span
              key={word.text}
              className={`animate-word-reveal inline-block ${word.className}`}
              style={{ animationDelay: `${0.15 + idx * 0.16}s` }}
            >
              {word.text}
            </span>
          ))}
        </h1>

        <p
          className="animate-fade-slide-up mt-6 max-w-2xl text-lg font-medium text-slate-300 sm:text-2xl"
          style={{ animationDelay: '0.45s' }}
        >
          Your Match. Your Moment. Live.
        </p>

        {/* CTAs */}
        <div
          className="animate-fade-slide-up mt-10 flex flex-wrap items-center justify-center gap-4"
          style={{ animationDelay: '0.6s' }}
        >
          <Link
            to="/match/demo"
            className="group inline-flex items-center gap-2 rounded-xl bg-lime-400 px-7 py-3.5 text-sm font-extrabold text-[#050a14] shadow-lg shadow-lime-400/25 transition duration-200 hover:-translate-y-0.5 hover:bg-lime-300"
          >
            <Radio className="h-4 w-4" />
            Watch Live Match
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            to="/predictions"
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-7 py-3.5 text-sm font-bold text-cyan-200 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-cyan-400/20"
          >
            <Trophy className="h-4 w-4" />
            Predict Next Over
          </Link>
        </div>

        {/* Live API Health Pill */}
        <div
          className="animate-fade-slide-up mt-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0a1224]/90 px-4 py-2 shadow-lg backdrop-blur-sm"
          style={{ animationDelay: '0.75s' }}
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
      </section>

      {/* LIVE MATCH PREVIEW SECTION */}
      {previewMatch && (
        <section
          ref={previewRef}
          className={`reveal-section mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8 ${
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
            className="group block overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0a1224] via-[#071021] to-[#050a14] p-6 shadow-2xl transition duration-300 hover:border-lime-400/40 sm:p-8"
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
