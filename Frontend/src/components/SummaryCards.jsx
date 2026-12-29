import { ArrowDownLeft, ArrowUpRight, ReceiptIndianRupee, Scale } from 'lucide-react';
import { CATEGORY_STYLES } from '../constants/categories';
import { describeDateRange, formatCurrency } from '../utils/format';

export default function SummaryCards({ expenses: transactions, filters }) {
  let totalIncome = 0;
  let totalExpenses = 0;
  let receiptCount = 0;

  const expenseByCategory = {};
  const incomeByCategory = {};

  for (const item of transactions) {
    const amt = Number(item.amount || 0);
    const cat = item.category || 'Other';
    if (item.hasReceipt) receiptCount += 1;

    if (item.type === 'income') {
      totalIncome += amt;
      incomeByCategory[cat] = (incomeByCategory[cat] || 0) + amt;
    } else {
      totalExpenses += amt;
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
    }
  }

  const netBalance = totalIncome - totalExpenses;
  const dateLabel = describeDateRange(filters.startDate, filters.endDate);

  const sortedExpenseCats = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]);
  const sortedIncomeCats = Object.entries(incomeByCategory).sort((a, b) => b[1] - a[1]);

  return (
    <div className="analytics-stack">
      <section className="summary-grid" aria-label="Income and expense summary">
        <div className="summary-card accent-card">
          <div className="summary-top">
            <span className="summary-label">Net Balance</span>
            <span className="icon-pill icon-indigo">
              <Scale size={16} />
            </span>
          </div>
          <strong
            className={`summary-value tabular ${netBalance >= 0 ? 'text-income' : 'text-expense'}`}
          >
            {netBalance >= 0 ? '+' : ''}
            {formatCurrency(netBalance)}
          </strong>
          <span className="summary-hint">{dateLabel}</span>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span className="summary-label">Total Income</span>
            <span className="icon-pill icon-emerald">
              <ArrowDownLeft size={16} />
            </span>
          </div>
          <strong className="summary-value tabular text-income">
            +{formatCurrency(totalIncome)}
          </strong>
          <span className="summary-hint">
            {sortedIncomeCats[0]
              ? `Top: ${sortedIncomeCats[0][0]}`
              : 'No income in range'}
          </span>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span className="summary-label">Total Expenses</span>
            <span className="icon-pill icon-rose">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <strong className="summary-value tabular text-expense">
            -{formatCurrency(totalExpenses)}
          </strong>
          <span className="summary-hint">
            {sortedExpenseCats[0]
              ? `Top: ${sortedExpenseCats[0][0]}`
              : 'No expenses in range'}
          </span>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span className="summary-label">Transactions</span>
            <span className="icon-pill icon-sky">
              <ReceiptIndianRupee size={16} />
            </span>
          </div>
          <strong className="summary-value tabular">{transactions.length}</strong>
          <span className="summary-hint">
            {receiptCount} receipt{receiptCount === 1 ? '' : 's'} attached
          </span>
        </div>
      </section>

      {(sortedExpenseCats.length > 0 || sortedIncomeCats.length > 0) && (
        <section className="card breakdown-card" aria-label="Spending and income breakdown">
          <div className="breakdown-header">
            <h2>Category Breakdown</h2>
            <span className="muted-text tabular">{dateLabel}</span>
          </div>
          <div className="breakdown-list">
            {sortedExpenseCats.map(([category, amount]) => {
              const pct = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0;
              const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Other;
              return (
                <div key={`exp-${category}`} className="breakdown-item">
                  <div className="breakdown-meta">
                    <span className="breakdown-name">
                      <span
                        className="dot"
                        style={{ backgroundColor: style.color }}
                        aria-hidden="true"
                      />
                      {category} <span className="mini-tag mini-tag-expense">Expense</span>
                    </span>
                    <span className="breakdown-amount tabular">
                      {formatCurrency(amount)} <span className="muted-text">({pct}%)</span>
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: style.color }}
                    />
                  </div>
                </div>
              );
            })}

            {sortedIncomeCats.map(([category, amount]) => {
              const pct = totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0;
              const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Salary;
              return (
                <div key={`inc-${category}`} className="breakdown-item">
                  <div className="breakdown-meta">
                    <span className="breakdown-name">
                      <span
                        className="dot"
                        style={{ backgroundColor: style.color }}
                        aria-hidden="true"
                      />
                      {category} <span className="mini-tag mini-tag-income">Income</span>
                    </span>
                    <span className="breakdown-amount tabular">
                      {formatCurrency(amount)} <span className="muted-text">({pct}%)</span>
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: style.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
