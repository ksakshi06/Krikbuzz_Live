import {
  getBallsSince,
  getMatchDetails,
  listMatches,
  parseSinceParam,
} from '../services/matchService.js';

export async function handleListMatches(_req, res, next) {
  try {
    const matches = await listMatches();
    res.status(200).json({ matches });
  } catch (err) {
    next(err);
  }
}

export async function handleGetMatch(req, res, next) {
  try {
    const { matchId } = req.params;
    const details = await getMatchDetails(matchId);

    if (!details) {
      return res.status(404).json({ error: `Match not found: ${matchId}` });
    }

    return res.status(200).json(details);
  } catch (err) {
    return next(err);
  }
}

export async function handleGetMatchBalls(req, res, next) {
  try {
    const { matchId } = req.params;
    const since = parseSinceParam(req.query.since);

    const details = await getMatchDetails(matchId);
    if (!details) {
      return res.status(404).json({ error: `Match not found: ${matchId}` });
    }

    const balls = await getBallsSince(matchId, since);
    return res.status(200).json({
      matchId,
      since,
      count: balls.length,
      balls,
    });
  } catch (err) {
    return next(err);
  }
}
