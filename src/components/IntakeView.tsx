import { ChangeEvent, DragEvent, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, FileText, Loader2, Upload } from 'lucide-react';
import { SAMPLE_SCENARIOS, type SampleScenario } from '../data/samples.ts';
import { parseDocumentFile } from '../utils/fileParser.ts';
import { preparseDocumentsLocally } from '../utils/localParser.ts';
import { prepareTokenEfficientPayload } from '../utils/tokenEstimator.ts';

interface ProviderStatusInfo {
  primaryProvider: 'groq' | 'gemini';
  groqConfigured: boolean;
  geminiConfigured: boolean;
  activeGroqModel: string | null;
}

interface IntakeViewProps {
  resumeText: string;
  jobDescriptionText: string;
  resumeFileName: string;
  jdFileName: string;
  isAnalyzing: boolean;
  error: string | null;
  providerStatus: ProviderStatusInfo | null;
  selectedProvider: 'groq' | 'gemini';
  onSelectProvider: (provider: 'groq' | 'gemini') => void;
  onChangeResumeText: (val: string, fileName?: string) => void;
  onChangeJobDescriptionText: (val: string, fileName?: string) => void;
  onLoadSample: (sample: SampleScenario) => void;
  onAnalyze: () => void;
}

export function IntakeView({
  resumeText,
  jobDescriptionText,
  resumeFileName,
  jdFileName,
  isAnalyzing,
  error,
  providerStatus,
  selectedProvider,
  onSelectProvider,
  onChangeResumeText,
  onChangeJobDescriptionText,
  onLoadSample,
  onAnalyze,
}: IntakeViewProps) {
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const jdInputRef = useRef<HTMLInputElement>(null);
  const [parseBusy, setParseBusy] = useState<'resume' | 'jd' | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<'resume' | 'jd' | null>(null);

  const tokenBudget = useMemo(() => {
    if (!resumeText.trim() && !jobDescriptionText.trim()) return null;
    const preparsed = preparseDocumentsLocally(resumeText, jobDescriptionText);
    const estimate = prepareTokenEfficientPayload(
      preparsed.condensedResumeText,
      preparsed.condensedJobDescriptionText
    );
    return { preparsed, estimate };
  }, [resumeText, jobDescriptionText]);

  const handleFile = async (file: File, target: 'resume' | 'jd') => {
    setParseError(null);
    setParseBusy(target);
    try {
      const parsed = await parseDocumentFile(file);
      if (target === 'resume') {
        onChangeResumeText(parsed.text, parsed.fileName);
      } else {
        onChangeJobDescriptionText(parsed.text, parsed.fileName);
      }
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Unable to read the selected file.');
    } finally {
      setParseBusy(null);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, target: 'resume' | 'jd') => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file, target);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, target: 'resume' | 'jd') => {
    e.preventDefault();
    setDragTarget(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file, target);
    }
  };

  const isOverTokenBudget = Boolean(tokenBudget?.estimate.isTooLarge);
  const canAnalyze =
    resumeText.trim().length >= 20 &&
    jobDescriptionText.trim().length >= 20 &&
    !isAnalyzing &&
    !parseBusy &&
    !isOverTokenBudget;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Upload Resume & Target Job Description
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Documents are parsed and condensed locally in your browser, then analyzed in a single efficient AI request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Sample transitions:</span>
          {SAMPLE_SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onLoadSample(s)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Provider indicator & switch when multiple providers are available */}
      {providerStatus && (
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-slate-600">
            <span className="font-medium text-slate-900">Active AI Provider:</span>{' '}
            {selectedProvider === 'groq' && providerStatus.groqConfigured ? (
              <span>
                Groq ({providerStatus.activeGroqModel || 'Free-tier model auto-selected'})
              </span>
            ) : providerStatus.geminiConfigured ? (
              <span>
                Gemini (gemini-4-hydrogen)
                {!providerStatus.groqConfigured && (
                  <span className="text-slate-500 ml-1.5">
                    · Add GROQ_API_KEY in Settings &gt; Secrets anytime to use Groq as primary
                  </span>
                )}
              </span>
            ) : (
              <span className="text-amber-700 font-medium">
                No provider key configured — add GROQ_API_KEY in Settings &gt; Secrets
              </span>
            )}
          </div>

          {providerStatus.groqConfigured && providerStatus.geminiConfigured && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onSelectProvider('groq')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  selectedProvider === 'groq'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Groq (Primary)
              </button>
              <button
                type="button"
                onClick={() => onSelectProvider('gemini')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  selectedProvider === 'gemini'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Gemini (Optional)
              </button>
            </div>
          )}
        </div>
      )}

      {(error || parseError) && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Unable to proceed</p>
            <p className="mt-0.5 text-red-700">{parseError || error}</p>
          </div>
        </div>
      )}

      {tokenBudget?.estimate.warningMessage && (
        <div
          role="status"
          className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${
            isOverTokenBudget
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">
              {isOverTokenBudget ? 'Input exceeds single-request token budget' : 'Token efficiency optimization applied'}
            </p>
            <p className="mt-0.5 text-xs">{tokenBudget.estimate.warningMessage}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resume Column */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                01. Existing Resume
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {resumeFileName ? `Loaded: ${resumeFileName}` : 'Upload PDF, DOCX, TXT or paste text'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => resumeInputRef.current?.click()}
              disabled={parseBusy === 'resume'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {parseBusy === 'resume' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              Upload File
            </button>
            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
              onChange={(e) => handleFileChange(e, 'resume')}
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('resume');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => handleDrop(e, 'resume')}
            className={`flex-1 flex flex-col rounded-lg border transition-colors ${
              dragTarget === 'resume' ? 'border-[#1E40AF] bg-[#1E40AF]/5' : 'border-slate-200'
            }`}
          >
            <textarea
              value={resumeText}
              onChange={(e) => onChangeResumeText(e.target.value)}
              placeholder="Drop a PDF/DOCX file here or paste your current resume text (roles, responsibilities, skills, education)..."
              rows={15}
              aria-label="Resume text content"
              className="w-full flex-1 p-4 text-sm text-slate-800 placeholder:text-slate-400 bg-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 resize-y leading-relaxed"
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Supports PDF, DOCX, TXT
            </span>
            <span className="tabular-nums font-mono">{resumeText.trim().length} chars</span>
          </div>
        </section>

        {/* Job Description Column */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                02. Target Job Description
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {jdFileName ? `Loaded: ${jdFileName}` : 'Paste the job posting or upload a file'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => jdInputRef.current?.click()}
              disabled={parseBusy === 'jd'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {parseBusy === 'jd' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              Upload File
            </button>
            <input
              ref={jdInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
              onChange={(e) => handleFileChange(e, 'jd')}
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('jd');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => handleDrop(e, 'jd')}
            className={`flex-1 flex flex-col rounded-lg border transition-colors ${
              dragTarget === 'jd' ? 'border-[#1E40AF] bg-[#1E40AF]/5' : 'border-slate-200'
            }`}
          >
            <textarea
              value={jobDescriptionText}
              onChange={(e) => onChangeJobDescriptionText(e.target.value)}
              placeholder="Paste the complete target job description including responsibilities, required skills, and preferred qualifications..."
              rows={15}
              aria-label="Job description text content"
              className="w-full flex-1 p-4 text-sm text-slate-800 placeholder:text-slate-400 bg-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 resize-y leading-relaxed"
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Include requirements & responsibilities for accurate scoring</span>
            <span className="tabular-nums font-mono">{jobDescriptionText.trim().length} chars</span>
          </div>
        </section>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="text-xs text-slate-500 space-y-0.5">
          <p>
            Fast initial analysis parses your resume verbatim, computes your original match score immediately, and maps transferable & missing skills before additive CV tailoring.
          </p>
          {tokenBudget && (
            <p className="font-mono tabular-nums text-slate-600">
              Pre-flight estimate: ~{tokenBudget.estimate.estimatedInputTokens.toLocaleString()} input tokens
              {tokenBudget.preparsed.removedNoiseCount > 0
                ? ` (${tokenBudget.preparsed.removedNoiseCount} boilerplate lines removed locally)`
                : ''}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            canAnalyze
              ? 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white cursor-pointer'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Calculating Initial Match Score...
            </>
          ) : (
            <>
              Analyze & Score Match
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
