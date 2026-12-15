const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');

const router = express.Router();

// Validate MongoDB ObjectId before querying so invalid IDs return 400 instead of 500
function ensureValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid expense ID format' });
  }
  next();
}

// GET /api/expenses - Fetch all expenses (optionally filtered by category)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }

    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load expenses', error: err.message });
  }
});

// POST /api/expenses - Create a new expense
router.post('/', async (req, res) => {
  try {
    const { title, amount, category, date, notes } = req.body;
    const expense = await Expense.create({
      title,
      amount,
      category,
      date: date || new Date(),
      notes,
    });
    res.status(201).json(expense);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Failed to create expense', error: err.message });
  }
});

// PUT /api/expenses/:id - Update an existing expense
router.put('/:id', ensureValidId, async (req, res) => {
  try {
    const { title, amount, category, date, notes } = req.body;
    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      { title, amount, category, date, notes },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    res.json(updated);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Failed to update expense', error: err.message });
  }
});

// DELETE /api/expenses/:id - Delete an expense
router.delete('/:id', ensureValidId, async (req, res) => {
  try {
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    res.json({ message: 'Expense deleted', id: deleted._id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete expense', error: err.message });
  }
});

module.exports = router;
