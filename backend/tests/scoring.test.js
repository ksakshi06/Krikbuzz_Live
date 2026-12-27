import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextScore,
  formatOvers,
  getBallPosition,
  isInningsComplete,
  isLegalDelivery,
  validateDeliveryInput,
} from '../src/services/scoringService.js';

describe('scoringService', () => {
  it('distinguishes legal deliveries from wides and no-balls', () => {
    assert.equal(isLegalDelivery('none'), true);
    assert.equal(isLegalDelivery('bye'), true);
    assert.equal(isLegalDelivery('leg_bye'), true);
    assert.equal(isLegalDelivery('wide'), false);
    assert.equal(isLegalDelivery('no_ball'), false);
  });

  it('formats overs accurately from legal ball count', () => {
    assert.equal(formatOvers(0), '0.0');
    assert.equal(formatOvers(1), '0.1');
    assert.equal(formatOvers(5), '0.5');
    assert.equal(formatOvers(6), '1.0');
    assert.equal(formatOvers(15), '2.3');
  });

  it('tracks ball positions without advancing over on wides/no-balls', () => {
    assert.deepEqual(getBallPosition(0, true), { over: 0, ball: 1 });
    assert.deepEqual(getBallPosition(5, true), { over: 0, ball: 6 });
    assert.deepEqual(getBallPosition(6, true), { over: 1, ball: 1 });
    assert.deepEqual(getBallPosition(5, false), { over: 0, ball: 6 });
  });

  it('computes runs, extras, wickets, and overs correctly', () => {
    let innings = {
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, total: 0 },
    };

    // Legal 4
    let res = computeNextScore(
      innings,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'V. Kohli',
        bowler: 'M. Starc',
        runs: 4,
      })
    );
    assert.equal(res.isLegalDelivery, true);
    assert.equal(res.totalRuns, 4);
    assert.equal(res.legalBalls, 1);
    assert.equal(res.overs, '0.1');

    innings = {
      totalRuns: res.totalRuns,
      totalWickets: res.totalWickets,
      legalBalls: res.legalBalls,
      extras: res.extras,
    };

    // Wide (+1 run, does NOT advance legalBalls)
    res = computeNextScore(
      innings,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'V. Kohli',
        bowler: 'M. Starc',
        runs: 0,
        extras: { type: 'wide', runs: 1 },
      })
    );
    assert.equal(res.isLegalDelivery, false);
    assert.equal(res.totalRuns, 5);
    assert.equal(res.legalBalls, 1);
    assert.equal(res.overs, '0.1');
    assert.equal(res.extras.wides, 1);
    assert.equal(res.extras.total, 1);

    innings = {
      totalRuns: res.totalRuns,
      totalWickets: res.totalWickets,
      legalBalls: res.legalBalls,
      extras: res.extras,
    };

    // No-ball (+1 extra + 2 batter runs, does NOT advance legalBalls)
    res = computeNextScore(
      innings,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'V. Kohli',
        bowler: 'M. Starc',
        runs: 2,
        extras: { type: 'no_ball', runs: 1 },
      })
    );
    assert.equal(res.isLegalDelivery, false);
    assert.equal(res.deliveryTotalRuns, 3);
    assert.equal(res.totalRuns, 8);
    assert.equal(res.legalBalls, 1);
    assert.equal(res.extras.noBalls, 1);

    innings = {
      totalRuns: res.totalRuns,
      totalWickets: res.totalWickets,
      legalBalls: res.legalBalls,
      extras: res.extras,
    };

    // Wicket on legal ball
    res = computeNextScore(
      innings,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'V. Kohli',
        bowler: 'M. Starc',
        runs: 0,
        wicket: { isWicket: true, kind: 'bowled', playerOut: 'V. Kohli' },
      })
    );
    assert.equal(res.isLegalDelivery, true);
    assert.equal(res.totalWickets, 1);
    assert.equal(res.legalBalls, 2);
    assert.equal(res.overs, '0.2');
  });

  it('validates delivery inputs and rejects invalid payloads', () => {
    assert.throws(() => validateDeliveryInput(null));
    assert.throws(() =>
      validateDeliveryInput({ inningsNumber: 3, batter: 'A', bowler: 'B', runs: 0 })
    );
    assert.throws(() =>
      validateDeliveryInput({ inningsNumber: 1, batter: '', bowler: 'B', runs: 0 })
    );
    assert.throws(() =>
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'A',
        bowler: 'B',
        runs: 0,
        extras: { type: 'invalid', runs: 1 },
      })
    );
  });

  it('completes an over after exactly 6 legal deliveries', () => {
    let innings = {
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, total: 0 },
    };

    for (let i = 0; i < 6; i += 1) {
      const res = computeNextScore(
        innings,
        validateDeliveryInput({
          inningsNumber: 1,
          batter: 'R. Sharma',
          bowler: 'P. Cummins',
          runs: 1,
        })
      );
      innings = {
        totalRuns: res.totalRuns,
        totalWickets: res.totalWickets,
        legalBalls: res.legalBalls,
        extras: res.extras,
      };
    }

    assert.equal(innings.legalBalls, 6);
    assert.equal(formatOvers(innings.legalBalls), '1.0');
    assert.equal(innings.totalRuns, 6);
  });

  it('ends the innings on 10th wicket (all-out) and prevents further deliveries', () => {
    const inningsAtNine = {
      totalRuns: 145,
      totalWickets: 9,
      legalBalls: 95,
      status: 'in_progress',
      extras: { wides: 4, noBalls: 1, byes: 0, legByes: 2, total: 7 },
    };

    const res = computeNextScore(
      inningsAtNine,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'Tailender',
        bowler: 'M. Starc',
        runs: 0,
        wicket: { isWicket: true, kind: 'bowled', playerOut: 'Tailender' },
      }),
      20
    );

    assert.equal(res.totalWickets, 10);
    assert.equal(res.inningsEnded, true);
    assert.equal(
      isInningsComplete({ ...res, status: 'completed' }, 20),
      true
    );
    assert.equal(
      isInningsComplete({ totalWickets: 10, legalBalls: 50, status: 'in_progress' }, 20),
      true
    );
  });

  it('ends the innings after 20 overs (120 legal balls) and blocks further play', () => {
    const inningsAt119 = {
      totalRuns: 178,
      totalWickets: 6,
      legalBalls: 119,
      status: 'in_progress',
      extras: { wides: 5, noBalls: 2, byes: 0, legByes: 0, total: 7 },
    };

    const res = computeNextScore(
      inningsAt119,
      validateDeliveryInput({
        inningsNumber: 1,
        batter: 'H. Pandya',
        bowler: 'J. Hazlewood',
        runs: 4,
      }),
      20
    );

    assert.equal(res.legalBalls, 120);
    assert.equal(res.overs, '20.0');
    assert.equal(res.totalRuns, 182);
    assert.equal(res.inningsEnded, true);
    assert.equal(isInningsComplete(res, 20), true);
  });

  it('keeps totalRuns equal to batter runs plus all extras', () => {
    let innings = {
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, total: 0 },
    };
    let batterRuns = 0;

    const deliveries = [
      { runs: 4, extras: { type: 'none', runs: 0 } },
      { runs: 0, extras: { type: 'wide', runs: 1 } },
      { runs: 2, extras: { type: 'no_ball', runs: 1 } },
      { runs: 0, extras: { type: 'bye', runs: 2 } },
      { runs: 0, extras: { type: 'leg_bye', runs: 1 } },
    ];

    for (const d of deliveries) {
      batterRuns += d.runs;
      const res = computeNextScore(
        innings,
        validateDeliveryInput({
          inningsNumber: 1,
          batter: 'S. Yadav',
          bowler: 'A. Zampa',
          ...d,
        })
      );
      innings = {
        totalRuns: res.totalRuns,
        totalWickets: res.totalWickets,
        legalBalls: res.legalBalls,
        extras: res.extras,
      };
    }

    assert.equal(innings.extras.wides, 1);
    assert.equal(innings.extras.noBalls, 1);
    assert.equal(innings.extras.byes, 2);
    assert.equal(innings.extras.legByes, 1);
    assert.equal(innings.extras.total, 5);
    assert.equal(innings.totalRuns, batterRuns + innings.extras.total);
    assert.equal(innings.legalBalls, 3);
    assert.equal(formatOvers(innings.legalBalls), '0.3');
  });
});
