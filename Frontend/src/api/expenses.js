import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

export async function fetchExpenses(category = 'All') {
  const params = category && category !== 'All' ? { category } : {};
  const response = await api.get('/expenses', { params });
  return response.data;
}

export async function createExpense(data) {
  const response = await api.post('/expenses', data);
  return response.data;
}

export async function updateExpense(id, data) {
  const response = await api.put(`/expenses/${id}`, data);
  return response.data;
}

export async function deleteExpense(id) {
  const response = await api.delete(`/expenses/${id}`);
  return response.data;
}
