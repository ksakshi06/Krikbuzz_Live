import api from './api.js';

export async function askMatchQuestion(matchId, question) {
  const { data } = await api.post(`/matches/${encodeURIComponent(matchId)}/ask`, {
    question,
  });
  return data;
}
