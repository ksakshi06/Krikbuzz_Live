import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertCircle, Zap, ShieldCheck, Globe } from 'lucide-react';
import api from '../services/api.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function HomePage() {
  const [health, setHealth] = useState({ status: 'loading', error: null });

  useEffect(() => {
    let active = true;

    async function checkApiHealth() {
      try {
        const { data } = await api.get('/health');
        if (active) {
          setHealth({
            status: data?.status === 'ok' ? 'ok' : 'error',
            error: null,
          });
        }
      } catch (err) {
        if (active) {
          setHealth({ status: 'error', error: err.message });
        }
      }
    }

    checkApiHealth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="relative overflow-hidden">
      {/* Subtle background glow */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(37, 137, 255, 0.18), transparent 55%), radial-gradient(circle at 80% 80%, rgba(34, 197, 94, 0.08), transparent 45%)',
        }}
      />

      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#2589ff]/30 bg-[#2589ff]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-[#56a6ff]">
          <Activity className="h-3.5 w-3.5" />
          AI-Powered Real-Time Cricket Match Centre
        </div>

        <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
          KRIKBUZZ <span className="text-[#2589ff]">LIVE</span>
        </h1>

        <p className="mt-5 max-w-2xl text-lg font-medium text-slate-300 sm:text-xl">
          Your Match. Your Moment. Live.
        </p>

        {/* Backend Health Status Card */}
        <div className="mt-10 w-full max-w-md rounded-2xl border border-white/10 bg-[#0c1836]/80 p-5 shadow-2xl backdrop-blur-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            API Connectivity
          </p>

          {health.status === 'loading' && <LoadingSpinner label="Checking backend health..." />}

          {health.status === 'ok' && (
            <div className="flex items-center justify-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-semibold">Backend online &bull; /api/health ok</span>
            </div>
          )}

          {health.status === 'error' && (
            <div className="flex flex-col items-center gap-1 text-amber-400">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm font-semibold">Backend unreachable</span>
              </div>
              <p className="text-xs text-slate-400">{health.error}</p>
            </div>
          )}
        </div>

        {/* Foundation Pillars */}
        <div className="mt-14 grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#0c1836]/60 p-5 text-left transition hover:border-[#2589ff]/40">
            <Zap className="mb-3 h-5 w-5 text-[#2589ff]" />
            <h2 className="text-sm font-bold text-white">Modern Frontend</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              React, Vite, Tailwind CSS, React Router, and Axios configured for rapid iteration.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0c1836]/60 p-5 text-left transition hover:border-[#2589ff]/40">
            <ShieldCheck className="mb-3 h-5 w-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Hardened Backend</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Express.js with Helmet, CORS, centralized env config, and graceful error handling.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0c1836]/60 p-5 text-left transition hover:border-[#2589ff]/40">
            <Globe className="mb-3 h-5 w-5 text-[#56a6ff]" />
            <h2 className="text-sm font-bold text-white">Cloud Ready</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Prepared for MongoDB Atlas and native WebSocket scaling in upcoming steps.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
