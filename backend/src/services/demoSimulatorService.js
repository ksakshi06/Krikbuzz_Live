import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import { recordDelivery } from './matchService.js';
import { isInningsComplete } from './scoringService.js';
import { broadcastBall, broadcastMatchEvent } from './websocketService.js';
import {
  getLeaderboard,
  lockOverPredictions,
  scoreOverPredictions,
} from './predictionService.js';
import { attachAndBroadcastCommentary } from './commentaryService.js';

const DEMO_MATCH_ID = 'demo';
const BATTERS = ['R. Sharma', 'V. Kohli', 'S. Yadav', 'H. Pandya', 'R. Jadeja'];
const BOWLERS = ['M. Starc', 'P. Cummins', 'J. Hazlewood', 'A. Zampa'];
const WICKET_KINDS = ['caught', 'bowled', 'lbw'];

let intervalId = null;
let isTickRunning = false;
let batterIndex = 0;
let bowlerIndex = 0;

function pickRealisticDelivery(inningsNumber) {
  const roll = Math.random();
  const batter = BATTERS[batterIndex % BATTERS.length];
  const bowler = BOWLERS[bowlerIndex % BOWLERS.length];

  if (roll < 0.06) {
    // Wide
    return {
      inningsNumber,
      batter,
      bowler,
      runs: 0,
      extras: { type: 'wide', runs: 1 },
      wicket: { isWicket: false },
    };
  }
  if (roll < 0.10) {
    // No-ball
    return {
      inningsNumber,
      batter,
      bowler,
      runs: 0,
      extras: { type: 'no_ball', runs: 1 },
      wicket: { isWicket: false },
    };
  }
  if (roll < 0.16) {
    // Wicket
    batterIndex += 1;
    const kind = WICKET_KINDS[Math.floor(Math.random() * WICKET_KINDS.length)];
    return {
      inningsNumber,
      batter,
      bowler,
      runs: 0,
      extras: { type: 'none', runs: 0 },
      wicket: { isWicket: true, kind, playerOut: batter },
    };
  }
  if (roll < 0.42) {
    return { inningsNumber, batter, bowler, runs: 0, extras: { type: 'none', runs: 0 } };
  }
  if (roll < 0.68) {
    return { inningsNumber, batter, bowler, runs: 1, extras: { type: 'none', runs: 0 } };
  }
  if (roll < 0.80) {
    return { inningsNumber, batter, bowler, runs: 2, extras: { type: 'none', runs: 0 } };
  }
  if (roll < 0.92) {
    return { inningsNumber, batter, bowler, runs: 4, extras: { type: 'none', runs: 0 } };
  }
  return { inningsNumber, batter, bowler, runs: 6, extras: { type: 'none', runs: 0 } };
}

