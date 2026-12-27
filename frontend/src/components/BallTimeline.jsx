import { Clock, AlertTriangle } from 'lucide-react';
import {
  formatBallOutcome,
  formatOverBall,
  getDeliveryBadge,
} from '../utils/cricket.js';

export default function BallTimeline({ balls = [] }) {
  if (balls.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0c1836]/50 p-10 text-center">
        <Clock className="mx-auto mb-3 h-8 w-8 text-slate-500" />
        <h3 className="text-base font-bold text-white">Waiting for live deliveries</h3>
        <p className="mt-1 text-sm text-slate-400">
          Deliveries will appear here automatically as soon as they are bowled.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {balls.map((ball, index) => {
        const badge = getDeliveryBadge(ball);
        const isWicket = Boolean(ball?.wicket?.isWicket);
        const isExtra = ball?.extras?.type && ball.extras.type !== 'none';
        const isLatest = index === 0;

        return (
          <article
            key={ball.sequenceId}
            className={`flex items-start gap-4 rounded-xl border p-4 transition ${
              isWicket
                ? 'border-red-500/35 bg-red-500/5'
                : isLatest
                  ? 'border-[#2589ff]/40 bg-[#0c1836]/90'
                  : 'border-white/10 bg-[#0c1836]/60 hover:border-white/20'
            }`}
          >
            {/* Over.Ball */}
            <div className="w-12 shrink-0 text-center">
              <p className="text-sm font-extrabold text-white">{formatOverBall(ball)}</p>
              <p className="text-[10px] font-medium text-slate-500">#{ball.sequenceId}</p>
            </div>

            {/* Outcome badge */}
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-black ${badge.className}`}
            >
              {badge.label}
            </div>

            {/* Details */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">
                  {ball.bowler}{' '}
                  <span className="font-normal text-slate-400">to</span> {ball.batter}
                </p>
                <span className="text-xs font-bold text-slate-300">
                  {ball.totalRuns} run{ball.totalRuns !== 1 ? 's' : ''}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-300">{formatBallOutcome(ball)}</p>

              {ball.commentary && (
                <p className="mt-1.5 rounded-r-lg border-l-2 border-lime-400/70 bg-lime-400/5 py-1 pl-2.5 pr-2 text-xs italic text-slate-200">
                  {ball.commentary}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                {isWicket && (
                  <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-0.5 font-bold uppercase text-red-400">
                    <AlertTriangle className="h-3 w-3" />
                    Wicket
                  </span>
                )}
                {isExtra && (
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold uppercase text-amber-300">
                    {ball.extras.type.replace('_', ' ')} +{ball.extras.runs}
                  </span>
                )}
                {!ball.isLegalDelivery && (
                  <span className="rounded bg-white/10 px-2 py-0.5 font-medium text-slate-300">
                    Re-bowl
                  </span>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
