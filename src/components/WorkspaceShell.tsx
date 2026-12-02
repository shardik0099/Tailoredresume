import { ReactNode, useState } from 'react';
import { Menu, ShieldCheck, Trash2, X } from 'lucide-react';
import type { WorkflowStepId } from '../types/resume.ts';

export interface StepNavItem {
  id: WorkflowStepId;
  index: string;
  label: string;
  enabled: boolean;
}

interface WorkspaceShellProps {
  currentStep: WorkflowStepId;
  steps: StepNavItem[];
  onSelectStep: (step: WorkflowStepId) => void;
  onBackToLanding: () => void;
  onOpenPrivacy: () => void;
  onClearAllData: () => void;
  primaryAction?: ReactNode;
  children: ReactNode;
}

export function WorkspaceShell({
  currentStep,
  steps,
  onSelectStep,
  onBackToLanding,
  onOpenPrivacy,
  onClearAllData,
  primaryAction,
  children,
}: WorkspaceShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeStepObj = steps.find((s) => s.id === currentStep);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 no-print">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1E40AF] transition-colors"
          >
            ResumeMatch AI
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workflow steps">
          {steps.map((step) => {
            const active = step.id === currentStep;
            return (
              <button
                key={step.id}
                type="button"
                disabled={!step.enabled}
                onClick={() => step.enabled && onSelectStep(step.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1E40AF]/8 text-[#1E40AF] font-semibold'
                    : step.enabled
                      ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                      : 'text-slate-400 cursor-not-allowed'
                }`}
              >
                <span className="font-mono text-xs tabular-nums shrink-0 opacity-75">
                  {step.index}
                </span>
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="truncate">Privacy & Local Parsing</span>
          </button>
          <button
            type="button"
            onClick={onClearAllData}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Clear All Data</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Contextual Workspace Header (<= 15% mobile height) */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
          <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
                className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
                aria-label="Toggle workflow navigation"
              >
                {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0 truncate">
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="text-slate-500 hover:text-slate-900 hidden sm:inline whitespace-nowrap cursor-pointer"
                >
                  Workspace
                </button>
                <span className="text-slate-300 hidden sm:inline">/</span>
                <span className="font-medium text-slate-900 truncate">
                  {activeStepObj ? `${activeStepObj.index}. ${activeStepObj.label}` : 'Workspace'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClearAllData}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 bg-red-50/50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              {primaryAction}
            </div>
          </div>

          {/* Mobile Drawer Menu */}
          {mobileNavOpen && (
            <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 max-h-[70vh] overflow-y-auto">
              {steps.map((step) => {
                const active = step.id === currentStep;
                return (
                  <button
                    key={step.id}
                    type="button"
                    disabled={!step.enabled}
                    onClick={() => {
                      if (step.enabled) {
                        onSelectStep(step.id);
                        setMobileNavOpen(false);
                      }
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm rounded-lg ${
                      active
                        ? 'bg-[#1E40AF]/10 text-[#1E40AF] font-semibold'
                        : step.enabled
                          ? 'text-slate-700 hover:bg-slate-100'
                          : 'text-slate-400'
                    }`}
                  >
                    <span className="font-mono text-xs tabular-nums">{step.index}</span>
                    <span>{step.label}</span>
                  </button>
                );
              })}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onOpenPrivacy();
                  }}
                  className="text-xs font-medium text-slate-600 py-2"
                >
                  Privacy & Local Parsing
                </button>
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="text-xs font-medium text-[#1E40AF] py-2"
                >
                  Home Page
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
