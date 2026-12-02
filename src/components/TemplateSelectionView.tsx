import { ArrowRight, Check } from 'lucide-react';
import type { OptimizedResume, TemplateId } from '../types/resume.ts';
import { CVPreviewCard } from './CVPreviewCard.tsx';

interface TemplateSelectionViewProps {
  resume: OptimizedResume;
  selectedTemplate: TemplateId;
  onSelectTemplate: (template: TemplateId) => void;
  onContinueToLatex: () => void;
}

const TEMPLATES: {
  id: TemplateId;
  name: string;
  audience: string;
  traits: string[];
}[] = [
  {
    id: 'faang',
    name: 'FAANG / Big Tech',
    audience: 'Single-column ATS standard',
    traits: [
      'Clean single-column structure',
      'Strong technical skills hierarchy',
      'High-scannability achievement bullets',
    ],
  },
  {
    id: 'modern',
    name: 'Modern Professional',
    audience: 'Product, operations & analytics roles',
    traits: [
      'Left-aligned editorial header',
      'Cobalt accent section dividers',
      'Balanced summary and grouped skills',
    ],
  },
  {
    id: 'executive',
    name: 'Executive / Senior Professional',
    audience: 'Team leads, managers & directors',
    traits: [
      'Authoritative header & double rules',
      'Generous breathing room for readability',
      'Emphasis on leadership & outcomes',
    ],
  },
];

export function TemplateSelectionView({
  resume,
  selectedTemplate,
  onSelectTemplate,
  onContinueToLatex,
}: TemplateSelectionViewProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            CV Template Selection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Switch layouts with live preview. Selected styling applies directly to your PDF, DOCX, and LaTeX source.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueToLatex}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Inspect LaTeX Source
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TEMPLATES.map((tpl) => {
          const active = tpl.id === selectedTemplate;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              className={`text-left p-5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between ${
                active
                  ? 'bg-white border-[#1E40AF] ring-1 ring-[#1E40AF]'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {tpl.name}
                  </h2>
                  {active && <Check className="w-4 h-4 text-[#1E40AF] shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mb-3">{tpl.audience}</p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {tpl.traits.map((t, i) => (
                    <li key={i}>· {t}</li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-[#1E40AF]">
                {active ? 'Currently Selected' : 'Select Template'}
              </p>
            </button>
          );
        })}
      </div>

      <div className="max-w-4xl mx-auto">
        <CVPreviewCard resume={resume} template={selectedTemplate} />
      </div>
    </div>
  );
}
