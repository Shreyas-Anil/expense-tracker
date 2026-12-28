import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  describeDateRange,
  formatCurrency,
  formatDate,
  formatPdfCurrency,
  toLocalDateInput,
} from './format';

function computeTotals(transactions) {
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const item of transactions) {
    const amount = Number(item.amount || 0);
    if (item.type === 'income') {
      totalIncome += amount;
    } else {
      totalExpenses += amount;
    }
  }

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
  };
}

function buildCategoryTotals(transactions) {
  const map = transactions.reduce((acc, item) => {
    const typeLabel = item.type === 'income' ? 'Income' : 'Expense';
    const key = `${item.category || 'Other'} (${typeLabel})`;
    acc[key] = (acc[key] || 0) + Number(item.amount || 0);
    return acc;
  }, {});
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportAsPdf({ expenses: transactions, filters }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const { totalIncome, totalExpenses, netBalance } = computeTotals(transactions);
  const categories = buildCategoryTotals(transactions);
  const dateLabel = describeDateRange(filters.startDate, filters.endDate);
  const generatedOn = new Date().toLocaleString('en-IN');
  const typeLabel =
    filters.type === 'income'
      ? 'Income Only'
      : filters.type === 'expense'
        ? 'Expenses Only'
        : 'All (Income & Expenses)';

  // Header banner
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 595, 92, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('Income & Expense Report', 40, 36);
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Date Range: ${dateLabel}   |   Type: ${typeLabel}   |   Category: ${filters.category || 'All'}`,
    40,
    56
  );
  doc.text(`Generated: ${generatedOn}`, 40, 72);

  // Summary KPIs
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(
    `Total Income: ${formatPdfCurrency(totalIncome)}    |    Total Expenses: ${formatPdfCurrency(totalExpenses)}`,
    40,
    114
  );
  doc.text(
    `Net Balance: ${formatPdfCurrency(netBalance)}    |    Entries: ${transactions.length}`,
    40,
    130
  );

  // Category Breakdown Table
  let nextY = 148;
  if (categories.length > 0) {
    autoTable(doc, {
      startY: nextY,
      head: [['Category (Type)', 'Total Amount']],
      body: categories.map(([cat, amt]) => [cat, formatPdfCurrency(amt)]),
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], textColor: 255 },
      columnStyles: { 1: { halign: 'right' } },
      styles: { fontSize: 9, cellPadding: 5 },
      margin: { left: 40, right: 40 },
    });
    nextY = doc.lastAutoTable.finalY + 18;
  }

  // Detailed Transactions Table
  autoTable(doc, {
    startY: nextY,
    head: [['Date', 'Type', 'Title', 'Category', 'Payment', 'Notes', 'Receipt', 'Amount']],
    body: transactions.map((item) => [
      formatDate(item.date),
      item.type === 'income' ? 'Income' : 'Expense',
      item.title || '',
      item.category || 'Other',
      item.paymentMethod || '—',
      item.notes || '—',
      item.hasReceipt ? 'Attached' : 'No',
      `${item.type === 'income' ? '+' : '-'}${formatPdfCurrency(item.amount)}`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    columnStyles: { 7: { halign: 'right' } },
    styles: { fontSize: 8.5, cellPadding: 4.5, overflow: 'linebreak' },
    margin: { left: 40, right: 40 },
  });

  doc.save(`income-expense-report-${toLocalDateInput()}.pdf`);
}

function makeWordCell(text, { bold = false, shaded = false, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    shading: shaded ? { type: ShadingType.SOLID, color: 'E2E8F0' } : undefined,
    children: [
      new Paragraph({
        alignment: align,
        children: [new TextRun({ text: String(text ?? ''), bold, size: 20 })],
      }),
    ],
  });
}

export async function exportReportAsWord({ expenses: transactions, filters }) {
  const { totalIncome, totalExpenses, netBalance } = computeTotals(transactions);
  const categories = buildCategoryTotals(transactions);
  const dateLabel = describeDateRange(filters.startDate, filters.endDate);
  const typeLabel =
    filters.type === 'income'
      ? 'Income Only'
      : filters.type === 'expense'
        ? 'Expenses Only'
        : 'All (Income & Expenses)';

  const summaryRows = [
    new TableRow({
      tableHeader: true,
      children: [
        makeWordCell('Category (Type)', { bold: true, shaded: true }),
        makeWordCell('Amount', { bold: true, shaded: true, align: AlignmentType.RIGHT }),
      ],
    }),
    ...categories.map(
      ([cat, amt]) =>
        new TableRow({
          children: [
            makeWordCell(cat),
            makeWordCell(formatCurrency(amt), { align: AlignmentType.RIGHT }),
          ],
        })
    ),
  ];

  const transactionRows = [
    new TableRow({
      tableHeader: true,
      children: [
        makeWordCell('Date', { bold: true, shaded: true }),
        makeWordCell('Type', { bold: true, shaded: true }),
        makeWordCell('Title', { bold: true, shaded: true }),
        makeWordCell('Category', { bold: true, shaded: true }),
        makeWordCell('Payment', { bold: true, shaded: true }),
        makeWordCell('Notes', { bold: true, shaded: true }),
        makeWordCell('Receipt', { bold: true, shaded: true }),
        makeWordCell('Amount', { bold: true, shaded: true, align: AlignmentType.RIGHT }),
      ],
    }),
    ...transactions.map(
      (item) =>
        new TableRow({
          children: [
            makeWordCell(formatDate(item.date)),
            makeWordCell(item.type === 'income' ? 'Income' : 'Expense'),
            makeWordCell(item.title || ''),
            makeWordCell(item.category || 'Other'),
            makeWordCell(item.paymentMethod || '—'),
            makeWordCell(item.notes || '—'),
            makeWordCell(item.hasReceipt ? item.receiptMeta?.fileName || 'Attached' : 'No'),
            makeWordCell(
              `${item.type === 'income' ? '+' : '-'}${formatCurrency(item.amount)}`,
              { align: AlignmentType.RIGHT }
            ),
          ],
        })
    ),
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'Income & Expense Report',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Date Range: ${dateLabel}`, bold: true }),
              new TextRun({ text: `   |   Type: ${typeLabel}   |   Category: ${filters.category || 'All'}` }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Total Income: ${formatCurrency(totalIncome)}`, bold: true }),
              new TextRun({ text: `   |   Total Expenses: ${formatCurrency(totalExpenses)}`, bold: true }),
              new TextRun({ text: `   |   Net Balance: ${formatCurrency(netBalance)}`, bold: true }),
            ],
            spacing: { after: 240 },
          }),
          ...(categories.length > 0
            ? [
                new Paragraph({
                  text: 'Category Breakdown',
                  heading: HeadingLevel.HEADING_2,
                  spacing: { after: 120 },
                }),
                new Table({
                  width: { size: 100, type: WidthType.PERCENTAGE },
                  rows: summaryRows,
                }),
              ]
            : []),
          new Paragraph({
            text: 'Transaction Details',
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 280, after: 120 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: transactionRows,
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveBlob(blob, `income-expense-report-${toLocalDateInput()}.docx`);
}
