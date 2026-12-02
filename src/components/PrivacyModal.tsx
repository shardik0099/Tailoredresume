import { ShieldCheck, Trash2, X } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClearAllData: () => void;
}

export function PrivacyModal({ isOpen, onClose, onClearAllData }: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#1E40AF]" />
            <h2 id="privacy-modal-title" className="font-display text-lg font-semibold text-slate-900">
              Privacy & Session Data Controls
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-600 leading-relaxed mb-6">
          <p>
            <strong className="text-slate-900">Local File Extraction:</strong> PDF, DOCX, and TXT files are parsed entirely inside your browser using local libraries. Files are never uploaded to third-party storage buckets.
          </p>
          <p>
            <strong className="text-slate-900">Ephemeral Memory Only:</strong> Your resume data, job description, confirmed skills, and generated CV live strictly in browser memory for the current session. Closing or refreshing the tab discards temporary state.
          </p>
          <p>
            <strong className="text-slate-900">No Permanent Database or Logging:</strong> The application server processes analysis and generation requests in memory without persisting or logging resume contents.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            Keep Working
          </button>
          <button
            type="button"
            onClick={() => {
              onClearAllData();
              onClose();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Session Data
          </button>
        </div>
      </div>
    </div>
  );
}
