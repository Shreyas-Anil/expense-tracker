import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Paperclip,
  Pencil,
  ReceiptIndianRupee,
  Trash2,
} from 'lucide-react';
import { CATEGORY_STYLES } from '../constants/categories';
import { formatCurrency, formatDate } from '../utils/format';

export default function ExpenseList({
  expenses: transactions,
  onEdit,
  onAddReceipt,
  onDelete,
  onViewReceipt,
  loading,
}) {
  return (
    <section className="card list-card">
      <div className="list-header">
        <div>
          <h2>Transactions</h2>
          <p className="muted-text">
            {loading
              ? 'Refreshing...'
              : `Showing ${transactions.length} entr${transactions.length === 1 ? 'y' : 'ies'}`}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your transactions...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="empty-state">
          <ReceiptIndianRupee size={34} className="empty-icon" />
          <strong>No matching transactions found</strong>
          <p>Add an Income or Expense entry on the left, or adjust your filters.</p>
        </div>
      ) : (
        <ul className="expense-list">
          {transactions.map((item) => {
            const isIncome = item.type === 'income';
            const catStyle = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.Other;

            return (
              <li key={item._id} className="expense-item">
                <div className="expense-left">
                  <div
                    className={`expense-avatar ${isIncome ? 'avatar-income' : 'avatar-expense'}`}
                    aria-hidden="true"
                  >
                    {isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                  </div>
                  <div className="expense-main">
                    <div className="expense-title-row">
                      <span className="expense-title">{item.title}</span>
                      <span
                        className={`mini-tag ${isIncome ? 'mini-tag-income' : 'mini-tag-expense'}`}
                      >
                        {isIncome ? 'Income' : 'Expense'}
                      </span>
                      <span
                        className="category-badge"
                        style={{ backgroundColor: catStyle.bg, color: catStyle.color }}
                      >
                        {item.category}
                      </span>
                      {item.hasReceipt ? (
                        <button
                          type="button"
                          className="receipt-chip"
                          onClick={() => onViewReceipt(item)}
                          title={item.receiptMeta?.fileName || 'View attached receipt'}
                        >
                          <Paperclip size={12} />
                          View Receipt
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="receipt-chip receipt-chip-muted"
                          onClick={() => onAddReceipt(item)}
                          title="Attach a receipt to this transaction"
                        >
                          <Paperclip size={12} />
                          + Receipt
                        </button>
                      )}
                    </div>
                    <div className="expense-meta">
                      <span>{formatDate(item.date)}</span>
                      {item.paymentMethod && (
                        <span className="payment-pill">{item.paymentMethod}</span>
                      )}
                      {item.notes && <span className="expense-notes">• {item.notes}</span>}
                    </div>
                  </div>
                </div>

                <div className="expense-right">
                  <strong
                    className={`expense-amount tabular ${isIncome ? 'text-income' : 'text-expense'}`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(item.amount)}
                  </strong>
                  <div className="item-actions">
                    {item.hasReceipt && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => onViewReceipt(item)}
                        title="View receipt"
                      >
                        <Eye size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => onEdit(item)}
                      title="Edit transaction"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon-danger btn-xs"
                      onClick={() => onDelete(item._id)}
                      title="Delete transaction"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
