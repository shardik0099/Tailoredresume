export type SkillVerificationStatus =
  | 'verified_from_resume'
  | 'candidate_confirmed'
  | 'transferable_unconfirmed'
  | 'suggested_pending'
  | 'not_possessed'
  | 'planning_to_learn';

export type TransferableClassification =
  | 'Directly demonstrated'
  | 'Strongly transferable'
  | 'Potentially transferable'
  | 'Not currently supported';

export type ConfirmationChoice =
  | 'pending'
  | 'have_skill'
  | 'used_in_project'
  | 'basic_knowledge'
  | 'transferable_experience'
  | 'do_not_have'
  | 'manual_evidence';

export type TemplateId = 'faang' | 'modern' | 'executive';

export interface SkillEvidenceRecord {
  skill_name: string;
  evidence_source: string;
  confidence: number;
  skill_category: string;
  verification_status: SkillVerificationStatus;
  can_include_in_cv: boolean;
}

export interface ParsedExperienceItem {
  id: string;
  company: string;
  title: string;
  location: string;
  start_date: string;
  end_date: string;
  bullets: string[];
}

export interface ParsedProjectItem {
  id: string;
  name: string;
  role_or_context: string;
  date: string;
  technologies: string[];
  bullets: string[];
}

export interface ParsedEducationItem {
  institution: string;
  degree: string;
  field: string;
  graduation_date: string;
  details: string;
}

export interface AdditionalSectionItem {
  title: string;
  items: string[];
}

export interface ParsedResume {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio_or_github: string;
  current_title: string;
  estimated_seniority: string;
  summary: string;
  skills: SkillEvidenceRecord[];
  experience: ParsedExperienceItem[];
  projects: ParsedProjectItem[];
  education: ParsedEducationItem[];
  certifications: string[];
  additional_sections?: AdditionalSectionItem[];
}

export interface JDRequirementItem {
  requirement: string;
  classification: 'Mandatory' | 'Preferred' | 'Responsibility' | 'Bonus qualification';
  experience_type: 'direct_technical' | 'transferable_possible';
  category: string;
  matched_by?: string;
}

export interface ParsedJobDescription {
  job_title: string;
  company: string;
  seniority: string;
  required_experience: string;
  business_domain: string;
  mandatory_skills: string[];
  preferred_skills: string[];
  responsibilities: string[];
  qualifications: string[];
  certifications: string[];
  tools_and_technologies: string[];
  important_keywords: string[];
  expected_achievements: string[];
  requirements_matrix: JDRequirementItem[];
}

export interface MatchCategoryBreakdown {
  required_skills: number; // max 30
  relevant_experience: number; // max 25
  keyword_coverage: number; // max 20
  qualifications_certifications: number; // max 15
  title_seniority_alignment: number; // max 10
}

export interface MatchScoreReport {
  total_score: number; // 0-100
  breakdown: MatchCategoryBreakdown;
  direct_skill_matches: string[];
  transferable_skill_matches: string[];
  confirmed_additional_matches: string[];
  remaining_gaps: string[];
  rationale: string;
  is_estimated_notice: string;
}

export interface TransferableSkillItem extends SkillEvidenceRecord {
  classification: TransferableClassification;
  candidate_source_experience: string;
  target_jd_requirement: string;
  explanation: string;
  confirmed_by_candidate: boolean;
}

export interface SuggestedAdditionalSkill extends SkillEvidenceRecord {
  why_it_matters: string;
  relevance_type: 'directly_relevant' | 'transferable' | 'implied_by_work';
  evidence_from_resume: string;
  suggested_proficiency: 'Beginner' | 'Intermediate' | 'Advanced';
  confirmation_required: boolean;
  requirement_priority: 'Mandatory' | 'Preferred' | 'Bonus';
  learning_resource_suggestion: string;
  gap_impact_explanation: string;
}

export interface CandidateConfirmedSkill extends SkillEvidenceRecord {
  choice: ConfirmationChoice;
  where_used: string; // e.g., "Independent Project", "Current Role at X", or specific role ID
  linked_experience_id: string; // empty unless explicitly confirmed in an existing role
  how_used: string;
  recency: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced';
  usage_context: 'Professional' | 'Academic' | 'Personal';
  planning_to_learn?: boolean;
}

export interface OptimizedSkillGroup {
  category: string;
  skills: string[];
}

export interface OptimizedExperienceItem {
  id: string;
  company: string;
  title: string;
  location: string;
  start_date: string;
  end_date: string;
  bullets: string[];
}

export interface OptimizedProjectItem {
  id: string;
  name: string;
  context: string;
  date: string;
  bullets: string[];
}

export interface AddedExperienceBullet {
  id: string;
  experience_id: string;
  text: string;
  evidence_basis: string;
  linked_skill?: string;
}

export interface AddedSkillEntry {
  id: string;
  skill_name: string;
  category: string;
  evidence_source: string;
}

export interface AdditiveEnhancements {
  target_headline: string;
  summary_mode: 'enhanced' | 'original';
  enhanced_summary: string;
  summary_addition_note: string;
  added_skills: AddedSkillEntry[];
  added_bullets: AddedExperienceBullet[];
  section_order: string[];
}

export interface CVOriginMetadata {
  originalSummary: string;
  isSummaryEnhanced: boolean;
  addedSkillNames: string[];
  addedBulletsByExpId: Record<string, number[]>;
}

export interface OptimizedResume {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio_or_github: string;
  target_headline: string;
  professional_summary: string;
  skill_groups: OptimizedSkillGroup[];
  experience: OptimizedExperienceItem[];
  projects: OptimizedProjectItem[];
  education: ParsedEducationItem[];
  certifications: string[];
  additional_sections?: AdditionalSectionItem[];
  section_order: string[];
}

export interface ImprovementReportItem {
  area: string;
  change_summary: string;
  evidence_basis: string;
}

export interface ValidationWarning {
  severity: 'info' | 'warning';
  code: string;
  message: string;
  location?: string;
}

export interface AIUsageSummary {
  provider: 'groq' | 'gemini';
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_daily_capacity: number;
  rate_limit_remaining_requests?: string;
  rate_limit_remaining_tokens?: string;
}

export interface ResumeMatchFullPayload {
  parsed_resume: ParsedResume;
  parsed_job_description: ParsedJobDescription;
  original_match: MatchScoreReport;
  transferable_skills: TransferableSkillItem[];
  suggested_additional_skills: SuggestedAdditionalSkill[];
  candidate_confirmed_skills: CandidateConfirmedSkill[];
  additive_enhancements: AdditiveEnhancements | null;
  optimized_resume: OptimizedResume | null;
  optimized_match: MatchScoreReport | null;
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
  ai_usage?: AIUsageSummary;
}

export type WorkflowStepId =
  | 'landing'
  | 'intake'
  | 'resume-review'
  | 'jd-analysis'
  | 'skills-verify'
  | 'match-dashboard'
  | 'cv-editor'
  | 'templates'
  | 'latex-viewer'
  | 'export';
