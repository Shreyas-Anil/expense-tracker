import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { describeDateRange, formatCurrency, formatDate } from './format';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function exportMobilePdfReport({ transactions, filters, user }) {
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const item of transactions) {
    const amt = Number(item.amount || 0);
    if (item.type === 'income') totalIncome += amt;
    else totalExpenses += amt;
  }

  const netBalance = totalIncome - totalExpenses;
  const dateLabel = describeDateRange(filters.startDate, filters.endDate);
  const typeLabel =
    filters.type === 'income'
      ? 'Income Only'
      : filters.type === 'expense'
        ? 'Expenses Only'
        : 'All (Income & Expenses)';

  const rowsHtml = transactions
    .map((item) => {
      const isIncome = item.type === 'income';
      return `
        <tr>
          <td>${escapeHtml(formatDate(item.date))}</td>
          <td>${isIncome ? 'Income' : 'Expense'}</td>
          <td>${escapeHtml(item.title)}</td>
          <td>${escapeHtml(item.category)}</td>
          <td>${escapeHtml(item.paymentMethod || '—')}</td>
          <td>${item.hasReceipt ? 'Yes' : 'No'}</td>
          <td style="text-align:right;font-weight:700;color:${isIncome ? '#059669' : '#e11d48'};">
            ${isIncome ? '+' : '-'}${escapeHtml(formatCurrency(item.amount))}
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 24px; }
          .header { background: #1e293b; color: #fff; padding: 18px 20px; border-radius: 10px; margin-bottom: 16px; }
          .header h1 { margin: 0 0 6px; font-size: 20px; }
          .header p { margin: 2px 0; font-size: 12px; color: #cbd5e1; }
          .kpis { display: flex; gap: 12px; margin-bottom: 18px; }
          .kpi { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; }
          .kpi span { display: block; font-size: 11px; color: #64748b; margin-bottom: 4px; }
          .kpi strong { font-size: 15px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #334155; color: #fff; text-align: left; padding: 8px; }
          td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; }
          tr:nth-child(even) td { background: #f8fafc; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Income &amp; Expense Report</h1>
          <p>Account: ${escapeHtml(user?.name || '')} (${escapeHtml(user?.email || '')})</p>
          <p>Date Range: ${escapeHtml(dateLabel)} | Type: ${escapeHtml(typeLabel)} | Category: ${escapeHtml(filters.category || 'All')}</p>
        </div>
        <div class="kpis">
          <div class="kpi">
            <span>Total Income</span>
            <strong style="color:#059669;">+${escapeHtml(formatCurrency(totalIncome))}</strong>
          </div>
          <div class="kpi">
            <span>Total Expenses</span>
            <strong style="color:#e11d48;">-${escapeHtml(formatCurrency(totalExpenses))}</strong>
          </div>
          <div class="kpi">
            <span>Net Balance (${transactions.length} entries)</span>
            <strong>${netBalance >= 0 ? '+' : ''}${escapeHtml(formatCurrency(netBalance))}</strong>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Title</th>
              <th>Category</th>
              <th>Payment</th>
              <th>Receipt</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Share Expense Report (PDF)',
    UTI: 'com.adobe.pdf',
  });
}
