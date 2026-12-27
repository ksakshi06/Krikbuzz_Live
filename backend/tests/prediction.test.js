import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePoints,
  getRunBucket,
  validatePredictionInput,
} from '../src/services/predictionService.js';

describe('predictionService', () => {
  it('maps over runs to the correct bucket', () => {
    assert.equal(getRunBucket(0), '0-5');
    assert.equal(getRunBucket(5), '0-5');
    assert.equal(getRunBucket(6), '6-10');
    assert.equal(getRunBucket(10), '6-10');
    assert.equal(getRunBucket(11), '11+');
    assert.equal(getRunBucket(24), '11+');
  });

  it('awards 10 for exact bucket, 3 for adjacent, and 0 otherwise', () => {
    assert.equal(calculatePoints('0-5', '0-5'), 10);
    assert.equal(calculatePoints('6-10', '6-10'), 10);
    assert.equal(calculatePoints('11+', '11+'), 10);

    assert.equal(calculatePoints('0-5', '6-10'), 3);
    assert.equal(calculatePoints('6-10', '0-5'), 3);
    assert.equal(calculatePoints('6-10', '11+'), 3);
    assert.equal(calculatePoints('11+', '6-10'), 3);

    assert.equal(calculatePoints('0-5', '11+'), 0);
    assert.equal(calculatePoints('11+', '0-5'), 0);
  });

  it('validates prediction input and rejects invalid payloads', () => {
    const ok = validatePredictionInput({
      matchId: 'demo',
      inningsNumber: 1,
      overNumber: 4,
      predictedBucket: '6-10',
    });
    assert.deepEqual(ok, {
      matchId: 'demo',
      inningsNumber: 1,
      overNumber: 4,
      predictedBucket: '6-10',
    });

    assert.throws(() => validatePredictionInput(null));
    assert.throws(() =>
      validatePredictionInput({ matchId: '', overNumber: 1, predictedBucket: '0-5' })
    );
    assert.throws(() =>
      validatePredictionInput({ matchId: 'demo', overNumber: -1, predictedBucket: '0-5' })
    );
    assert.throws(() =>
      validatePredictionInput({ matchId: 'demo', overNumber: 1, predictedBucket: '20+' })
    );
  });
});
