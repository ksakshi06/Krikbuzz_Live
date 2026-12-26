import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import { recordDelivery } from './matchService.js';
import { broadcastBall } from './websocketService.js';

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
  let match = await Match.findOne({ matchId: DEMO_MATCH_ID });
  if (!match) {
    match = await Match.create({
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
    });
  }

  let innings = await Innings.findOne({ matchId: DEMO_MATCH_ID, inningsNumber: 1 });
  if (!innings) {
    innings = await Innings.create({
      matchId: DEMO_MATCH_ID,
      inningsNumber: 1,
      battingTeam: 'IND',
      bowlingTeam: 'AUS',
      status: 'in_progress',
    });
  }

  return match;
}

export async function runDemoTick() {
  if (isTickRunning) return null;
  isTickRunning = true;

  try {
    const match = await Match.findOne({ matchId: DEMO_MATCH_ID }).lean();
    if (!match || match.status === 'completed') {
      stopDemoSimulator();
      return null;
    }

    const inningsNumber = match.currentInnings || 1;
    const delivery = pickRealisticDelivery(inningsNumber);

    // Persist BEFORE broadcasting
    const { ballEvent, innings } = await recordDelivery(DEMO_MATCH_ID, delivery);

    if (ballEvent.isLegalDelivery && ballEvent.ball === 6) {
      bowlerIndex += 1;
    }

    // Broadcast non-blockingly
    broadcastBall(DEMO_MATCH_ID, ballEvent);

    console.log(
      `[SIM] demo seq=${ballEvent.sequenceId} ${ballEvent.over}.${ballEvent.ball} ` +
        `${innings.totalRuns}/${innings.totalWickets} (${innings.overs})`
    );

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
