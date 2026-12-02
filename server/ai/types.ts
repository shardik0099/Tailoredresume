import type {
  AdditiveEnhancements,
  AIUsageSummary,
  CandidateConfirmedSkill,
  ImprovementReportItem,
  JDRequirementItem,
  MatchScoreReport,
  OptimizedResume,
  ParsedJobDescription,
  ParsedResume,
  SuggestedAdditionalSkill,
  TemplateId,
  TransferableSkillItem,
  ValidationWarning,
} from '../../src/types/resume.ts';

export type AIProviderId = 'groq' | 'gemini';

export type AIErrorCode =
  | 'PROVIDER_NOT_CONFIGURED'
  | 'GROQ_QUOTA_EXHAUSTED'
  | 'PROVIDER_QUOTA_EXHAUSTED'
  | 'GROQ_RATE_LIMIT'
  | 'PROVIDER_UNAVAILABLE'
  | 'INVALID_AI_RESPONSE'
  | 'INPUT_TOO_LARGE';

export class AIProviderError extends Error {
  statusCode: number;
  code: AIErrorCode;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    options: { statusCode: number; code: AIErrorCode; retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export interface InitialAnalysisInput {
  condensedResumeText: string;
  condensedJobDescriptionText: string;
  parsedResumeOverride?: ParsedResume;
  localWarnings?: ValidationWarning[];
}

export interface InitialAnalysisOutput {
  parsed_resume: ParsedResume;
  parsed_job_description: ParsedJobDescription;
  original_match: MatchScoreReport;
  transferable_skills: TransferableSkillItem[];
  suggested_additional_skills: SuggestedAdditionalSkill[];
  matched_requirements: JDRequirementItem[];
  missing_requirements: {
    requirement: string;
    priority: 'Mandatory' | 'Preferred' | 'Bonus';
    impact_on_score: string;
    learning_suggestion: string;
    status: 'missing' | 'planning_to_learn';
  }[];
  validation_warnings: ValidationWarning[];
  ai_usage: AIUsageSummary;
}

export interface ConsolidatedOptimizeInput {
  condensedResumeText: string;
  condensedJobDescriptionText: string;
  parsedResumeOverride?: ParsedResume;
  templateStyle: TemplateId;
  localWarnings?: ValidationWarning[];
}

export interface RegenerateInput {
  parsed_resume: ParsedResume;
  parsed_job_description: ParsedJobDescription;
  original_match: MatchScoreReport;
  transferable_skills: TransferableSkillItem[];
  candidate_confirmed_skills: CandidateConfirmedSkill[];
  declined_skills: { skill_name: string; planning_to_learn: boolean }[];
  additional_context: string;
  template_style: TemplateId;
}

export interface ConsolidatedOptimizeOutput {
  parsed_resume: ParsedResume;
  parsed_job_description: ParsedJobDescription;
  original_match: MatchScoreReport;
  transferable_skills: TransferableSkillItem[];
  suggested_additional_skills: SuggestedAdditionalSkill[];
  additive_enhancements: AdditiveEnhancements;
  optimized_resume: OptimizedResume;
  optimized_match: MatchScoreReport;
  matched_requirements: JDRequirementItem[];
  missing_requirements: {
    requirement: string;
    priority: 'Mandatory' | 'Preferred' | 'Bonus';
    impact_on_score: string;
    learning_suggestion: string;
    status: 'missing' | 'planning_to_learn';
  }[];
  improvement_report: ImprovementReportItem[];
  latex_source: string;
  validation_warnings: ValidationWarning[];
  ai_usage: AIUsageSummary;
}

export interface RegenerateOutput {
  additive_enhancements: AdditiveEnhancements;
  optimized_resume: OptimizedResume;
  optimized_match: MatchScoreReport;
  matched_requirements: JDRequirementItem[];
  missing_requirements: {
    requirement: string;
    priority: 'Mandatory' | 'Preferred' | 'Bonus';
    impact_on_score: string;
    learning_suggestion: string;
    status: 'missing' | 'planning_to_learn';
  }[];
  improvement_report: ImprovementReportItem[];
  latex_source: string;
  validation_warnings: ValidationWarning[];
  ai_usage: AIUsageSummary;
}

export interface AIProvider {
  id: AIProviderId;
  isConfigured(): boolean;
  analyzeInitial(input: InitialAnalysisInput): Promise<InitialAnalysisOutput>;
  optimizeConsolidated(input: ConsolidatedOptimizeInput): Promise<ConsolidatedOptimizeOutput>;
  regenerateWithVerifiedSkills(input: RegenerateInput): Promise<RegenerateOutput>;
}
