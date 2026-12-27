import api from './api.js';

export async function signupRequest({ name, email, password }) {
  const { data } = await api.post('/auth/signup', { name, email, password });
  return data.user;
}

export async function loginRequest({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data.user;
}

export async function logoutRequest() {
  await api.post('/auth/logout');
}

export async function fetchMe() {
  const { data } = await api.get('/auth/me');
  return data.user;
}
