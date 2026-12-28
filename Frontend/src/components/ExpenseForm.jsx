import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  FileText,
  Paperclip,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../constants/categories';
import { formatBytes, toLocalDateInput } from '../utils/format';
import { prepareReceiptUpload } from '../utils/receipt';

const HIDE_RECEIPT_STORAGE_KEY = 'expense_hide_receipt_upload';

function getInitialHideReceipt() {
  try {
    return localStorage.getItem(HIDE_RECEIPT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function toDateInputValue(value) {
  if (!value) return toLocalDateInput();
  return new Date(value).toISOString().split('T')[0];
}

function buildInitialForm(editingExpense) {
  if (!editingExpense) {
    return {
      type: 'expense',
      date: toLocalDateInput(),
      title: '',
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      paymentMethod: PAYMENT_METHODS[0],
      notes: '',
    };
  }

  const type = editingExpense.type === 'income' ? 'income' : 'expense';
  return {
    type,
    date: toDateInputValue(editingExpense.date),
    title: editingExpense.title || '',
    amount: String(editingExpense.amount ?? ''),
    category: editingExpense.category || (type === 'income' ? 'Salary' : 'Other'),
    paymentMethod: PAYMENT_METHODS.includes(editingExpense.paymentMethod)
      ? editingExpense.paymentMethod
      : PAYMENT_METHODS[0],
    notes: editingExpense.notes || '',
  };
}

export default function ExpenseForm({
  onSubmit,
  editingExpense,
  forceShowReceipt,
  onCancelEdit,
  onViewExistingReceipt,
  saving,
  formRef,
}) {
  const [form, setForm] = useState(() => buildInitialForm(editingExpense));
  const [newReceipt, setNewReceipt] = useState(null);
  const [removeExistingReceipt, setRemoveExistingReceipt] = useState(false);
  const [hideReceiptUpload, setHideReceiptUpload] = useState(() =>
    forceShowReceipt || editingExpense?.hasReceipt ? false : getInitialHideReceipt()
  );
  const [processingFile, setProcessingFile] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  const categoryOptions = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const existingReceiptMeta =
    editingExpense?.hasReceipt && !removeExistingReceipt && !newReceipt
      ? editingExpense.receiptMeta
      : null;

  const showReceiptSection = !hideReceiptUpload || Boolean(newReceipt) || Boolean(existingReceiptMeta);

  function handleToggleHideReceipt() {
    const next = !hideReceiptUpload;
    setHideReceiptUpload(next);
    try {
      localStorage.setItem(HIDE_RECEIPT_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  }

  function handleTypeChange(nextType) {
    const nextCategories = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextCategories.includes(prev.category) ? prev.category : nextCategories[0],
    }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleFileSelection(file) {
    if (!file) return;
    setFormError('');
    setProcessingFile(true);
    try {
      const prepared = await prepareReceiptUpload(file);
      setNewReceipt(prepared);
      setRemoveExistingReceipt(false);
    } catch (err) {
      setFormError(err.message || 'Could not process receipt file.');
    } finally {
      setProcessingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFileSelection(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const trimmedTitle = form.title.trim();
    const numericAmount = Number(form.amount);

    if (!trimmedTitle) {
      setFormError('Please enter a title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Please enter an amount greater than 0.');
      return;
    }

    const payload = {
      type: form.type,
      date: form.date,
      title: trimmedTitle,
      amount: numericAmount,
      category: form.category,
      paymentMethod: form.paymentMethod,
      notes: form.notes.trim(),
    };

    if (newReceipt) {
      payload.receipt = newReceipt;
    } else if (editingExpense && removeExistingReceipt) {
      payload.removeReceipt = true;
    }

    const ok = await onSubmit(payload);
    if (ok && !editingExpense) {
      setForm(buildInitialForm(null));
      setNewReceipt(null);
      setRemoveExistingReceipt(false);
    }
  }

  return (
    <form ref={formRef} className="card form-card" onSubmit={handleSubmit}>
      <div className="form-header">
        <h2>{editingExpense ? 'Edit Transaction' : 'Add Transaction'}</h2>
        <span className="muted-text">Income, Expense &amp; Receipt</span>
      </div>

      <div className="type-toggle" role="group" aria-label="Transaction type">
        <button
          type="button"
          className={`type-btn ${form.type === 'expense' ? 'active-expense' : ''}`}
          onClick={() => handleTypeChange('expense')}
        >
          <ArrowUpRight size={16} />
          Expense
        </button>
        <button
          type="button"
          className={`type-btn ${form.type === 'income' ? 'active-income' : ''}`}
          onClick={() => handleTypeChange('income')}
        >
          <ArrowDownLeft size={16} />
          Income
        </button>
      </div>

      {formError && <p className="alert alert-error">{formError}</p>}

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
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          placeholder={form.type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Supermarket Groceries'}
          maxLength={100}
          value={form.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="amount">Amount (₹)</label>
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
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="paymentMethod">Payment Mode</label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            value={form.paymentMethod}
            onChange={handleChange}
          >
            {PAYMENT_METHODS.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes (optional)</label>
          <input
            id="notes"
            name="notes"
            type="text"
            maxLength={300}
            placeholder="Optional details..."
            value={form.notes}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-group">
        <div className="receipt-label-row">
          <label htmlFor="receipt-upload">
            <Paperclip size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
            Receipt / Bill (Optional)
          </label>
          <div className="receipt-header-controls">
            {showReceiptSection && !newReceipt && !existingReceiptMeta && (
              <button
                type="button"
                className="btn-link"
                onClick={() => fileInputRef.current?.click()}
              >
                + Choose File
              </button>
            )}
            <label className="switch-control" title="Toggle to hide or show receipt upload">
              <span className="switch-label">Hide</span>
              <button
                type="button"
                role="switch"
                aria-checked={hideReceiptUpload}
                aria-label="Hide receipt upload option"
                className={`switch-track ${hideReceiptUpload ? 'on' : ''}`}
                onClick={handleToggleHideReceipt}
              >
                <span className="switch-thumb" />
              </button>
            </label>
          </div>
        </div>

        {showReceiptSection &&
          (newReceipt ? (
            <div className="receipt-preview-box">
              {newReceipt.mimeType.startsWith('image/') ? (
                <img
                  src={newReceipt.dataUrl}
                  alt="Selected receipt preview"
                  className="receipt-thumb"
                />
              ) : (
                <div className="receipt-pdf-icon">
                  <FileText size={22} />
                </div>
              )}
              <div className="receipt-preview-info">
                <span className="receipt-filename">{newReceipt.fileName}</span>
                <span className="muted-text">{formatBytes(newReceipt.size)} • Ready to save</span>
              </div>
              <button
                type="button"
                className="btn btn-icon-danger"
                onClick={() => setNewReceipt(null)}
                title="Remove receipt"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ) : existingReceiptMeta ? (
            <div className="receipt-preview-box">
              <div className="receipt-pdf-icon">
                <Paperclip size={20} />
              </div>
              <div className="receipt-preview-info">
                <span className="receipt-filename">{existingReceiptMeta.fileName}</span>
                <span className="muted-text">
                  {formatBytes(existingReceiptMeta.size)} • Currently attached
                </span>
              </div>
              <div className="receipt-inline-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onViewExistingReceipt(editingExpense)}
                  title="Preview attached receipt"
                >
                  <Eye size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-icon-danger"
                  onClick={() => setRemoveExistingReceipt(true)}
                  title="Remove attached receipt"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`dropzone ${dragActive ? 'drag-active' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <input
                ref={fileInputRef}
                id="receipt-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="sr-only"
                onChange={(e) => handleFileSelection(e.target.files?.[0])}
              />
              <UploadCloud size={20} className="dropzone-icon" />
              <span className="dropzone-title">
                {processingFile ? 'Compressing receipt...' : 'Add Receipt / Bill (JPG, PNG, PDF)'}
              </span>
              <span className="dropzone-sub">Click or drag &amp; drop • Max 1.5 MB</span>
            </div>
          ))}
      </div>

      <div className="form-actions">
        <button
          type="submit"
          className={`btn btn-block ${form.type === 'income' ? 'btn-income' : 'btn-primary'}`}
          disabled={saving || processingFile}
        >
          {saving
            ? 'Saving...'
            : editingExpense
              ? 'Update Transaction'
              : form.type === 'income'
                ? 'Add Income'
                : 'Add Expense'}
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
