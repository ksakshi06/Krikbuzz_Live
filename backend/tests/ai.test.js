import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateFallbackCommentary } from '../src/services/commentaryService.js';
import {
  computeStatsFromBalls,
  generateGroundedFallbackAnswer,
} from '../src/services/matchAssistantService.js';

describe('commentaryService', () => {
  it('generates context-aware fallback commentary for fours, sixes, wides, and wickets', () => {
    const four = generateFallbackCommentary(
      { sequenceId: 1, batter: 'V. Kohli', bowler: 'M. Starc', runs: 4, extras: { type: 'none' } },
      { innings: { totalRuns: 10, totalWickets: 0 } }
    );
    assert.match(four, /V\. Kohli/);
    assert.match(four, /M\. Starc/);
    assert.match(four, /10\/0/);

    const wicket = generateFallbackCommentary({
      sequenceId: 2,
      batter: 'R. Sharma',
      bowler: 'P. Cummins',
      runs: 0,
      wicket: { isWicket: true, kind: 'bowled', playerOut: 'R. Sharma' },
    });
    assert.match(wicket, /R\. Sharma/);
    assert.match(wicket, /bowled/i);

    const wide = generateFallbackCommentary({
      sequenceId: 3,
      batter: 'S. Yadav',
      bowler: 'J. Hazlewood',
      runs: 0,
      extras: { type: 'wide', runs: 1 },
    });
    assert.match(wide, /wide/i);
  });
});

describe('matchAssistantService', () => {
  const sampleBalls = [
    { sequenceId: 1, over: 0, batter: 'R. Sharma', bowler: 'M. Starc', runs: 4, totalRuns: 4, isLegalDelivery: true, extras: { type: 'none' }, wicket: { isWicket: false } },
    { sequenceId: 2, over: 0, batter: 'V. Kohli', bowler: 'M. Starc', runs: 6, totalRuns: 6, isLegalDelivery: true, extras: { type: 'none' }, wicket: { isWicket: false } },
    { sequenceId: 3, over: 0, batter: 'R. Sharma', bowler: 'M. Starc', runs: 0, totalRuns: 0, isLegalDelivery: true, extras: { type: 'none' }, wicket: { isWicket: true, kind: 'bowled' } },
  ];

  it('computes accurate batting, bowling, and recent over stats from deliveries', () => {
    const stats = computeStatsFromBalls(sampleBalls);
    assert.equal(stats.topBatters[0].name, 'V. Kohli');
    assert.equal(stats.topBatters[0].runs, 6);
    assert.equal(stats.topBowlers[0].name, 'M. Starc');
    assert.equal(stats.topBowlers[0].wickets, 1);
    assert.equal(stats.last5OversRuns, 10);
  });

  it('answers questions strictly grounded in match data', () => {
    const stats = computeStatsFromBalls(sampleBalls);
    const ctx = {
      match: { title: 'India vs Australia', status: 'live', battingTeam: 'IND' },
      score: { totalRuns: 10, totalWickets: 1, overs: '0.3', legalBalls: 3, crr: '20.00' },
      stats,
      totalDeliveries: sampleBalls.length,
    };

    assert.match(generateGroundedFallbackAnswer('Who is the highest scorer?', ctx), /V\. Kohli.*6/);
    assert.match(generateGroundedFallbackAnswer('Which bowler has taken the most wickets?', ctx), /M\. Starc.*1 wicket/);
    assert.match(generateGroundedFallbackAnswer('What is India\'s current run rate?', ctx), /20\.00/);
    assert.match(generateGroundedFallbackAnswer('How many runs were scored in the last 5 overs?', ctx), /10 run/);
  });
});
