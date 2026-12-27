import api from './api.js';

export async function fetchMatches() {
  const { data } = await api.get('/matches');
  return data.matches || [];
}

export async function fetchMatch(matchId) {
  const { data } = await api.get(`/matches/${encodeURIComponent(matchId)}`);
  return data;
}

export async function fetchMatchBalls(matchId, since = 0) {
  const { data } = await api.get(`/matches/${encodeURIComponent(matchId)}/balls`, {
    params: { since },
  });
  return data;
}
