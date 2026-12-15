import { useState } from 'react';
import { CATEGORIES } from '../constants/categories';

function getTodayInputValue() {
  return new Date().toISOString().split('T')[0];
}

function toDateInputValue(value) {
  if (!value) return getTodayInputValue();
  return new Date(value).toISOString().split('T')[0];
}

function buildInitialForm(editingExpense) {
  if (!editingExpense) {
    return {
      title: '',
      amount: '',
      category: 'Food',
      date: getTodayInputValue(),
      notes: '',
    };
  }

  return {
    title: editingExpense.title || '',
    amount: String(editingExpense.amount ?? ''),
    category: editingExpense.category || 'Other',
    date: toDateInputValue(editingExpense.date),
    notes: editingExpense.notes || '',
  };
}

export default function ExpenseForm({ onSubmit, editingExpense, onCancelEdit, saving }) {
  const [form, setForm] = useState(() => buildInitialForm(editingExpense));
  const [formError, setFormError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const trimmedTitle = form.title.trim();
    const numericAmount = Number(form.amount);

    if (!trimmedTitle) {
      setFormError('Please enter an expense title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Please enter an amount greater than 0.');
      return;
    }

    const ok = await onSubmit({
      title: trimmedTitle,
      amount: numericAmount,
      category: form.category,
      date: form.date,
      notes: form.notes.trim(),
    });

    if (ok && !editingExpense) {
      setForm(buildInitialForm(null));
    }
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h2>{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>

      {formError && <p className="alert alert-error">{formError}</p>}

      <div className="form-group">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          placeholder="e.g. Groceries"
          maxLength={100}
          value={form.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="date">Date</label>
        <input
          id="date"
          name="date"
          type="date"
          value={form.date}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="notes">Notes (optional)</label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={300}
          placeholder="Optional details..."
          value={form.notes}
          onChange={handleChange}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : editingExpense ? 'Update Expense' : 'Add Expense'}
        </button>
        {editingExpense && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancelEdit}
            disabled={saving}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
