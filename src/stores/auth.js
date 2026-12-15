import { reactive } from 'vue';
import api from '../api/axios';

export const authState = reactive({
  token: localStorage.getItem('token') || null,
  user: JSON.parse(localStorage.getItem('user') || 'null'),
});

export function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  authState.token = token;
  authState.user = user;
}

export async function logout() {
  try {
    await api.post('/auth/logout');
  } catch (_) {
    // Abaikan jika token sudah expired
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    authState.token = null;
    authState.user = null;
  }
}