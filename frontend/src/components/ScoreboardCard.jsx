import { MapPin, Trophy, Activity } from 'lucide-react';
import { calculateRunRate, getDeliveryBadge } from '../utils/cricket.js';
import ConnectionBadge from './ConnectionBadge.jsx';

export default function ScoreboardCard({ match, innings, recentBalls = [], wsStatus }) {
  const teamA = match?.teams?.teamA || { name: 'Team A', shortName: 'TMA' };
  const teamB = match?.teams?.teamB || { name: 'Team B', shortName: 'TMB' };
  const totalRuns = innings?.totalRuns ?? match?.summary?.totalRuns ?? 0;
  const totalWickets = innings?.totalWickets ?? match?.summary?.totalWickets ?? 0;
  const legalBalls = innings?.legalBalls ?? match?.summary?.legalBalls ?? 0;
  const overs = innings?.overs ?? match?.summary?.overs ?? '0.0';
  const crr = calculateRunRate(totalRuns, legalBalls);
  const extrasTotal = innings?.extras?.total ?? 0;
  const isLive = match?.status === 'live';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0c1836] via-[#09142c] to-[#060d1f] p-6 shadow-2xl sm:p-8">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #2589ff, transparent 70%)' }}
      />

      {/* Top metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-300">
          {isLive && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-bold uppercase tracking-wider text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-[#2589ff]/30 bg-[#2589ff]/10 px-2.5 py-0.5 font-semibold text-[#56a6ff]">
            <Trophy className="h-3 w-3" />
            {match?.format || 'T20'}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" />
            {match?.venue || 'Venue TBD'}
          </span>
        </div>

        <ConnectionBadge status={wsStatus} />
      </div>

      {/* Main score area */}
      <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            {match?.title || `${teamA.name} vs ${teamB.name}`}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {teamA.name}{' '}
              <span className="text-base font-semibold text-slate-400">({teamA.shortName})</span>
            </h1>
            <span className="text-sm font-bold text-[#2589ff]">vs</span>
            <h1 className="text-2xl font-black tracking-tight text-slate-200 sm:text-3xl">
              {teamB.name}{' '}
              <span className="text-base font-semibold text-slate-400">({teamB.shortName})</span>
            </h1>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-4">
            <div className="text-5xl font-black tracking-tight text-white sm:text-6xl">
              {totalRuns}
              <span className="text-[#56a6ff]">/{totalWickets}</span>
            </div>
            <div className="text-lg font-semibold text-slate-300">
              {overs} <span className="text-sm font-normal text-slate-400">overs</span>
            </div>
          </div>
        </div>

        {/* Key analytics tiles */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#060d1f]/70 px-4 py-3 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Innings
            </p>
            <p className="mt-1 text-xl font-extrabold text-white">
              {innings?.inningsNumber ?? match?.currentInnings ?? 1}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#060d1f]/70 px-4 py-3 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              CRR
            </p>
            <p className="mt-1 text-xl font-extrabold text-cyan-400">{crr}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#060d1f]/70 px-4 py-3 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Extras
            </p>
            <p className="mt-1 text-xl font-extrabold text-amber-300">{extrasTotal}</p>
          </div>
        </div>
      </div>

      {/* Recent deliveries ribbon */}
      {recentBalls.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Activity className="h-3.5 w-3.5 text-[#2589ff]" />
            Recent
          </span>
          {recentBalls.map((ball) => {
            const badge = getDeliveryBadge(ball);
            return (
              <span
                key={ball.sequenceId}
                title={`Seq #${ball.sequenceId} • ${ball.over}.${ball.ball}`}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-xs font-bold ${badge.className}`}
              >
                {badge.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
