import { useEffect, useMemo, useRef, useState } from 'react';
import { CVEditorView } from './components/CVEditorView.tsx';
import { ExportView } from './components/ExportView.tsx';
import { IntakeView } from './components/IntakeView.tsx';
import { JobAnalysisView } from './components/JobAnalysisView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { LatexViewerView } from './components/LatexViewerView.tsx';
import { MatchDashboardView } from './components/MatchDashboardView.tsx';
import { PrivacyModal } from './components/PrivacyModal.tsx';
import { ResumeReviewView } from './components/ResumeReviewView.tsx';
import { SkillsVerifyView } from './components/SkillsVerifyView.tsx';
import { TemplateSelectionView } from './components/TemplateSelectionView.tsx';
import { type StepNavItem, WorkspaceShell } from './components/WorkspaceShell.tsx';
import type { SampleScenario } from './data/samples.ts';
import type {
  AdditiveEnhancements,
  CandidateConfirmedSkill,
  ConfirmationChoice,
  ParsedResume,
  ResumeMatchFullPayload,
  TemplateId,
  WorkflowStepId,
} from './types/resume.ts';
import { assembleFinalResume, createEmptyAdditions } from './utils/additiveAssembler.ts';
import { generateLatexSource } from './utils/latexGenerator.ts';

interface ProviderStatusInfo {
  primaryProvider: 'groq' | 'gemini';
  groqConfigured: boolean;
  geminiConfigured: boolean;
  activeGroqModel: string | null;
}

