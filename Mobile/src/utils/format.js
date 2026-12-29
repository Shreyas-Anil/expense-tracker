export function formatCurrency(amount) {
  const num = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `₹${num.toFixed(2)}`;
  }
}

export function formatDate(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatBytes(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function toLocalDateInput(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDatePresetRange(preset) {
  const now = new Date();
  const today = toLocalDateInput(now);

  switch (preset) {
    case 'today':
      return { startDate: today, endDate: today };
    case 'this-month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: toLocalDateInput(start), endDate: today };
    }
    case 'last-30': {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { startDate: toLocalDateInput(start), endDate: today };
    }
    case 'this-year': {
      const start = new Date(now.getFullYear(), 0, 1);
      return { startDate: toLocalDateInput(start), endDate: today };
    }
    case 'all':
    default:
      return { startDate: '', endDate: '' };
  }
}

export function describeDateRange(startDate, endDate) {
  if (startDate && endDate) {
    return `${formatDate(startDate)} – ${formatDate(endDate)}`;
  }
  if (startDate) return `From ${formatDate(startDate)}`;
  if (endDate) return `Up to ${formatDate(endDate)}`;
  return 'All Dates';
}

export function getPasswordChecks(password) {
  return {
    minLength: password.length >= 6,
    hasLetter: /[A-Za-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9\s]/.test(password),
  };
}
