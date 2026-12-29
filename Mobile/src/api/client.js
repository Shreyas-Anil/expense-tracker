import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://shreyas-exp.netlify.app/api';

const TOKEN_KEY = 'expense_tracker_auth_token';
let cachedToken = '';

export async function getStoredToken() {
  if (cachedToken) return cachedToken;
  try {
    const stored = await SecureStore.getItemAsync(TOKEN_KEY);
    cachedToken = stored || '';
    return cachedToken;
  } catch {
    return '';
  }
}

export async function setStoredToken(token) {
  cachedToken = token || '';
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
  } catch {
    // ignore secure storage failures
  }
}

export async function clearStoredToken() {
  cachedToken = '';
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore secure storage failures
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
