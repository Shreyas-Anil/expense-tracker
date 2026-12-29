import apiClient from './client';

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

  const response = await apiClient.get('/expenses', { params });
  return response.data;
}

export async function fetchExpenseReceipt(id) {
  const response = await apiClient.get(`/expenses/${id}/receipt`);
  return response.data;
}

export async function createExpense(data) {
  const response = await apiClient.post('/expenses', data);
  return response.data;
}

export async function updateExpense(id, data) {
  const response = await apiClient.put(`/expenses/${id}`, data);
  return response.data;
}

export async function deleteExpense(id) {
  const response = await apiClient.delete(`/expenses/${id}`);
  return response.data;
}
