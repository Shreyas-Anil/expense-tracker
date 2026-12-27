import { Calendar, Download, FileSpreadsheet, FileText, RotateCcw, Search } from 'lucide-react';
import { ALL_CATEGORIES } from '../constants/categories';
import { describeDateRange } from '../utils/format';

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'this-month', label: 'This Month' },
  { id: 'last-30', label: 'Last 30 Days' },
  { id: 'this-year', label: 'This Year' },
];

const TYPE_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'expense', label: 'Expenses' },
  { id: 'income', label: 'Income' },
];

export default function FilterBar({
  filters,
  activePreset,
  onPresetChange,
  onFilterChange,
  onResetFilters,
  onExportPdf,
  onExportWord,
  exportingWord,
  expenseCount,
}) {
  const hasActiveFilters =
    filters.type !== 'all' ||
    filters.category !== 'All' ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate) ||
    Boolean(filters.search.trim()) ||
    filters.sort !== 'date-desc';

  return (
    <section className="card toolbar-card" aria-label="Filter transactions and download reports">
      <div className="toolbar-top">
        <div className="preset-row" role="group" aria-label="Quick date and type filters">
          <div className="type-pills" role="group" aria-label="Transaction type filter">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`chip-btn ${filters.type === opt.id ? 'active' : ''}`}
                onClick={() => onFilterChange('type', opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="preset-divider" aria-hidden="true" />

          <span className="preset-label">
            <Calendar size={15} />
            Date:
          </span>
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip-btn ${activePreset === preset.id ? 'active' : ''}`}
              onClick={() => onPresetChange(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="export-group">
          <span className="export-summary">
            {expenseCount} {expenseCount === 1 ? 'entry' : 'entries'} ({describeDateRange(filters.startDate, filters.endDate)})
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onExportPdf}
            disabled={expenseCount === 0}
            title="Download filtered report as PDF"
          >
            <FileText size={15} />
            PDF Report
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onExportWord}
            disabled={expenseCount === 0 || exportingWord}
            title="Download filtered report as Word (.docx)"
          >
            {exportingWord ? <Download size={15} /> : <FileSpreadsheet size={15} />}
            {exportingWord ? 'Preparing...' : 'Word (.docx)'}
          </button>
        </div>
      </div>

      <div className="toolbar-controls">
        <div className="control-field search-field">
          <label htmlFor="search-input">Search</label>
          <div className="input-with-icon">
            <Search size={15} className="input-icon" />
            <input
              id="search-input"
              type="text"
              placeholder="Search title or notes..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
          </div>
        </div>

        <div className="control-field">
          <label htmlFor="start-date">From Date</label>
          <input
            id="start-date"
            type="date"
            value={filters.startDate}
            max={filters.endDate || undefined}
            onChange={(e) => onFilterChange('startDate', e.target.value)}
          />
        </div>

        <div className="control-field">
          <label htmlFor="end-date">To Date</label>
          <input
            id="end-date"
            type="date"
            value={filters.endDate}
            min={filters.startDate || undefined}
            onChange={(e) => onFilterChange('endDate', e.target.value)}
          />
        </div>

        <div className="control-field">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            <option value="All">All Categories</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="control-field">
          <label htmlFor="sort-select">Sort By</label>
          <select
            id="sort-select"
            value={filters.sort}
            onChange={(e) => onFilterChange('sort', e.target.value)}
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm reset-btn"
            onClick={onResetFilters}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
