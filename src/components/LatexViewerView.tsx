import { useState } from 'react';
import { ArrowRight, Check, Copy, Download, FileText } from 'lucide-react';
import type { OptimizedResume, TemplateId } from '../types/resume.ts';
import { exportLatexFile, exportPdfFile } from '../utils/exporters.ts';
import { generateLatexSource } from '../utils/latexGenerator.ts';

interface LatexViewerViewProps {
  resume: OptimizedResume;
  template: TemplateId;
  onContinueToExport: () => void;
}

export function LatexViewerView({
  resume,
  template,
  onContinueToExport,
}: LatexViewerViewProps) {
  const [copied, setCopied] = useState(false);
  const latexSource = generateLatexSource(resume, template);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latexSource);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Compilable LaTeX Source Code
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Live-synced with your edited CV and active template ({template.toUpperCase()}). Includes full document preamble, packages, and macros for Overleaf or local `pdflatex`.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Source' : 'Copy Source'}
          </button>

          <button
            type="button"
            onClick={() => exportLatexFile(resume, template)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download .tex
          </button>

          <button
            type="button"
            onClick={() => exportPdfFile(resume, template)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Download PDF
          </button>

          <button
            type="button"
            onClick={onContinueToExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Final Export
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-[#FAFAFA] flex items-center justify-between text-xs text-slate-600">
          <span className="font-mono">resume-{template}.tex</span>
          <span>
            Note: Download .tex to compile with pdflatex/Overleaf; Download PDF generates a client-side formatted PDF directly.
          </span>
        </div>
        <pre className="p-5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-800 max-h-[68vh]">
          <code>{latexSource}</code>
        </pre>
      </div>
    </div>
  );
}
