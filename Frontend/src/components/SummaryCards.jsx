import { formatCurrency } from '../utils/format';

export default function SummaryCards({ expenses }) {
  const totalAmount = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const byCategory = expenses.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + Number(item.amount || 0);
    return acc;
  }, {});

  const topCategoryEntry = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  return (
    <section className="summary-grid" aria-label="Expense summary">
      <div className="summary-card">
        <span className="summary-label">Total Spent</span>
        <strong className="summary-value">{formatCurrency(totalAmount)}</strong>
      </div>
      <div className="summary-card">
        <span className="summary-label">Total Expenses</span>
        <strong className="summary-value">{expenses.length}</strong>
      </div>
      <div className="summary-card">
        <span className="summary-label">Top Category</span>
        <strong className="summary-value">
          {topCategoryEntry ? `${topCategoryEntry[0]} (${formatCurrency(topCategoryEntry[1])})` : '—'}
        </strong>
      </div>
    </section>
  );
}
