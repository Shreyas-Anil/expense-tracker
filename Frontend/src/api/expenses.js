import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

export async function fetchExpenses({
  type = 'all',
  category = 'All',
  startDate = '',
  endDate = '',
  search = '',
  sort = 'date-desc',
} = {}) {
  const params = {};
  if (type && type !== 'all') params.type = type;
  if (category && category !== 'All') params.category = category;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (search && search.trim()) params.search = search.trim();
  if (sort) params.sort = sort;

  const response = await api.get('/expenses', { params });
  return response.data;
}

export async function fetchExpenseReceipt(id) {
  const response = await api.get(`/expenses/${id}/receipt`);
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
