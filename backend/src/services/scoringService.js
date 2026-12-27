const EXTRA_TYPES = new Set(['none', 'wide', 'no_ball', 'bye', 'leg_bye']);

export function isLegalDelivery(extraType = 'none') {
  return extraType !== 'wide' && extraType !== 'no_ball';
}

export function isInningsComplete(innings, maxOvers = 20) {
  if (!innings) return false;
  const maxLegalBalls = Math.max(1, Number(maxOvers) || 20) * 6;
  return (
    innings.status === 'completed' ||
    (innings.totalWickets || 0) >= 10 ||
    (innings.legalBalls || 0) >= maxLegalBalls
  );
}

export function formatOvers(legalBalls) {
  const safeBalls = Math.max(0, Math.floor(Number(legalBalls) || 0));
  const completedOvers = Math.floor(safeBalls / 6);
  const ballsInOver = safeBalls % 6;
  return `${completedOvers}.${ballsInOver}`;
}

export function getBallPosition(legalBallsBefore, isLegal) {
  const safeBefore = Math.max(0, Math.floor(Number(legalBallsBefore) || 0));
  const over = Math.floor(safeBefore / 6);
  const ballInOver = safeBefore % 6;
  // Legal deliveries advance 1..6; extras keep the next pending ball slot within 1..6
  const ball = isLegal ? ballInOver + 1 : Math.min(6, ballInOver + 1);
  return { over, ball };
}

export function validateDeliveryInput(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Delivery payload must be an object');
  }

  const inningsNumber = Number(input.inningsNumber ?? 1);
  if (!Number.isInteger(inningsNumber) || inningsNumber < 1 || inningsNumber > 2) {
    throw new Error('inningsNumber must be 1 or 2');
  }

  const batter = typeof input.batter === 'string' ? input.batter.trim() : '';
  const bowler = typeof input.bowler === 'string' ? input.bowler.trim() : '';
  if (!batter || !bowler) {
    throw new Error('batter and bowler are required strings');
  }

  const runs = Number(input.runs ?? 0);
  if (!Number.isInteger(runs) || runs < 0 || runs > 6) {
    throw new Error('runs must be an integer between 0 and 6');
  }

  const extraType = input.extras?.type ?? 'none';
  if (!EXTRA_TYPES.has(extraType)) {
    throw new Error(`Invalid extras type: ${extraType}`);
  }

  const extraRuns = Number(input.extras?.runs ?? 0);
  if (!Number.isInteger(extraRuns) || extraRuns < 0) {
    throw new Error('extras.runs must be a non-negative integer');
  }

  const isWicket = Boolean(input.wicket?.isWicket);

  return {
    inningsNumber,
    batter,
    bowler,
    runs,
    extras: {
      type: extraType,
      runs: extraRuns,
    },
    wicket: {
      isWicket,
      kind: isWicket ? input.wicket?.kind || 'out' : null,
      playerOut: isWicket ? input.wicket?.playerOut || batter : null,
      fielder: isWicket ? input.wicket?.fielder || null : null,
    },
    timestamp: input.timestamp ? new Date(input.timestamp) : new Date(),
  };
}

export function computeNextScore(currentInnings, delivery, maxOvers = 20) {
  const legal = isLegalDelivery(delivery.extras.type);
  const { over, ball } = getBallPosition(currentInnings.legalBalls, legal);
  const deliveryTotalRuns = delivery.runs + delivery.extras.runs;

  const extras = {
    wides: currentInnings.extras?.wides || 0,
    noBalls: currentInnings.extras?.noBalls || 0,
    byes: currentInnings.extras?.byes || 0,
    legByes: currentInnings.extras?.legByes || 0,
    total: currentInnings.extras?.total || 0,
  };

  if (delivery.extras.type === 'wide') extras.wides += delivery.extras.runs;
  if (delivery.extras.type === 'no_ball') extras.noBalls += delivery.extras.runs;
  if (delivery.extras.type === 'bye') extras.byes += delivery.extras.runs;
  if (delivery.extras.type === 'leg_bye') extras.legByes += delivery.extras.runs;
  extras.total += delivery.extras.runs;

  const totalRuns = (currentInnings.totalRuns || 0) + deliveryTotalRuns;
  const totalWickets = Math.min(
    10,
    (currentInnings.totalWickets || 0) + (delivery.wicket.isWicket ? 1 : 0)
  );
  const legalBalls = (currentInnings.legalBalls || 0) + (legal ? 1 : 0);
  const overs = formatOvers(legalBalls);
  const maxLegalBalls = maxOvers * 6;
  const inningsEnded = totalWickets >= 10 || legalBalls >= maxLegalBalls;

  return {
    isLegalDelivery: legal,
    over,
    ball,
    deliveryTotalRuns,
    totalRuns,
    totalWickets,
    legalBalls,
    overs,
    extras,
    inningsEnded,
  };
}
