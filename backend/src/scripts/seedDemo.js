import { connectDB, disconnectDB } from '../config/db.js';
import { ensureDemoMatch } from '../services/demoSimulatorService.js';

async function runSeed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[SEED] Cannot seed demo match: MongoDB is not connected.');
    process.exit(1);
  }

  try {
    const { match, innings } = await ensureDemoMatch();
    console.log('[SEED] Demo match ensured:', {
      matchId: match.matchId,
      title: match.title,
      status: match.status,
      lastSequence: match.lastSequence,
    });
    console.log('[SEED] Demo innings 1 ensured:', {
      matchId: innings.matchId,
      inningsNumber: innings.inningsNumber,
      battingTeam: innings.battingTeam,
      bowlingTeam: innings.bowlingTeam,
      totalRuns: innings.totalRuns,
      totalWickets: innings.totalWickets,
      legalBalls: innings.legalBalls,
      overs: innings.overs,
    });
  } finally {
    await disconnectDB();
  }
}

runSeed().catch((err) => {
  console.error('[SEED] Error:', err.message);
  process.exit(1);
});
