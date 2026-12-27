import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import BallEvent from '../models/BallEvent.js';
import {
  computeNextScore,
  isInningsComplete,
  validateDeliveryInput,
} from './scoringService.js';

export function parseSinceParam(raw) {
  if (raw === undefined || raw === null || raw === '') return 0;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 0) {
    const err = new Error('Query parameter "since" must be a non-negative integer');
    err.statusCode = 400;
    throw err;
  }
  return num;
}

export async function listMatches() {
  return Match.find({})
    .sort({ updatedAt: -1 })
    .select('-__v')
    .lean();
}

export async function getMatchDetails(matchId) {
  const match = await Match.findOne({ matchId }).select('-__v').lean();
  if (!match) {
    return null;
  }

  const innings = await Innings.find({ matchId })
    .sort({ inningsNumber: 1 })
    .select('-__v')
    .lean();

  return { match, innings };
}

export async function getBallsSince(matchId, since = 0) {
  const safeSince = parseSinceParam(since);
  return BallEvent.find({
    matchId,
    sequenceId: { $gt: safeSince },
  })
    .sort({ sequenceId: 1 })
    .select('-__v')
    .lean();
}

/**
 * Atomically allocates the next monotonic sequenceId for a match,
 * persists the BallEvent, and updates the Innings and Match summaries.
 */
export async function recordDelivery(matchId, rawDelivery) {
  const delivery = validateDeliveryInput(rawDelivery);

  // Guard BEFORE incrementing lastSequence so completed innings never allocate wasted sequence IDs
  const existingMatch = await Match.findOne({ matchId }).lean();
  if (!existingMatch) {
    const err = new Error(`Match not found: ${matchId}`);
    err.statusCode = 404;
    throw err;
  }

  if (existingMatch.status === 'completed' || existingMatch.status === 'innings_break') {
    const err = new Error(
      `Cannot record delivery: match "${matchId}" is in status "${existingMatch.status}"`
    );
    err.statusCode = 409;
    throw err;
  }

  let innings = await Innings.findOne({
    matchId,
    inningsNumber: delivery.inningsNumber,
  });

  if (innings && isInningsComplete(innings, existingMatch.maxOvers)) {
    const err = new Error(
      `Cannot record delivery: innings ${delivery.inningsNumber} for match "${matchId}" is already completed`
    );
    err.statusCode = 409;
    throw err;
  }

  // Atomic sequence increment guarantees uniqueness and monotonicity per match
  const match = await Match.findOneAndUpdate(
    { matchId },
    { $inc: { lastSequence: 1 } },
    { new: true }
  );

  const sequenceId = match.lastSequence;

  if (!innings) {
    const battingTeam =
      delivery.inningsNumber === 1 ? match.teams.teamA.shortName : match.teams.teamB.shortName;
    const bowlingTeam =
      delivery.inningsNumber === 1 ? match.teams.teamB.shortName : match.teams.teamA.shortName;

    innings = await Innings.create({
      matchId,
      inningsNumber: delivery.inningsNumber,
      battingTeam,
      bowlingTeam,
    });
  }

  const score = computeNextScore(innings, delivery, match.maxOvers);

  const ballEvent = await BallEvent.create({
    matchId,
    sequenceId,
    inningsNumber: delivery.inningsNumber,
    over: score.over,
    ball: score.ball,
    isLegalDelivery: score.isLegalDelivery,
    batter: delivery.batter,
    bowler: delivery.bowler,
    runs: delivery.runs,
    extras: delivery.extras,
    totalRuns: score.deliveryTotalRuns,
    wicket: delivery.wicket,
    timestamp: delivery.timestamp,
  });

  innings.totalRuns = score.totalRuns;
  innings.totalWickets = score.totalWickets;
  innings.legalBalls = score.legalBalls;
  innings.overs = score.overs;
  innings.extras = score.extras;
  innings.status = score.inningsEnded ? 'completed' : 'in_progress';
  await innings.save();

  const updatedMatch = await Match.findOneAndUpdate(
    { matchId },
    {
      $set: {
        status:
          score.inningsEnded && delivery.inningsNumber === 2
            ? 'completed'
            : score.inningsEnded
              ? 'innings_break'
              : 'live',
        currentInnings: delivery.inningsNumber,
        summary: {
          totalRuns: score.totalRuns,
          totalWickets: score.totalWickets,
          legalBalls: score.legalBalls,
          overs: score.overs,
        },
      },
    },
    { new: true }
  ).lean();

  return {
    ballEvent: ballEvent.toObject(),
    innings: innings.toObject(),
    match: updatedMatch,
  };
}
