export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Shopping',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investments',
  'Gift',
  'Refund',
  'Other',
];

export const ALL_CATEGORIES = Array.from(
  new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])
);

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank'];

export const CATEGORY_STYLES = {
  Food: { color: '#ea580c', bg: 'rgba(234, 88, 12, 0.12)' },
  Transport: { color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)' },
  Housing: { color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.12)' },
  Utilities: { color: '#ca8a04', bg: 'rgba(202, 138, 4, 0.12)' },
  Entertainment: { color: '#db2777', bg: 'rgba(219, 39, 119, 0.12)' },
  Health: { color: '#059669', bg: 'rgba(5, 150, 105, 0.12)' },
  Shopping: { color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' },
  Salary: { color: '#16a34a', bg: 'rgba(22, 163, 74, 0.14)' },
  Freelance: { color: '#0d9488', bg: 'rgba(13, 148, 136, 0.14)' },
  Business: { color: '#0891b2', bg: 'rgba(8, 145, 178, 0.14)' },
  Investments: { color: '#4f46e5', bg: 'rgba(79, 70, 229, 0.14)' },
  Gift: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)' },
  Refund: { color: '#65a30d', bg: 'rgba(101, 163, 13, 0.14)' },
  Other: { color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' },
};
