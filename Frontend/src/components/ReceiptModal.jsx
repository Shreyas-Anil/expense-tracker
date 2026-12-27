import { Download, FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { formatBytes } from '../utils/format';
import { triggerDataUrlDownload } from '../utils/receipt';

export default function ReceiptModal({
  expense,
  receipt,
  loading,
  error,
  onClose,
}) {
  useEffect(() => {
    if (!expense) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expense, onClose]);

  if (!expense) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="receipt-modal-title">Receipt — {expense.title}</h3>
            {receipt && (
              <p className="muted-text">
                {receipt.fileName} ({formatBytes(receipt.size)})
              </p>
            )}
          </div>
          <div className="modal-actions">
            {receipt?.dataUrl && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => triggerDataUrlDownload(receipt.dataUrl, receipt.fileName)}
              >
                <Download size={15} />
                Download
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
              aria-label="Close receipt preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="empty-state">
              <div className="spinner" aria-hidden="true" />
              <p>Loading receipt...</p>
            </div>
          ) : error ? (
            <p className="alert alert-error">{error}</p>
          ) : receipt?.mimeType?.startsWith('image/') ? (
            <img
              src={receipt.dataUrl}
              alt={receipt.fileName || 'Receipt preview'}
              className="modal-receipt-image"
            />
          ) : receipt?.mimeType === 'application/pdf' ? (
            <div className="modal-pdf-wrap">
              <iframe
                src={receipt.dataUrl}
                title={receipt.fileName || 'PDF Receipt'}
                className="modal-pdf-frame"
              />
              <p className="muted-text" style={{ marginTop: '0.75rem', textAlign: 'center' }}>
                <FileText size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                If your browser does not display embedded PDFs, click <strong>Download</strong> above.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
