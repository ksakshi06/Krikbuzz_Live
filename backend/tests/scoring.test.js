import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextScore,
  formatOvers,
  getBallPosition,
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
});
