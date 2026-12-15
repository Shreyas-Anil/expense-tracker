import { useCallback, useEffect, useState } from 'react';
import {
  createExpense,
  deleteExpense,
  fetchExpenses,
  updateExpense,
} from './api/expenses';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import SummaryCards from './components/SummaryCards';
import './App.css';

const API_ERROR_MESSAGE =
  'Could not connect to the Backend API. Make sure the Backend server is running and MongoDB is connected.';

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [editingExpense, setEditingExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadExpenses = useCallback(async (category) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchExpenses(category);
      setExpenses(data);
    } catch (err) {
      setError(err.response?.data?.message || API_ERROR_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchExpenses('All')
      .then((data) => {
        if (active) setExpenses(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || API_ERROR_MESSAGE);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleCategoryChange(category) {
    setSelectedCategory(category);
    loadExpenses(category);
  }

  async function handleSaveExpense(payload) {
    setSaving(true);
    setError('');
    try {
      if (editingExpense) {
        await updateExpense(editingExpense._id, payload);
        setEditingExpense(null);
      } else {
        await createExpense(payload);
      }
      await loadExpenses(selectedCategory);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save expense.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense(id) {
    setError('');
    try {
      await deleteExpense(id);
      if (editingExpense?._id === id) {
        setEditingExpense(null);
      }
      await loadExpenses(selectedCategory);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete expense.');
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Expense Tracker</h1>
          <p className="subtitle">Track your daily spending with MERN</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <SummaryCards expenses={expenses} />

      <main className="main-grid">
        <ExpenseForm
          key={editingExpense?._id || 'new'}
          onSubmit={handleSaveExpense}
          editingExpense={editingExpense}
          onCancelEdit={() => setEditingExpense(null)}
          saving={saving}
        />
        <ExpenseList
          expenses={expenses}
          selectedCategory={selectedCategory}
          onCategoryChange={handleCategoryChange}
          onEdit={setEditingExpense}
          onDelete={handleDeleteExpense}
          loading={loading}
        />
      </main>
    </div>
  );
}