export default function App() {
  const [step, setStep] = useState<WorkflowStepId>('landing');
  const [resumeText, setResumeText] = useState('');
  const [jobDescriptionText, setJobDescriptionText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [jdFileName, setJdFileName] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('faang');

  const [providerStatus, setProviderStatus] = useState<ProviderStatusInfo | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<'groq' | 'gemini'>('groq');

  const [payload, setPayload] = useState<ResumeMatchFullPayload | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Cache key for initial analysis to avoid repeated AI calls for identical resume + JD
  const lastInitialCacheKeyRef = useRef<string | null>(null);

  async function parseJsonResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
    } catch {
      if (response.status === 404) {
        throw new Error(
          'Backend API endpoint not found (404). Make sure the /api serverless functions are deployed and active on your host.'
        );
      }
      const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 120);
      throw new Error(
        `Unexpected server response (HTTP ${response.status})${snippet ? `: ${snippet}` : '.'}`
      );
    }

    if (!response.ok) {
      const serverErr =
        parsed && typeof parsed.error === 'string' ? parsed.error : fallbackMessage;
      throw new Error(serverErr);
    }

    return parsed as T;
  }

  useEffect(() => {
    fetch('/api/provider/status')
      .then(async (res) => {
        if (!res.ok) return null;
        const text = await res.text();
        try {
          return JSON.parse(text) as ProviderStatusInfo;
        } catch {
          return null;
        }
      })
      .then((status: ProviderStatusInfo | null) => {
        if (status) {
          setProviderStatus(status);
          setSelectedProvider(status.primaryProvider || 'groq');
        }
      })
      .catch(() => {
        // Ignore silent status check errors
      });
  }, []);

  const hasAnalysis = Boolean(payload?.parsed_resume && payload?.parsed_job_description);
  const hasEnhancedCV = Boolean(payload?.optimized_resume && payload?.additive_enhancements);

  const navSteps: StepNavItem[] = useMemo(
    () => [
      { id: 'intake', index: '01', label: 'Upload & Job Input', enabled: true },
      { id: 'match-dashboard', index: '02', label: 'Match Score & Gaps', enabled: hasAnalysis },
      { id: 'resume-review', index: '03', label: 'Resume Review', enabled: hasAnalysis },
      { id: 'jd-analysis', index: '04', label: 'Job Analysis', enabled: hasAnalysis },
      { id: 'skills-verify', index: '05', label: 'Skills Verification', enabled: hasAnalysis },
      { id: 'cv-editor', index: '06', label: 'CV Editor & Compare', enabled: hasEnhancedCV },
      { id: 'templates', index: '07', label: 'Templates', enabled: hasEnhancedCV },
      { id: 'latex-viewer', index: '08', label: 'LaTeX Source', enabled: hasEnhancedCV },
      { id: 'export', index: '09', label: 'Export & Privacy', enabled: hasEnhancedCV },
    ],
    [hasAnalysis, hasEnhancedCV]
  );

  const handleClearAllData = () => {
    lastInitialCacheKeyRef.current = null;
    setResumeText('');
    setJobDescriptionText('');
    setResumeFileName('');
    setJdFileName('');
    setAdditionalContext('');
    setPayload(null);
    setErrorMsg(null);
    setSelectedTemplate('faang');
    setStep('intake');
  };

  const handleLoadSample = (sample: SampleScenario) => {
    lastInitialCacheKeyRef.current = null;
    setResumeText(sample.resumeText);
    setJobDescriptionText(sample.jobDescriptionText);
    setResumeFileName(`${sample.id}-sample-resume.txt`);
    setJdFileName(`${sample.id}-sample-jd.txt`);
    setAdditionalContext('');
    setPayload(null);
    setErrorMsg(null);
    setStep('intake');
  };

  // Fast initial match score + verbatim parsing BEFORE any CV generation
  const runInitialAnalysis = async (parsedResumeOverride?: ParsedResume) => {
    const cacheKey = parsedResumeOverride
      ? `override:${JSON.stringify(parsedResumeOverride)}::${jobDescriptionText.trim()}::${selectedProvider}`
      : `raw:${resumeText.trim()}::${jobDescriptionText.trim()}::${selectedProvider}`;

    if (payload && lastInitialCacheKeyRef.current === cacheKey) {
      setStep('match-dashboard');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-initial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jobDescriptionText,
          parsedResumeOverride,
          provider: selectedProvider,
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await parseJsonResponse<any>(response, 'Initial match analysis failed.');

      const nextPayload: ResumeMatchFullPayload = {
        parsed_resume: data.parsed_resume,
        parsed_job_description: data.parsed_job_description,
        original_match: data.original_match,
        transferable_skills: data.transferable_skills || [],
        suggested_additional_skills: data.suggested_additional_skills || [],
        candidate_confirmed_skills: [],
        additive_enhancements: null,
        optimized_resume: null,
        optimized_match: null,
        matched_requirements: data.matched_requirements || [],
        missing_requirements: data.missing_requirements || [],
        improvement_report: [],
        latex_source: '',
        validation_warnings: data.validation_warnings || [],
        ai_usage: data.ai_usage,
      };

      lastInitialCacheKeyRef.current = cacheKey;
      setPayload(nextPayload);
      // Immediately display original match score before any CV enhancement runs
      setStep('match-dashboard');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze documents.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateParsedResume = (updated: ParsedResume) => {
    if (!payload) return;
    setPayload({ ...payload, parsed_resume: updated });
  };

  const handleToggleTransferable = (index: number, confirmed: boolean) => {
    if (!payload) return;
    const next = [...payload.transferable_skills];
    const target = next[index];
    next[index] = {
      ...target,
      confirmed_by_candidate: confirmed,
      verification_status: confirmed ? 'candidate_confirmed' : 'transferable_unconfirmed',
      can_include_in_cv: confirmed,
    };
    setPayload({ ...payload, transferable_skills: next });
  };

  const handleUpdateConfirmedSkill = (
    skillName: string,
    update: Partial<CandidateConfirmedSkill> & { choice: ConfirmationChoice }
  ) => {
    if (!payload) return;
    const existingIdx = payload.candidate_confirmed_skills.findIndex(
      (c) => c.skill_name.toLowerCase() === skillName.toLowerCase()
    );
    const next = [...payload.candidate_confirmed_skills];

    if (existingIdx >= 0) {
      next[existingIdx] = {
        ...next[existingIdx],
        ...update,
      };
    } else {
      next.push({
        skill_name: skillName,
        evidence_source: update.evidence_source || 'Candidate confirmed',
        confidence: update.confidence ?? 90,
        skill_category: update.skill_category || 'Additional Skills',
        verification_status: update.verification_status || 'candidate_confirmed',
        can_include_in_cv: update.can_include_in_cv ?? true,
        choice: update.choice,
        where_used: update.where_used || 'Recent projects / independent work',
        linked_experience_id: update.linked_experience_id || '',
        how_used: update.how_used || '',
        recency: update.recency || 'Within last 12 months',
        proficiency: update.proficiency || 'Intermediate',
        usage_context: update.usage_context || 'Professional',
        planning_to_learn: update.planning_to_learn || false,
      });
    }

    setPayload({ ...payload, candidate_confirmed_skills: next });
  };

  const handleAddManualSkill = (skillName: string, category: string) => {
    if (!payload) return;
    const existsInSuggested = payload.suggested_additional_skills.some(
      (s) => s.skill_name.toLowerCase() === skillName.toLowerCase()
    );
    const nextSuggested = existsInSuggested
      ? payload.suggested_additional_skills
      : [
          ...payload.suggested_additional_skills,
          {
            skill_name: skillName,
            evidence_source: 'Added manually by candidate',
            confidence: 100,
            skill_category: category || 'Technical & Domain',
            verification_status: 'candidate_confirmed' as const,
            can_include_in_cv: true,
            why_it_matters: 'Added directly by candidate to support target application.',
            relevance_type: 'directly_relevant' as const,
            evidence_from_resume: 'Candidate manual verification',
            suggested_proficiency: 'Intermediate' as const,
            confirmation_required: false,
            requirement_priority: 'Preferred' as const,
            learning_resource_suggestion: '',
            gap_impact_explanation: '',
          },
        ];

    const nextConfirmed = [
      ...payload.candidate_confirmed_skills.filter(
        (c) => c.skill_name.toLowerCase() !== skillName.toLowerCase()
      ),
      {
        skill_name: skillName,
        evidence_source: 'Added and confirmed manually by candidate',
        confidence: 100,
        skill_category: category || 'Technical & Domain',
        verification_status: 'candidate_confirmed' as const,
        can_include_in_cv: true,
        choice: 'manual_evidence' as const,
        where_used: 'Recent projects / independent work',
        linked_experience_id: '',
        how_used: '',
        recency: 'Current',
        proficiency: 'Intermediate' as const,
        usage_context: 'Professional' as const,
        planning_to_learn: false,
      },
    ];

    setPayload({
      ...payload,
      suggested_additional_skills: nextSuggested,
      candidate_confirmed_skills: nextConfirmed,
    });
  };

  // Additive CV generation (preserves original resume verbatim & adds verified enhancements)
  const runAdditiveEnhancement = async (targetStep: WorkflowStepId | null = 'cv-editor') => {
    if (!payload) return;
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const confirmed = payload.candidate_confirmed_skills.filter((c) => c.can_include_in_cv);
      const declined = payload.candidate_confirmed_skills
        .filter((c) => c.choice === 'do_not_have')
        .map((c) => ({
          skill_name: c.skill_name,
          planning_to_learn: Boolean(c.planning_to_learn),
        }));

      const response = await fetch('/api/enhance-additive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parsed_resume: payload.parsed_resume,
          parsed_job_description: payload.parsed_job_description,
          original_match: payload.original_match,
          transferable_skills: payload.transferable_skills,
          candidate_confirmed_skills: confirmed,
          declined_skills: declined,
          additional_context: additionalContext,
          template_style: selectedTemplate,
          provider: selectedProvider,
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await parseJsonResponse<any>(response, 'Additive CV enhancement failed.');

      setPayload({
        ...payload,
        additive_enhancements: data.additive_enhancements,
        optimized_resume: data.optimized_resume,
        optimized_match: data.optimized_match,
        matched_requirements: data.matched_requirements || payload.matched_requirements,
        missing_requirements: data.missing_requirements || payload.missing_requirements,
        improvement_report: data.improvement_report || [],
        latex_source:
          data.latex_source || generateLatexSource(data.optimized_resume, selectedTemplate),
        validation_warnings: data.validation_warnings || [],
        ai_usage: data.ai_usage || payload.ai_usage,
      });

      if (targetStep) {
        setStep(targetStep);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate additive CV.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateAdditions = (updatedAdditions: AdditiveEnhancements) => {
    if (!payload) return;
    const { optimizedResume } = assembleFinalResume(payload.parsed_resume, updatedAdditions);
    setPayload({
      ...payload,
      additive_enhancements: updatedAdditions,
      optimized_resume: optimizedResume,
      latex_source: generateLatexSource(optimizedResume, selectedTemplate),
    });
  };

  const handleRestoreOriginal = () => {
    if (!payload) return;
    const emptyAdditions = createEmptyAdditions(payload.parsed_resume);
    const { optimizedResume } = assembleFinalResume(payload.parsed_resume, emptyAdditions);
    setPayload({
      ...payload,
      additive_enhancements: emptyAdditions,
      optimized_resume: optimizedResume,
      optimized_match: {
        ...payload.original_match,
        confirmed_additional_matches: [],
        rationale: `${payload.original_match.rationale} Original resume restored verbatim without additions.`,
      },
      improvement_report: [
        {
          area: 'Restored Original',
          change_summary: 'All AI-generated additions were removed and the original resume was restored.',
          evidence_basis: 'User requested restore of original source document.',
        },
      ],
      latex_source: generateLatexSource(optimizedResume, selectedTemplate),
    });
  };

  const handleSelectTemplate = (template: TemplateId) => {
    setSelectedTemplate(template);
    if (payload?.optimized_resume) {
      setPayload({
        ...payload,
        latex_source: generateLatexSource(payload.optimized_resume, template),
      });
    }
  };

  if (step === 'landing') {
    return (
      <LandingPage
        onStartWorkspace={() => setStep('intake')}
        onLoadSample={handleLoadSample}
      />
    );
  }

  return (
    <>
      <WorkspaceShell
        currentStep={step}
        steps={navSteps}
        onSelectStep={setStep}
        onBackToLanding={() => setStep('landing')}
        onOpenPrivacy={() => setPrivacyOpen(true)}
        onClearAllData={handleClearAllData}
      >
        {errorMsg && step !== 'intake' && (
          <div
            role="alert"
            className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
          >
            {errorMsg}
          </div>
        )}

        {step === 'intake' && (
          <IntakeView
            resumeText={resumeText}
            jobDescriptionText={jobDescriptionText}
            resumeFileName={resumeFileName}
            jdFileName={jdFileName}
            isAnalyzing={isAnalyzing}
            error={errorMsg}
            providerStatus={providerStatus}
            selectedProvider={selectedProvider}
            onSelectProvider={setSelectedProvider}
            onChangeResumeText={(val, name) => {
              setResumeText(val);
              if (name !== undefined) setResumeFileName(name);
            }}
            onChangeJobDescriptionText={(val, name) => {
              setJobDescriptionText(val);
              if (name !== undefined) setJdFileName(name);
            }}
            onLoadSample={handleLoadSample}
            onAnalyze={() => runInitialAnalysis()}
          />
        )}

        {step === 'match-dashboard' && payload && (
          <MatchDashboardView
            parsedResume={payload.parsed_resume}
            originalMatch={payload.original_match}
            optimizedMatch={payload.optimized_match}
            transferableSkills={payload.transferable_skills}
            improvementReport={payload.improvement_report}
            validationWarnings={payload.validation_warnings}
            missingRequirements={payload.missing_requirements}
            aiUsage={payload.ai_usage}
            isEnhancing={isGenerating}
            onVerifySkills={() => setStep('skills-verify')}
            onGenerateAdditiveNow={() => runAdditiveEnhancement('match-dashboard')}
            onContinueToEditor={() => setStep('cv-editor')}
          />
        )}

        {step === 'resume-review' && payload && (
          <ResumeReviewView
            parsedResume={payload.parsed_resume}
            isReanalyzing={isAnalyzing}
            onUpdateParsedResume={handleUpdateParsedResume}
            onReanalyzeWithEdits={() => runInitialAnalysis(payload.parsed_resume)}
            onContinue={() => setStep('jd-analysis')}
          />
        )}

        {step === 'jd-analysis' && payload && (
          <JobAnalysisView
            jd={payload.parsed_job_description}
            onContinue={() => setStep('skills-verify')}
          />
        )}

        {step === 'skills-verify' && payload && (
          <SkillsVerifyView
            verifiedSkills={payload.parsed_resume.skills}
            transferableSkills={payload.transferable_skills}
            suggestedSkills={payload.suggested_additional_skills}
            confirmedSkills={payload.candidate_confirmed_skills}
            experiences={payload.parsed_resume.experience}
            additionalContext={additionalContext}
            isGenerating={isGenerating}
            onToggleTransferable={handleToggleTransferable}
            onUpdateConfirmedSkill={handleUpdateConfirmedSkill}
            onAddManualSkill={handleAddManualSkill}
            onChangeAdditionalContext={setAdditionalContext}
            onGenerateCV={() => runAdditiveEnhancement('match-dashboard')}
            onViewMatchDashboard={() => setStep('match-dashboard')}
          />
        )}

        {step === 'cv-editor' &&
          payload &&
          payload.optimized_resume &&
          payload.additive_enhancements && (
            <CVEditorView
              originalResume={payload.parsed_resume}
              additiveEnhancements={payload.additive_enhancements}
              optimizedResume={payload.optimized_resume}
              template={selectedTemplate}
              isRegenerating={isGenerating}
              onUpdateAdditions={handleUpdateAdditions}
              onRestoreOriginal={handleRestoreOriginal}
              onRegenerate={() => runAdditiveEnhancement(null)}
              onContinueToTemplates={() => setStep('templates')}
            />
          )}

        {step === 'templates' &&
          payload &&
          payload.optimized_resume && (
            <TemplateSelectionView
              resume={payload.optimized_resume}
              selectedTemplate={selectedTemplate}
              onSelectTemplate={handleSelectTemplate}
              onContinueToLatex={() => setStep('latex-viewer')}
            />
          )}

        {step === 'latex-viewer' &&
          payload &&
          payload.optimized_resume && (
            <LatexViewerView
              resume={payload.optimized_resume}
              template={selectedTemplate}
              onContinueToExport={() => setStep('export')}
            />
          )}

        {step === 'export' && payload && payload.optimized_resume && (
          <ExportView
            payload={payload}
            template={selectedTemplate}
            onClearAllData={handleClearAllData}
          />
        )}
      </WorkspaceShell>

      <PrivacyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onClearAllData={handleClearAllData}
      />
    </>
  );
}
