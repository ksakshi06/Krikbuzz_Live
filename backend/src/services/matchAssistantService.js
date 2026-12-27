import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import BallEvent from '../models/BallEvent.js';
import { sanitizeMessage } from './moderationService.js';

export function computeStatsFromBalls(balls = []) {
  const batters = new Map();
  const bowlers = new Map();
  const overRuns = new Map();

  for (const b of balls) {
    const batter = b.batter || 'Unknown';
    const bowler = b.bowler || 'Unknown';

    const bt = batters.get(batter) || { name: batter, runs: 0, balls: 0, fours: 0, sixes: 0 };
    bt.runs += b.runs || 0;
    if (b.extras?.type !== 'wide') bt.balls += 1;
    if (b.runs === 4) bt.fours += 1;
    if (b.runs === 6) bt.sixes += 1;
    batters.set(batter, bt);

    const bw = bowlers.get(bowler) || { name: bowler, wickets: 0, runsConceded: 0, legalBalls: 0 };
    bw.runsConceded += b.totalRuns || 0;
    if (b.isLegalDelivery) bw.legalBalls += 1;
    if (b.wicket?.isWicket) bw.wickets += 1;
    bowlers.set(bowler, bw);

    const overKey = b.over ?? 0;
    overRuns.set(overKey, (overRuns.get(overKey) || 0) + (b.totalRuns || 0));
  }

  const topBatters = [...batters.values()].sort((a, b) => b.runs - a.runs || a.balls - b.balls);
  const topBowlers = [...bowlers.values()].sort(
    (a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded
  );

  const sortedOvers = [...overRuns.entries()].sort((a, b) => a[0] - b[0]);
  const last5Overs = sortedOvers.slice(-5);
  const last5OversRuns = last5Overs.reduce((sum, [, r]) => sum + r, 0);

  return {
    topBatters,
    topBowlers,
    last5OversRuns,
    last5OversCount: last5Overs.length,
    last10Balls: balls.slice(-10),
  };
}

export async function buildMatchContext(matchId) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) {
    const err = new Error(`Match not found: ${matchId}`);
    err.statusCode = 404;
    throw err;
  }

  const inningsList = await Innings.find({ matchId }).sort({ inningsNumber: 1 }).lean();
  const innings =
    inningsList.find((i) => i.inningsNumber === match.currentInnings) || inningsList[0] || null;

  const balls = await BallEvent.find({ matchId }).sort({ sequenceId: 1 }).lean();
  const stats = computeStatsFromBalls(balls);

  const legalBalls = innings?.legalBalls ?? match.summary?.legalBalls ?? 0;
  const totalRuns = innings?.totalRuns ?? match.summary?.totalRuns ?? 0;
  const totalWickets = innings?.totalWickets ?? match.summary?.totalWickets ?? 0;
  const overs = innings?.overs ?? match.summary?.overs ?? '0.0';
  const crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6).toFixed(2) : '0.00';

  return {
    match: {
      matchId: match.matchId,
      title: match.title,
      status: match.status,
      format: match.format,
      venue: match.venue,
      battingTeam: innings?.battingTeam || match.teams?.teamA?.shortName,
      bowlingTeam: innings?.bowlingTeam || match.teams?.teamB?.shortName,
    },
    score: { totalRuns, totalWickets, overs, legalBalls, crr },
    stats,
    totalDeliveries: balls.length,
  };
}

export function generateGroundedFallbackAnswer(question, ctx) {
  const q = question.toLowerCase();
  const { match, score, stats } = ctx;

  if (ctx.totalDeliveries === 0) {
    return `No deliveries have been bowled yet in ${match.title}. The score is ${score.totalRuns}/${score.totalWickets} (${score.overs} overs).`;
  }

  if (q.includes('highest') || q.includes('top scorer') || q.includes('most runs')) {
    const top = stats.topBatters[0];
    return top
      ? `${top.name} is the highest scorer with ${top.runs} runs off ${top.balls} ball${top.balls === 1 ? '' : 's'} (${top.fours} fours, ${top.sixes} sixes).`
      : 'Batting statistics are not available yet.';
  }

  if (q.includes('most wickets') || q.includes('best bowler') || q.includes('top bowler')) {
    const top = stats.topBowlers[0];
    return top
      ? `${top.name} leads the bowling with ${top.wickets} wicket${top.wickets === 1 ? '' : 's'}, conceding ${top.runsConceded} runs.`
      : 'Bowling statistics are not available yet.';
  }

  if (q.includes('run rate') || q.includes('crr')) {
    return `${match.battingTeam}'s current run rate is ${score.crr} (${score.totalRuns}/${score.totalWickets} in ${score.overs} overs).`;
  }

  if (q.includes('how many wickets') || q.includes('wickets have fallen')) {
    return `${score.totalWickets} wicket${score.totalWickets === 1 ? ' has' : 's have'} fallen so far (${score.totalRuns}/${score.totalWickets} in ${score.overs} overs).`;
  }

  if (q.includes('last 5') || q.includes('last five')) {
    return `${stats.last5OversRuns} run${stats.last5OversRuns === 1 ? '' : 's'} were scored in the last ${stats.last5OversCount} over${stats.last5OversCount === 1 ? '' : 's'}.`;
  }

  if (q.includes('last 10') || q.includes('summarize')) {
    const summaryRuns = stats.last10Balls.reduce((s, b) => s + (b.totalRuns || 0), 0);
    const summaryWkts = stats.last10Balls.filter((b) => b.wicket?.isWicket).length;
    return `In the last ${stats.last10Balls.length} deliveries, ${summaryRuns} runs were scored and ${summaryWkts} wicket${summaryWkts === 1 ? '' : 's'} fell.`;
  }

  return `${match.title} (${match.status}): ${match.battingTeam} are ${score.totalRuns}/${score.totalWickets} in ${score.overs} overs (CRR ${score.crr}). Top batter: ${stats.topBatters[0]?.name || 'N/A'} (${stats.topBatters[0]?.runs || 0} runs).`;
}

export async function answerMatchQuestion(matchId, rawQuestion) {
  const question = sanitizeMessage(rawQuestion);
  if (!question) {
    const err = new Error('Please enter a valid question');
    err.statusCode = 400;
    throw err;
  }
  if (question.length > 300) {
    const err = new Error('Question must be 300 characters or fewer');
    err.statusCode = 400;
    throw err;
  }

  const context = await buildMatchContext(matchId);
  const openAiKey = process.env.OPENAI_API_KEY;

  if (!openAiKey) {
    return {
      answer: generateGroundedFallbackAnswer(question, context),
      provider: 'fallback',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content:
              'You are Krikbuzz Live Match Assistant. Answer the user question strictly using the provided JSON match data. Never invent scores, players, or stats. If data is unavailable, say so clearly. Keep answers concise.',
          },
          {
            role: 'user',
            content: `Match Data:\n${JSON.stringify(context)}\n\nQuestion: ${question}`,
          },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        answer: generateGroundedFallbackAnswer(question, context),
        provider: 'fallback',
      };
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content?.trim();
    return {
      answer: answer || generateGroundedFallbackAnswer(question, context),
      provider: answer ? 'ai' : 'fallback',
    };
  } catch (err) {
    console.warn(`[AI] Match assistant fallback (${err.message})`);
    return {
      answer: generateGroundedFallbackAnswer(question, context),
      provider: 'fallback',
    };
  }
}
