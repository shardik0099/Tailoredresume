import { useState } from 'react';
import {
  Check,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Printer,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ResumeMatchFullPayload, TemplateId } from '../types/resume.ts';
import {
  exportDocxFile,
  exportJsonReport,
  exportLatexFile,
  exportPdfFile,
} from '../utils/exporters.ts';
import { CVPreviewCard } from './CVPreviewCard.tsx';

interface ExportViewProps {
  payload: ResumeMatchFullPayload;
  template: TemplateId;
  onClearAllData: () => void;
}

export function ExportView({ payload, template, onClearAllData }: ExportViewProps) {
  const [busyFormat, setBusyFormat] = useState<string | null>(null);
  const [lastExported, setLastExported] = useState<string | null>(null);

  const resume = payload.optimized_resume;
  if (!resume) return null;

  const handleExport = async (format: 'pdf' | 'docx' | 'tex' | 'json') => {
    setBusyFormat(format);
    try {
      if (format === 'pdf') {
        exportPdfFile(resume, template);
      } else if (format === 'docx') {
        await exportDocxFile(resume, template);
      } else if (format === 'tex') {
        exportLatexFile(resume, template);
      } else if (format === 'json') {
        exportJsonReport(payload);
      }
      setLastExported(format.toUpperCase());
    } finally {
      setBusyFormat(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Export Tailored CV & Clear Session
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Download your verified CV in PDF, editable Word (.docx), or compilable LaTeX (.tex) format.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAllData}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          Clear All Data & Start Fresh
        </button>
      </div>

      {lastExported && (
        <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 no-print">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{lastExported} file generated and downloaded locally in your browser.</span>
        </div>
      )}

      {/* Export Actions Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <FileText className="w-5 h-5 text-[#1E40AF] mb-3" />
            <h2 className="font-display text-base font-semibold text-slate-900">PDF Document</h2>
            <p className="text-xs text-slate-600 mt-1 mb-5">
              Clean ATS-readable PDF formatted in the {template.toUpperCase()} layout.
            </p>
          </div>
          <button
            type="button"
            disabled={busyFormat === 'pdf'}
            onClick={() => handleExport('pdf')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <FileText className="w-5 h-5 text-slate-700 mb-3" />
            <h2 className="font-display text-base font-semibold text-slate-900">Word (.docx)</h2>
            <p className="text-xs text-slate-600 mt-1 mb-5">
              Editable Microsoft Word document for final manual adjustments or recruiter portals.
            </p>
          </div>
          <button
            type="button"
            disabled={busyFormat === 'docx'}
            onClick={() => handleExport('docx')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-slate-900 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {busyFormat === 'docx' ? 'Building DOCX...' : 'Download DOCX'}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <FileCode2 className="w-5 h-5 text-slate-700 mb-3" />
            <h2 className="font-display text-base font-semibold text-slate-900">LaTeX (.tex)</h2>
            <p className="text-xs text-slate-600 mt-1 mb-5">
              Complete compilable LaTeX source with preamble, typography, and macros.
            </p>
          </div>
          <button
            type="button"
            disabled={busyFormat === 'tex'}
            onClick={() => handleExport('tex')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-slate-900 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download .tex
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <FileJson className="w-5 h-5 text-slate-700 mb-3" />
            <h2 className="font-display text-base font-semibold text-slate-900">Match Report JSON</h2>
            <p className="text-xs text-slate-600 mt-1 mb-5">
              Full structured analysis schema, score breakdown, and skill verification audit.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium text-slate-900 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium text-slate-900 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </div>
      </section>

      {/* Privacy Reminder */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3 no-print">
        <ShieldCheck className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 leading-relaxed">
          Your uploaded resume and generated CV are kept solely in temporary session memory. When you finish downloading, click <strong>Clear All Data & Start Fresh</strong> above to immediately wipe all session data.
        </p>
      </section>

      {/* Final Printable Preview */}
      <div className="max-w-4xl mx-auto">
        <CVPreviewCard resume={resume} template={template} />
      </div>
    </div>
  );
}
