import api from './api.js';

export async function submitPrediction(payload) {
  const { data } = await api.post('/predictions', payload);
  return data.prediction;
}

export async function fetchMyPredictions(matchId) {
  const { data } = await api.get(`/predictions/${encodeURIComponent(matchId)}/me`);
  return data.predictions || [];
}

export async function fetchLeaderboard(matchId) {
  const { data } = await api.get(`/leaderboard/${encodeURIComponent(matchId)}`);
  return data.leaderboard || [];
}
