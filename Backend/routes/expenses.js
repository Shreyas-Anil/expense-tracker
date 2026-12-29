const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Every expense/income endpoint requires an authenticated user
router.use(requireAuth);

const SORT_MAP = {
  'date-desc': { date: -1, createdAt: -1 },
  'date-asc': { date: 1, createdAt: 1 },
  'amount-desc': { amount: -1, date: -1 },
  'amount-asc': { amount: 1, date: -1 },
};

// Validate MongoDB ObjectId before querying so invalid IDs return 400 instead of 500
function ensureValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid transaction ID format' });
  }
  next();
}

// Strip heavy base64 dataUrl from list responses while keeping receipt metadata
function serializeExpense(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const hasReceipt = Boolean(obj.receipt && obj.receipt.fileName);

  return {
    _id: obj._id,
    type: obj.type === 'income' ? 'income' : 'expense',
    title: obj.title,
    amount: obj.amount,
    category: obj.category,
    date: obj.date,
    paymentMethod: obj.paymentMethod || '',
    notes: obj.notes,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    hasReceipt,
    receiptMeta: hasReceipt
      ? {
          fileName: obj.receipt.fileName,
          mimeType: obj.receipt.mimeType,
          size: obj.receipt.size,
        }
      : null,
  };
}

function buildDateFilter(startDate, endDate) {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    if (!Number.isNaN(start.getTime())) range.$gte = start;
  }
  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999Z`);
    if (!Number.isNaN(end.getTime())) range.$lte = end;
  }
  return Object.keys(range).length > 0 ? range : null;
}

// GET /api/expenses - Fetch transactions for the logged-in user only
router.get('/', async (req, res) => {
  try {
    const filter = { userId: req.user.id };
    const { type, category, startDate, endDate, search, sort } = req.query;

    if (type === 'income') {
      filter.type = 'income';
    } else if (type === 'expense') {
      filter.type = 'expense';
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    const dateRange = buildDateFilter(startDate, endDate);
    if (dateRange) {
      filter.date = dateRange;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { notes: regex }];
    }

    const sortOrder = SORT_MAP[sort] || SORT_MAP['date-desc'];
    const expenses = await Expense.find(filter)
      .select('-receipt.dataUrl')
      .sort(sortOrder);

    res.json(expenses.map(serializeExpense));
  } catch (err) {
    res.status(500).json({ message: 'Failed to load transactions', error: err.message });
  }
});

// GET /api/expenses/:id/receipt - Fetch receipt owned by the logged-in user
router.get('/:id/receipt', ensureValidId, async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).select('receipt title');

    if (!expense) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    if (!expense.receipt || !expense.receipt.dataUrl) {
      return res.status(404).json({ message: 'No receipt attached to this transaction' });
    }
    res.json(expense.receipt);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load receipt', error: err.message });
  }
});

// POST /api/expenses - Create a new income or expense entry for the logged-in user
router.post('/', async (req, res) => {
  try {
    const { type, title, amount, category, date, paymentMethod, notes, receipt } = req.body;
    const expense = await Expense.create({
      userId: req.user.id,
      type: type === 'income' ? 'income' : 'expense',
      title,
      amount,
      category,
      date: date || new Date(),
      paymentMethod: paymentMethod || '',
      notes,
      receipt: receipt || null,
    });
    res.status(201).json(serializeExpense(expense));
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Failed to create transaction', error: err.message });
  }
});

// PUT /api/expenses/:id - Update a transaction owned by the logged-in user
router.put('/:id', ensureValidId, async (req, res) => {
  try {
    const { type, title, amount, category, date, paymentMethod, notes, receipt, removeReceipt } =
      req.body;
    const updateFields = {
      type: type === 'income' ? 'income' : 'expense',
      title,
      amount,
      category,
      date,
      paymentMethod: paymentMethod || '',
      notes,
    };

    if (removeReceipt) {
      updateFields.receipt = null;
    } else if (receipt !== undefined) {
      updateFields.receipt = receipt;
    }

    const updated = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    res.json(serializeExpense(updated));
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Failed to update transaction', error: err.message });
  }
});

// DELETE /api/expenses/:id - Delete a transaction owned by the logged-in user
router.delete('/:id', ensureValidId, async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!deleted) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted', id: deleted._id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete transaction', error: err.message });
  }
});

module.exports = router;
