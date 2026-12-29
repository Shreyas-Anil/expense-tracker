const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Shopping',
  'Other',
];

const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investments',
  'Gift',
  'Refund',
  'Other',
];

const ALL_CATEGORIES = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));
const ENTRY_TYPES = ['expense', 'income'];
const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank'];

const ALLOWED_RECEIPT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

// Keep base64 payload comfortably under Netlify Functions' 6 MB request cap
const MAX_RECEIPT_DATA_URL_LENGTH = 2_400_000;

const receiptSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: [180, 'Receipt file name cannot exceed 180 characters'],
    },
    mimeType: {
      type: String,
      required: true,
      enum: {
        values: ALLOWED_RECEIPT_TYPES,
        message: 'Receipt must be a JPG, PNG, WebP image, or PDF file',
      },
    },
    size: {
      type: Number,
      required: true,
      min: [1, 'Receipt file cannot be empty'],
    },
    dataUrl: {
      type: String,
      required: true,
      validate: {
        validator: (val) =>
          typeof val === 'string' &&
          val.startsWith('data:') &&
          val.length <= MAX_RECEIPT_DATA_URL_LENGTH,
        message: 'Receipt file is too large (max ~1.5 MB)',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Entry type is required'],
      enum: {
        values: ENTRY_TYPES,
        message: 'Type must be either expense or income',
      },
      default: 'expense',
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ALL_CATEGORIES,
        message: 'Category must be one of: ' + ALL_CATEGORIES.join(', '),
      },
      default: 'Other',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: {
        values: [...PAYMENT_METHODS, ''],
        message: 'Payment mode must be one of: ' + PAYMENT_METHODS.join(', '),
      },
      default: '',
    },
    receipt: {
      type: receiptSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.CATEGORIES = EXPENSE_CATEGORIES;
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
module.exports.INCOME_CATEGORIES = INCOME_CATEGORIES;
module.exports.ALL_CATEGORIES = ALL_CATEGORIES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
module.exports.ALLOWED_RECEIPT_TYPES = ALLOWED_RECEIPT_TYPES;
