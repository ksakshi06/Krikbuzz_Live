export function calculateRunRate(totalRuns, legalBalls) {
  const runs = Number(totalRuns) || 0;
  const balls = Number(legalBalls) || 0;
  if (balls <= 0) return '0.00';
  return ((runs / balls) * 6).toFixed(2);
}

export function formatOverBall(ball) {
  const over = ball?.over ?? 0;
  const ballNum = ball?.ball ?? 1;
  return `${over}.${ballNum}`;
}

export function getDeliveryBadge(ball) {
  if (ball?.wicket?.isWicket) {
    return {
      label: 'W',
      className: 'bg-red-500/20 text-red-400 border-red-500/40',
    };
  }

  const extraType = ball?.extras?.type || 'none';
  if (extraType === 'wide') {
    return {
      label: 'WD',
      className: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    };
  }
  if (extraType === 'no_ball') {
    return {
      label: 'NB',
      className: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    };
  }
  if (extraType === 'bye') {
    return {
      label: `${ball.extras.runs}B`,
      className: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
    };
  }
  if (extraType === 'leg_bye') {
    return {
      label: `${ball.extras.runs}LB`,
      className: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
    };
  }

  const runs = ball?.runs ?? 0;
  if (runs === 6) {
    return {
      label: '6',
      className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    };
  }
  if (runs === 4) {
    return {
      label: '4',
      className: 'bg-[#2589ff]/25 text-[#56a6ff] border-[#2589ff]/50',
    };
  }
  if (runs === 0) {
    return {
      label: '•',
      className: 'bg-white/5 text-slate-400 border-white/15',
    };
  }

  return {
    label: String(runs),
    className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  };
}

export function formatBallOutcome(ball) {
  if (ball?.wicket?.isWicket) {
    const kind = ball.wicket.kind || 'out';
    const player = ball.wicket.playerOut || ball.batter;
    return `WICKET! ${player} (${kind})`;
  }

  const extraType = ball?.extras?.type || 'none';
  if (extraType === 'wide') {
    return `Wide ball (+${ball.extras.runs} extra)`;
  }
  if (extraType === 'no_ball') {
    const batterRuns = ball.runs > 0 ? ` + ${ball.runs} run${ball.runs > 1 ? 's' : ''}` : '';
    return `No ball (+${ball.extras.runs} extra${batterRuns})`;
  }
  if (extraType === 'bye') {
    return `${ball.extras.runs} bye${ball.extras.runs > 1 ? 's' : ''}`;
  }
  if (extraType === 'leg_bye') {
    return `${ball.extras.runs} leg bye${ball.extras.runs > 1 ? 's' : ''}`;
  }

  const runs = ball?.runs ?? 0;
  if (runs === 6) return 'SIX! Maximum over the boundary';
  if (runs === 4) return 'FOUR! Driven to the boundary';
  if (runs === 0) return 'Dot ball, no run';
  return `${runs} run${runs > 1 ? 's' : ''}`;
}
