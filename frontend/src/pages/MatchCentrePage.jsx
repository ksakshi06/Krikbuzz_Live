import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { fetchMatch, fetchMatchBalls } from '../services/matchApi.js';
import useMatchSocket from '../hooks/useMatchSocket.js';
import ScoreboardCard from '../components/ScoreboardCard.jsx';
import BallTimeline from '../components/BallTimeline.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function MatchCentrePage() {
  const { matchId = 'demo' } = useParams();

  const [match, setMatch] = useState(null);
  const [innings, setInnings] = useState(null);
  const [balls, setBalls] = useState([]);
  const [initialSequence, setInitialSequence] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const seenSequencesRef = useRef(new Set());

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    seenSequencesRef.current = new Set();

    try {
      const [matchDetails, ballPayload] = await Promise.all([
        fetchMatch(matchId),
        fetchMatchBalls(matchId, 0),
      ]);

      const fetchedMatch = matchDetails.match;
      const fetchedInnings =
        matchDetails.innings?.find((i) => i.inningsNumber === fetchedMatch?.currentInnings) ||
        matchDetails.innings?.[0] ||
        null;

      const sortedBalls = [...(ballPayload.balls || [])].sort(
        (a, b) => b.sequenceId - a.sequenceId
      );
      for (const b of sortedBalls) {
        seenSequencesRef.current.add(b.sequenceId);
      }

      const maxSeq = sortedBalls.length > 0 ? sortedBalls[0].sequenceId : fetchedMatch?.lastSequence || 0;

      setMatch(fetchedMatch);
      setInnings(fetchedInnings);
      setBalls(sortedBalls);
      setInitialSequence(maxSeq);
    } catch (err) {
      setError(err.message || 'Failed to load match data.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Refresh authoritative match & innings snapshot from backend
  const syncMatchSummary = useCallback(async () => {
    try {
      const details = await fetchMatch(matchId);
      setMatch(details.match);
      const activeInnings =
        details.innings?.find((i) => i.inningsNumber === details.match?.currentInnings) ||
        details.innings?.[0] ||
        null;
      setInnings(activeInnings);
    } catch {
      // Keep current view if background summary sync fails
    }
  }, [matchId]);

  const handleBallEvent = useCallback(
    (ball) => {
      if (!ball || typeof ball.sequenceId !== 'number') return;
      if (seenSequencesRef.current.has(ball.sequenceId)) return;

      seenSequencesRef.current.add(ball.sequenceId);

      setBalls((prev) => {
        const next = [ball, ...prev];
        next.sort((a, b) => b.sequenceId - a.sequenceId);
        return next;
      });

      // Keep backend as the source of truth for scoreboard totals
      syncMatchSummary();
    },
    [syncMatchSummary]
  );

  const { status: wsStatus } = useMatchSocket({
    matchId,
    enabled: !loading && !error && Boolean(match),
    initialSequence,
    onBallEvent: handleBallEvent,
  });

  const recentBalls = useMemo(() => [...balls.slice(0, 8)].reverse(), [balls]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-28">
        <LoadingSpinner label="Loading live match centre..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <div className="rounded-2xl border border-red-500/30 bg-[#0c1836] p-8 text-center">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
          <h2 className="text-xl font-bold text-white">Unable to load match</h2>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
          <button
            type="button"
            onClick={loadInitialData}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#2589ff] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#56a6ff]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <ScoreboardCard
        match={match}
        innings={innings}
        recentBalls={recentBalls}
        wsStatus={wsStatus}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Live Ball-by-Ball Feed
            </h2>
            <span className="text-xs font-medium text-slate-400">
              {balls.length} deliver{balls.length === 1 ? 'y' : 'ies'}
            </span>
          </div>

          <BallTimeline balls={balls} />
        </section>

        <div className="lg:col-span-1">
          <ChatPanel matchId={matchId} />
        </div>
      </div>
    </div>
  );
}
