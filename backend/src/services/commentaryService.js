import BallEvent from '../models/BallEvent.js';
import { broadcastMatchEvent } from './websocketService.js';

function pickTemplate(templates, seed) {
  const idx = Math.abs(Number(seed) || 0) % templates.length;
  return templates[idx];
}

export function generateFallbackCommentary(ball, context = {}) {
  const batter = ball?.batter || 'The batter';
  const bowler = ball?.bowler || 'The bowler';
  const score = context.innings
    ? ` Score moves to ${context.innings.totalRuns}/${context.innings.totalWickets}.`
    : '';
  const seq = ball?.sequenceId || 0;

  if (ball?.wicket?.isWicket) {
    const kind = ball.wicket.kind || 'out';
    const player = ball.wicket.playerOut || batter;
    return (
      pickTemplate(
        [
          `OUT! ${bowler} strikes! ${player} is ${kind} — huge moment in the innings.`,
          `WICKET! ${bowler} breaks through and sends ${player} packing (${kind}).`,
          `Gone! ${player} departs (${kind}) off ${bowler}. That changes the momentum.`,
        ],
        seq
      ) + score
    );
  }

  const extraType = ball?.extras?.type || 'none';
  if (extraType === 'wide') {
    return (
      pickTemplate(
        [
          `${bowler} strays down the leg side — called a wide. Extra run added.`,
          `Too wide from ${bowler}. The umpire stretches the arms for a wide.`,
        ],
        seq
      ) + score
    );
  }
  if (extraType === 'no_ball') {
    return (
      pickTemplate(
        [
          `No-ball! ${bowler} oversteps. Free hit coming up!`,
          `Foot fault from ${bowler}, signaled a no-ball by the umpire.`,
        ],
        seq
      ) + score
    );
  }

  const runs = ball?.runs ?? 0;
  if (runs === 6) {
    return (
      pickTemplate(
        [
          `SIX! ${batter} launches ${bowler} clean over the ropes. Magnificent strike!`,
          `Into the stands! ${batter} sends ${bowler} flying for a towering maximum.`,
          `Bang! Effortless timing from ${batter} off ${bowler} — all the way for six!`,
        ],
        seq
      ) + score
    );
  }
  if (runs === 4) {
    return (
      pickTemplate(
        [
          `FOUR! Crisp stroke by ${batter} off ${bowler}, racing away to the boundary.`,
          `Cracking shot! ${batter} finds the gap against ${bowler} for four.`,
          `Boundary! ${batter} leans into the drive off ${bowler} and picks up four.`,
        ],
        seq
      ) + score
    );
  }
  if (runs === 0) {
    return pickTemplate(
      [
        `Dot ball. Tight line from ${bowler}, defended watchfully by ${batter}.`,
        `No run. ${batter} keeps it out solidly against ${bowler}.`,
        `Good length from ${bowler}, dot ball building pressure on ${batter}.`,
      ],
      seq
    );
  }

  return (
    pickTemplate(
      [
        `${batter} works ${bowler} into the gap for ${runs} run${runs > 1 ? 's' : ''}.`,
        `Smart rotation of strike as ${batter} picks up ${runs} off ${bowler}.`,
        `${runs} run${runs > 1 ? 's' : ''} taken calmly by ${batter} against ${bowler}.`,
      ],
      seq
    ) + score
  );
}

export async function generateCommentary(ball, context = {}) {
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) {
    return generateFallbackCommentary(ball, context);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const prompt = JSON.stringify({
      over: `${ball.over}.${ball.ball}`,
      batter: ball.batter,
      bowler: ball.bowler,
      runs: ball.runs,
      extras: ball.extras,
      wicket: ball.wicket,
      score: context.innings
        ? `${context.innings.totalRuns}/${context.innings.totalWickets} (${context.innings.overs})`
        : null,
    });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        max_tokens: 60,
        messages: [
          {
            role: 'system',
            content:
              'You are a concise, energetic professional cricket commentator. Write 1-2 short sentences describing the delivery strictly from the provided JSON data.',
          },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return generateFallbackCommentary(ball, context);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || generateFallbackCommentary(ball, context);
  } catch (err) {
    console.warn(`[AI] Commentary fallback (${err.message})`);
    return generateFallbackCommentary(ball, context);
  }
}

/**
 * Generates commentary asynchronously, persists it idempotently on BallEvent
 * (never duplicating for the same delivery), and broadcasts commentary_added.
 */
export async function attachAndBroadcastCommentary(matchId, ballEvent, context = {}) {
  const commentary = await generateCommentary(ballEvent, context);

  const updated = await BallEvent.findOneAndUpdate(
    {
      matchId,
      sequenceId: ballEvent.sequenceId,
      $or: [{ commentary: null }, { commentary: '' }],
    },
    { $set: { commentary } },
    { new: true }
  ).lean();

  if (!updated) {
    return null;
  }

  broadcastMatchEvent(matchId, 'commentary_added', {
    sequenceId: updated.sequenceId,
    commentary: updated.commentary,
  });

  return updated.commentary;
}
