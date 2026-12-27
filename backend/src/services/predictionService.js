import Prediction, { PREDICTION_BUCKETS } from '../models/Prediction.js';
import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import BallEvent from '../models/BallEvent.js';

export function getRunBucket(runs) {
  const safeRuns = Math.max(0, Number(runs) || 0);
  if (safeRuns <= 5) return '0-5';
  if (safeRuns <= 10) return '6-10';
  return '11+';
}

export function calculatePoints(predictedBucket, actualBucket) {
  const predIdx = PREDICTION_BUCKETS.indexOf(predictedBucket);
  const actualIdx = PREDICTION_BUCKETS.indexOf(actualBucket);
  if (predIdx === -1 || actualIdx === -1) return 0;

  const diff = Math.abs(predIdx - actualIdx);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}

export function validatePredictionInput(input) {
  if (!input || typeof input !== 'object') {
    const err = new Error('Prediction payload must be an object');
    err.statusCode = 400;
    throw err;
  }

  const matchId = typeof input.matchId === 'string' ? input.matchId.trim() : '';
  if (!matchId) {
    const err = new Error('matchId is required');
    err.statusCode = 400;
    throw err;
  }

  const inningsNumber = Number(input.inningsNumber ?? 1);
  if (!Number.isInteger(inningsNumber) || inningsNumber < 1 || inningsNumber > 2) {
    const err = new Error('inningsNumber must be 1 or 2');
    err.statusCode = 400;
    throw err;
  }

  const overNumber = Number(input.overNumber);
  if (!Number.isInteger(overNumber) || overNumber < 0) {
    const err = new Error('overNumber must be a non-negative integer');
    err.statusCode = 400;
    throw err;
  }

  const predictedBucket = input.predictedBucket;
  if (!PREDICTION_BUCKETS.includes(predictedBucket)) {
    const err = new Error(
      `predictedBucket must be one of: ${PREDICTION_BUCKETS.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  return { matchId, inningsNumber, overNumber, predictedBucket };
}

export async function submitPrediction({ userId, matchId, inningsNumber, overNumber, predictedBucket }) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) {
    const err = new Error(`Match not found: ${matchId}`);
    err.statusCode = 404;
    throw err;
  }

  if (match.status === 'completed') {
    const err = new Error('Cannot submit predictions for a completed match');
    err.statusCode = 409;
    throw err;
  }

  if (overNumber >= match.maxOvers) {
    const err = new Error(`overNumber must be less than ${match.maxOvers}`);
    err.statusCode = 400;
    throw err;
  }

  const innings = await Innings.findOne({ matchId, inningsNumber }).lean();
  if (innings && innings.status === 'completed') {
    const err = new Error(`Innings ${inningsNumber} is already completed`);
    err.statusCode = 409;
    throw err;
  }

  // Never accept predictions for an already-started or completed over
  const overStarted = await BallEvent.exists({
    matchId,
    inningsNumber,
    over: overNumber,
  });
  if (overStarted) {
    const err = new Error(
      `Predictions for over ${overNumber + 1} are locked because the over has already started`
    );
    err.statusCode = 409;
    throw err;
  }

  const filter = { userId, matchId, inningsNumber, overNumber };

  const existing = await Prediction.findOne(filter).lean();
  if (existing && existing.status !== 'open') {
    const err = new Error(`Prediction for over ${overNumber + 1} is already ${existing.status}`);
    err.statusCode = 409;
    throw err;
  }

  const prediction = await Prediction.findOneAndUpdate(
    { ...filter, status: 'open' },
    {
      $set: { predictedBucket },
      $setOnInsert: {
        userId,
        matchId,
        inningsNumber,
        overNumber,
        status: 'open',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return prediction.toObject();
}

export async function lockOverPredictions(matchId, inningsNumber, overNumber) {
  const result = await Prediction.updateMany(
    { matchId, inningsNumber, overNumber, status: 'open' },
    { $set: { status: 'locked' } }
  );
  return result.modifiedCount || 0;
}

export async function scoreOverPredictions(matchId, inningsNumber, overNumber) {
  const balls = await BallEvent.find({
    matchId,
    inningsNumber,
    over: overNumber,
  })
    .select('totalRuns')
    .lean();

  if (balls.length === 0) {
    return { scoredCount: 0, actualRuns: 0, actualBucket: null };
  }

  const actualRuns = balls.reduce((sum, b) => sum + (b.totalRuns || 0), 0);
  const actualBucket = getRunBucket(actualRuns);

  const pending = await Prediction.find({
    matchId,
    inningsNumber,
    overNumber,
    status: { $ne: 'scored' },
  }).lean();

  let scoredCount = 0;
  for (const pred of pending) {
    const pointsAwarded = calculatePoints(pred.predictedBucket, actualBucket);
    const updated = await Prediction.findOneAndUpdate(
      { _id: pred._id, status: { $ne: 'scored' } },
      {
        $set: {
          actualRuns,
          actualBucket,
          pointsAwarded,
          status: 'scored',
        },
      },
      { new: true }
    );
    if (updated) scoredCount += 1;
  }

  return { scoredCount, actualRuns, actualBucket };
}

export async function getMatchPredictions(matchId) {
  return Prediction.find({ matchId })
    .sort({ inningsNumber: -1, overNumber: -1, createdAt: -1 })
    .select('-__v')
    .lean();
}

export async function getUserPredictions(matchId, userId) {
  return Prediction.find({ matchId, userId })
    .sort({ inningsNumber: -1, overNumber: -1 })
    .select('-__v')
    .lean();
}

export async function getLeaderboard(matchId) {
  return Prediction.aggregate([
    { $match: { matchId, status: 'scored' } },
    {
      $group: {
        _id: '$userId',
        totalPoints: { $sum: '$pointsAwarded' },
        predictionsCount: { $sum: 1 },
        exactHits: {
          $sum: { $cond: [{ $eq: ['$pointsAwarded', 10] }, 1, 0] },
        },
      },
    },
    { $sort: { totalPoints: -1, exactHits: -1, _id: 1 } },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        userId: { $toString: '$_id' },
        name: { $ifNull: ['$user.name', 'Fan'] },
        totalPoints: 1,
        predictionsCount: 1,
        exactHits: 1,
      },
    },
  ]);
}
