import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Match from '../models/Match.js';
import Innings from '../models/Innings.js';
import BallEvent from '../models/BallEvent.js';
import { ensureDemoMatch } from '../services/demoSimulatorService.js';

const DEMO_MATCH_ID = 'demo';

async function resetDemo() {
  if (env.isProduction) {
    console.error('[RESET] Refusing to reset demo match in production (NODE_ENV=production).');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[RESET] Cannot reset demo match: MongoDB is not connected.');
    process.exit(1);
  }

  try {
    const [ballsDeleted, inningsDeleted, matchesDeleted] = await Promise.all([
      BallEvent.deleteMany({ matchId: DEMO_MATCH_ID }),
      Innings.deleteMany({ matchId: DEMO_MATCH_ID }),
      Match.deleteMany({ matchId: DEMO_MATCH_ID }),
    ]);

    console.log('[RESET] Cleared previous demo records:', {
      ballsDeleted: ballsDeleted.deletedCount,
      inningsDeleted: inningsDeleted.deletedCount,
      matchesDeleted: matchesDeleted.deletedCount,
    });

    const { match, innings } = await ensureDemoMatch();
    console.log('[RESET] Fresh demo match initialized:', {
      matchId: match.matchId,
      status: match.status,
      lastSequence: match.lastSequence,
      score: `${innings.totalRuns}/${innings.totalWickets} (${innings.overs})`,
    });
  } finally {
    await disconnectDB();
  }
}

resetDemo().catch((err) => {
  console.error('[RESET] Error:', err.message);
  process.exit(1);
});