export async function ensureDemoMatch() {
  const match = await Match.findOneAndUpdate(
    { matchId: DEMO_MATCH_ID },
    {
      $setOnInsert: {
        matchId: DEMO_MATCH_ID,
        title: 'India vs Australia — Live Demo',
        venue: 'Wankhede Stadium, Mumbai',
        format: 'T20',
        maxOvers: 20,
        teams: {
          teamA: { name: 'India', shortName: 'IND' },
          teamB: { name: 'Australia', shortName: 'AUS' },
        },
        status: 'live',
        currentInnings: 1,
        lastSequence: 0,
        summary: {
          totalRuns: 0,
          totalWickets: 0,
          legalBalls: 0,
          overs: '0.0',
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const innings = await Innings.findOneAndUpdate(
    { matchId: DEMO_MATCH_ID, inningsNumber: 1 },
    {
      $setOnInsert: {
        matchId: DEMO_MATCH_ID,
        inningsNumber: 1,
        battingTeam: 'IND',
        bowlingTeam: 'AUS',
        totalRuns: 0,
        totalWickets: 0,
        legalBalls: 0,
        overs: '0.0',
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, total: 0 },
        target: null,
        status: 'in_progress',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return { match, innings };
}

export async function runDemoTick() {
  if (isTickRunning) return null;
  isTickRunning = true;

  try {
    const match = await Match.findOne({ matchId: DEMO_MATCH_ID }).lean();
    if (!match || match.status === 'completed' || match.status === 'innings_break') {
      console.log(
        `[SIM] Stopping simulator: match "${DEMO_MATCH_ID}" status is "${match?.status || 'missing'}"`
      );
      stopDemoSimulator();
      return null;
    }

    const inningsNumber = match.currentInnings || 1;
    const currentInnings = await Innings.findOne({
      matchId: DEMO_MATCH_ID,
      inningsNumber,
    }).lean();

    if (currentInnings && isInningsComplete(currentInnings, match.maxOvers)) {
      console.log(
        `[SIM] Stopping simulator: innings ${inningsNumber} is complete ` +
          `(${currentInnings.totalRuns}/${currentInnings.totalWickets} in ${currentInnings.overs} overs)`
      );
      stopDemoSimulator();
      return null;
    }

    const delivery = pickRealisticDelivery(inningsNumber);

    // Persist BEFORE broadcasting
    const { ballEvent, innings } = await recordDelivery(DEMO_MATCH_ID, delivery);

    if (ballEvent.isLegalDelivery && ballEvent.ball === 6) {
      bowlerIndex += 1;
    }

    // Broadcast non-blockingly
    broadcastBall(DEMO_MATCH_ID, ballEvent);

    // Generate & broadcast AI commentary asynchronously (never blocks ball broadcast or simulator)
    attachAndBroadcastCommentary(DEMO_MATCH_ID, ballEvent, { innings }).catch((err) => {
      console.error(`[AI] Commentary error seq=${ballEvent.sequenceId}: ${err.message}`);
    });

    // Non-blocking prediction locking & scoring so broadcasts are never delayed
    lockOverPredictions(DEMO_MATCH_ID, ballEvent.inningsNumber, ballEvent.over)
      .then((lockedCount) => {
        if (lockedCount > 0) {
          broadcastMatchEvent(DEMO_MATCH_ID, 'prediction_locked', {
            inningsNumber: ballEvent.inningsNumber,
            overNumber: ballEvent.over,
            lockedCount,
          });
        }
      })
      .catch((err) => {
        console.error(`[PRED] Failed to lock over ${ballEvent.over + 1}: ${err.message}`);
      });

    if (ballEvent.isLegalDelivery && ballEvent.ball === 6) {
      scoreOverPredictions(DEMO_MATCH_ID, ballEvent.inningsNumber, ballEvent.over)
        .then(async (res) => {
          broadcastMatchEvent(DEMO_MATCH_ID, 'over_scored', {
            inningsNumber: ballEvent.inningsNumber,
            overNumber: ballEvent.over,
            actualRuns: res.actualRuns,
            actualBucket: res.actualBucket,
            scoredCount: res.scoredCount,
          });
          if (res.scoredCount > 0) {
            console.log(
              `[PRED] Scored ${res.scoredCount} predictions for over ${ballEvent.over + 1} ` +
                `(${res.actualRuns} runs -> ${res.actualBucket})`
            );
            const leaderboard = await getLeaderboard(DEMO_MATCH_ID);
            broadcastMatchEvent(DEMO_MATCH_ID, 'leaderboard_updated', { leaderboard });
          }
        })
        .catch((err) => {
          console.error(`[PRED] Failed to score over ${ballEvent.over + 1}: ${err.message}`);
        });
    }

    console.log(
      `[SIM] demo seq=${ballEvent.sequenceId} ${ballEvent.over}.${ballEvent.ball} ` +
        `${innings.totalRuns}/${innings.totalWickets} (${innings.overs})`
    );

    if (isInningsComplete(innings, match.maxOvers)) {
      console.log(
        `[SIM] Innings ${inningsNumber} completed at ${innings.totalRuns}/${innings.totalWickets} ` +
          `(${innings.overs}). Stopping simulator.`
      );
      stopDemoSimulator();
    }

    return ballEvent;
  } catch (err) {
    console.error(`[SIM] Demo delivery error: ${err.message}`);
    return null;
  } finally {
    isTickRunning = false;
  }
}

export async function startDemoSimulator(intervalMs = 3000) {
  if (intervalId !== null) {
    console.warn('[SIM] Demo simulator is already running. Ignoring duplicate start.');
    return false;
  }

  await ensureDemoMatch();
  const safeInterval = Math.max(500, Number(intervalMs) || 3000);

  intervalId = setInterval(() => {
    runDemoTick();
  }, safeInterval);

  console.log(`[SIM] Demo match simulator started for match="${DEMO_MATCH_ID}" every ${safeInterval}ms`);
  return true;
}

export function stopDemoSimulator() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('[SIM] Demo match simulator stopped');
    return true;
  }
  return false;
}

export function isDemoSimulatorRunning() {
  return intervalId !== null;
}
