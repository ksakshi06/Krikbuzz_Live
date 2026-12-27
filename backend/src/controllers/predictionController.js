import {
  getLeaderboard,
  getMatchPredictions,
  getUserPredictions,
  submitPrediction,
  validatePredictionInput,
} from '../services/predictionService.js';
import { broadcastMatchEvent } from '../services/websocketService.js';

export async function handleSubmitPrediction(req, res, next) {
  try {
    const validated = validatePredictionInput(req.body);
    // Always derive userId from authenticated JWT, never from req.body
    const prediction = await submitPrediction({
      userId: req.user.id,
      ...validated,
    });
    broadcastMatchEvent(validated.matchId, 'prediction_submitted', {
      inningsNumber: prediction.inningsNumber,
      overNumber: prediction.overNumber,
      status: prediction.status,
    });
    return res.status(201).json({ prediction });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        error: 'Prediction already exists for this over',
      });
    }
    return next(err);
  }
}

export async function handleGetMatchPredictions(req, res, next) {
  try {
    const { matchId } = req.params;
    const predictions = await getMatchPredictions(matchId);
    return res.status(200).json({ matchId, count: predictions.length, predictions });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetMyPredictions(req, res, next) {
  try {
    const { matchId } = req.params;
    const predictions = await getUserPredictions(matchId, req.user.id);
    return res.status(200).json({ matchId, count: predictions.length, predictions });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetLeaderboard(req, res, next) {
  try {
    const { matchId } = req.params;
    const leaderboard = await getLeaderboard(matchId);
    return res.status(200).json({ matchId, count: leaderboard.length, leaderboard });
  } catch (err) {
    return next(err);
  }
}
