import { CATEGORIES } from '../constants/categories';
import { formatCurrency } from '../utils/format';

function formatDate(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ExpenseList({
  expenses,
  selectedCategory,
  onCategoryChange,
  onEdit,
  onDelete,
  loading,
}) {
  return (
    <section className="card list-card">
      <div className="list-header">
        <h2>Expenses</h2>
        <div className="filter-control">
          <label htmlFor="category-filter">Filter:</label>
          <select
            id="category-filter"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="empty-state">Loading expenses...</p>
      ) : expenses.length === 0 ? (
        <p className="empty-state">
          No expenses found{selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}. Add one to get started!
        </p>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => (
            <li key={expense._id} className="expense-item">
              <div className="expense-main">
                <div className="expense-title-row">
                  <span className="expense-title">{expense.title}</span>
                  <span className="category-badge">{expense.category}</span>
                </div>
                <div className="expense-meta">
                  <span>{formatDate(expense.date)}</span>
                  {expense.notes && <span className="expense-notes">• {expense.notes}</span>}
                </div>
              </div>
              <div className="expense-right">
                <strong className="expense-amount">{formatCurrency(expense.amount)}</strong>
                <div className="item-actions">
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => onEdit(expense)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => onDelete(expense._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
