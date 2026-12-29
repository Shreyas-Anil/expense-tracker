import apiClient, { clearStoredToken, setStoredToken } from './client';

export async function registerUser({ name, email, password }) {
  const response = await apiClient.post('/auth/register', { name, email, password });
  await setStoredToken(response.data.token);
  return response.data;
}

export async function loginUser({ email, password }) {
  const response = await apiClient.post('/auth/login', { email, password });
  await setStoredToken(response.data.token);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data.user;
}

export async function logoutUser() {
  await clearStoredToken();
}
