import { useEffect, useState } from 'react';
import { Trophy, AlertCircle } from 'lucide-react';
import { fetchLeaderboard } from '../services/predictionApi.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

const MATCH_ID = 'demo';

export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await fetchLeaderboard(MATCH_ID);
        if (active) setRows(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-28">
        <LoadingSpinner label="Loading leaderboard..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/10 bg-[#0c1836]/80 p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Live Leaderboard</h1>
            <p className="text-xs text-slate-400">Top predictors for match: {MATCH_ID}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No scored predictions yet. Submit a prediction for an upcoming over to climb the board!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Rank</th>
                  <th className="py-3 pr-4">Fan</th>
                  <th className="py-3 pr-4 text-right">Exact</th>
                  <th className="py-3 pr-4 text-right">Scored</th>
                  <th className="py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.userId}
                    className="border-b border-white/5 transition hover:bg-white/5"
                  >
                    <td className="py-3 pr-4 font-extrabold text-slate-300">#{idx + 1}</td>
                    <td className="py-3 pr-4 font-semibold text-white">{row.name}</td>
                    <td className="py-3 pr-4 text-right text-cyan-400">{row.exactHits}</td>
                    <td className="py-3 pr-4 text-right text-slate-300">{row.predictionsCount}</td>
                    <td className="py-3 text-right font-black text-emerald-400">
                      {row.totalPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
