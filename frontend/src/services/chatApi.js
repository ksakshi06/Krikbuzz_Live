import api from './api.js';

export async function fetchChatHistory(matchId, limit = 50) {
  const { data } = await api.get(`/chat/${encodeURIComponent(matchId)}`, {
    params: { limit },
  });
  return data.messages || [];
}

export async function sendChatMessage(matchId, text) {
  const { data } = await api.post(`/chat/${encodeURIComponent(matchId)}`, { text });
  return data.message;
}
