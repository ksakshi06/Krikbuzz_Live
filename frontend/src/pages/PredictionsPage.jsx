import { useCallback, useEffect, useState } from 'react';
import { Target, CheckCircle2, AlertCircle, Lock, Clock } from 'lucide-react';
import { fetchMatch } from '../services/matchApi.js';
import { fetchMyPredictions, submitPrediction } from '../services/predictionApi.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

const MATCH_ID = 'demo';
const BUCKETS = [
  { value: '0-5', label: '0–5 runs', hint: 'Low-scoring over' },
  { value: '6-10', label: '6–10 runs', hint: 'Steady over' },
  { value: '11+', label: '11+ runs', hint: 'Big over' },
];

export default function PredictionsPage() {
  const [match, setMatch] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [selectedOver, setSelectedOver] = useState(1);
  const [selectedBucket, setSelectedBucket] = useState('6-10');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [details, myPreds] = await Promise.all([
        fetchMatch(MATCH_ID),
        fetchMyPredictions(MATCH_ID),
      ]);
      const m = details.match;
      setMatch(m);
      setPredictions(myPreds);

      const completedOvers = Math.floor((m?.summary?.legalBalls || 0) / 6);
      const nextOpenOver = Math.min((m?.maxOvers || 20) - 1, completedOvers + 1);
      setSelectedOver(nextOpenOver);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await submitPrediction({
        matchId: MATCH_ID,
        inningsNumber: match?.currentInnings || 1,
        overNumber: selectedOver,
        predictedBucket: selectedBucket,
      });
      setFeedback({
        type: 'success',
        text: `Prediction saved for Over ${selectedOver + 1} (${selectedBucket} runs).`,
      });
      const updated = await fetchMyPredictions(MATCH_ID);
      setPredictions(updated);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-28">
        <LoadingSpinner label="Loading predictions..." />
      </div>
    );
  }

  const maxOvers = match?.maxOvers || 20;
  const completedOvers = Math.floor((match?.summary?.legalBalls || 0) / 6);
  const openOvers = [];
  for (let o = completedOvers + 1; o < maxOvers; o += 1) {
    openOvers.push(o);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/10 bg-[#0c1836]/80 p-6 shadow-xl sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2589ff]/15 text-[#56a6ff]">
            <Target className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Over Predictions</h1>
            <p className="text-xs text-slate-400">
              Exact bucket: <span className="text-emerald-400 font-semibold">+10 pts</span> &bull;
              Adjacent bucket: <span className="text-cyan-400 font-semibold">+3 pts</span>
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-5 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/30 bg-red-500/10 text-red-400'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {openOvers.length === 0 ? (
          <div className="mt-6 rounded-xl border border-white/10 bg-[#060d1f]/60 p-6 text-center text-sm text-slate-400">
            No upcoming overs are currently open for predictions.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="overSelect" className="mb-1.5 block text-xs font-semibold text-slate-300">
                Upcoming Over
              </label>
              <select
                id="overSelect"
                value={selectedOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="w-full max-w-xs rounded-lg border border-white/15 bg-[#060d1f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2589ff]"
              >
                {openOvers.map((o) => (
                  <option key={o} value={o}>
                    Over {o + 1} (Innings {match?.currentInnings || 1})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {BUCKETS.map((b) => {
                const active = selectedBucket === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    onClick={() => setSelectedBucket(b.value)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-[#2589ff] bg-[#2589ff]/15 ring-1 ring-[#2589ff]/40'
                        : 'border-white/10 bg-[#060d1f]/60 hover:border-white/25'
                    }`}
                  >
                    <p className="text-base font-extrabold text-white">{b.label}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{b.hint}</p>
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2589ff] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#56a6ff] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Submit Prediction'}
            </button>
          </form>
        )}
      </div>

      {/* User prediction history */}
      <section className="rounded-2xl border border-white/10 bg-[#0c1836]/60 p-6">
        <h2 className="mb-4 text-lg font-extrabold text-white">Your Predictions</h2>
        {predictions.length === 0 ? (
          <p className="text-sm text-slate-400">You haven&apos;t submitted any predictions yet.</p>
        ) : (
          <div className="space-y-2.5">
            {predictions.map((p) => (
              <div
                key={p._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#060d1f]/70 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">
                    Innings {p.inningsNumber} &bull; Over {p.overNumber + 1}
                  </p>
                  <p className="text-xs text-slate-400">
                    Predicted: <span className="font-semibold text-[#56a6ff]">{p.predictedBucket}</span>
                    {p.status === 'scored' && (
                      <>
                        {' '}
                        &bull; Actual: <span className="font-semibold text-white">{p.actualRuns} runs ({p.actualBucket})</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {p.status === 'scored' && (
                    <span className="text-sm font-extrabold text-emerald-400">
                      +{p.pointsAwarded} pts
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      p.status === 'scored'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : p.status === 'locked'
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                          : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                    }`}
                  >
                    {p.status === 'locked' && <Lock className="h-3 w-3" />}
                    {p.status === 'open' && <Clock className="h-3 w-3" />}
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
