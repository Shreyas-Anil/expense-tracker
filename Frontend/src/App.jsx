import { LogOut, Moon, Sun, User, Wallet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCurrentUser, logoutUser } from './api/auth';
import { getStoredToken } from './api/client';
import {
  createExpense,
  deleteExpense,
  fetchExpenseReceipt,
  fetchExpenses,
  updateExpense,
} from './api/expenses';
import AuthPage from './components/AuthPage';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import FilterBar from './components/FilterBar';
import ReceiptModal from './components/ReceiptModal';
import SummaryCards from './components/SummaryCards';
import { getDatePresetRange } from './utils/format';
import { exportReportAsPdf, exportReportAsWord } from './utils/reports';
import './App.css';

const API_ERROR_MESSAGE =
  'Could not connect to the Backend API. Make sure the server is running and MongoDB is connected.';

const DEFAULT_FILTERS = {
  type: 'all',
  category: 'All',
  startDate: '',
  endDate: '',
  search: '',
  sort: 'date-desc',
};

function getInitialTheme() {
  try {
    return localStorage.getItem('expense_theme') || 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()));
  const [authMessage, setAuthMessage] = useState('');

  const [expenses, setExpenses] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [activePreset, setActivePreset] = useState('all');
  const [editingExpense, setEditingExpense] = useState(null);
  const [forceShowReceipt, setForceShowReceipt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(getInitialTheme);
  const formRef = useRef(null);

  // Receipt modal state
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('expense_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleLogout = useCallback((message = '') => {
    logoutUser();
    setUser(null);
    setExpenses([]);
    setFilters(DEFAULT_FILTERS);
    setActivePreset('all');
    setEditingExpense(null);
    setForceShowReceipt(false);
    setReceiptTarget(null);
    setReceiptData(null);
    setReceiptError('');
    setError('');
    setAuthMessage(message);
  }, []);

  // Validate any stored token once on startup before rendering the tracker UI
  useEffect(() => {
    if (!getStoredToken()) return;
    let active = true;
    fetchCurrentUser()
      .then((verifiedUser) => {
        if (active) setUser(verifiedUser);
      })
      .catch(() => {
        if (active) handleLogout('Your session expired. Please log in again.');
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, [handleLogout]);

  const handleApiError = useCallback(
    (err, fallbackMsg) => {
      if (err.response?.status === 401) {
        handleLogout('Session expired. Please log in again.');
        return;
      }
      setError(err.response?.data?.message || fallbackMsg);
    },
    [handleLogout]
  );

  const loadExpenses = useCallback(
    async (activeFilters) => {
      if (!user) return;
      setLoading(true);
      setError('');
      try {
        const data = await fetchExpenses(activeFilters);
        setExpenses(data);
      } catch (err) {
        handleApiError(err, API_ERROR_MESSAGE);
      } finally {
        setLoading(false);
      }
    },
    [user, handleApiError]
  );

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetchExpenses(filters)
        .then((data) => {
          if (active) {
            setExpenses(data);
            setError('');
          }
        })
        .catch((err) => {
          if (active) handleApiError(err, API_ERROR_MESSAGE);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, filters, handleApiError]);

  function handlePresetChange(presetId) {
    const range = getDatePresetRange(presetId);
    setActivePreset(presetId);
    setLoading(true);
    setFilters((prev) => ({
      ...prev,
      startDate: range.startDate,
      endDate: range.endDate,
    }));
  }

  function handleFilterChange(key, value) {
    if (key === 'startDate' || key === 'endDate') {
      setActivePreset('custom');
    }
    setLoading(true);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleResetFilters() {
    setActivePreset('all');
    setLoading(true);
    setFilters(DEFAULT_FILTERS);
  }

  function handleEditTransaction(item, openReceipt = false) {
    setEditingExpense(item);
    setForceShowReceipt(openReceipt);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSaveExpense(payload) {
    setSaving(true);
    setError('');
    try {
      if (editingExpense) {
        await updateExpense(editingExpense._id, payload);
        setEditingExpense(null);
        setForceShowReceipt(false);
      } else {
        await createExpense(payload);
      }
      await loadExpenses(filters);
      return true;
    } catch (err) {
      handleApiError(err, 'Failed to save transaction.');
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
      await loadExpenses(filters);
    } catch (err) {
      handleApiError(err, 'Failed to delete transaction.');
    }
  }

  async function handleViewReceipt(expense) {
    setReceiptTarget(expense);
    setReceiptData(null);
    setReceiptError('');
    setReceiptLoading(true);
    try {
      const data = await fetchExpenseReceipt(expense._id);
      setReceiptData(data);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout('Session expired. Please log in again.');
        return;
      }
      setReceiptError(err.response?.data?.message || 'Failed to load receipt.');
    } finally {
      setReceiptLoading(false);
    }
  }

  function handleExportPdf() {
    exportReportAsPdf({ expenses, filters });
  }

  async function handleExportWord() {
    setExportingWord(true);
    setError('');
    try {
      await exportReportAsWord({ expenses, filters });
    } catch {
      setError('Failed to generate Word (.docx) report.');
    } finally {
      setExportingWord(false);
    }
  }

  function toggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  if (authChecking) {
    return (
      <div className="auth-shell">
        <div className="card auth-loading">
          <div className="spinner" aria-hidden="true" />
          <p className="muted-text">Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        theme={theme}
        onToggleTheme={toggleTheme}
        initialMessage={authMessage}
        onAuthenticated={(loggedInUser) => {
          setAuthMessage('');
          setUser(loggedInUser);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-badge" aria-hidden="true">
            <Wallet size={22} />
          </div>
          <div>
            <h1>Income &amp; Expense Tracker</h1>
            <p className="subtitle">Track income, expenses, receipts &amp; PDF/Word reports</p>
          </div>
        </div>

        <div className="header-actions">
          <div className="user-pill" title={user.email}>
            <User size={14} />
            <span>{user.name}</span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm theme-btn"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            <span className="hide-xs">{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => handleLogout('')}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <SummaryCards expenses={expenses} filters={filters} />

      <FilterBar
        filters={filters}
        activePreset={activePreset}
        onPresetChange={handlePresetChange}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        onExportPdf={handleExportPdf}
        onExportWord={handleExportWord}
        exportingWord={exportingWord}
        expenseCount={expenses.length}
      />

      <main className="main-grid">
        <ExpenseForm
          key={`${editingExpense?._id || 'new'}-${editingExpense?.updatedAt || ''}-${forceShowReceipt ? 'rcpt' : 'std'}`}
          formRef={formRef}
          onSubmit={handleSaveExpense}
          editingExpense={editingExpense}
          forceShowReceipt={forceShowReceipt}
          onCancelEdit={() => {
            setEditingExpense(null);
            setForceShowReceipt(false);
          }}
          onViewExistingReceipt={handleViewReceipt}
          saving={saving}
        />
        <ExpenseList
          expenses={expenses}
          onEdit={(item) => handleEditTransaction(item, false)}
          onAddReceipt={(item) => handleEditTransaction(item, true)}
          onDelete={handleDeleteExpense}
          onViewReceipt={handleViewReceipt}
          loading={loading}
        />
      </main>

      <ReceiptModal
        expense={receiptTarget}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
        onClose={() => {
          setReceiptTarget(null);
          setReceiptData(null);
          setReceiptError('');
        }}
      />
    </div>
  );
}
