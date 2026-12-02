import type {
  AddedExperienceBullet,
  AddedSkillEntry,
  AdditiveEnhancements,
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
import { assembleFinalResume } from '../../src/utils/additiveAssembler.ts';
import { generateLatexSource } from '../../src/utils/latexGenerator.ts';
import { AIProviderError } from './types.ts';

const BANNED_BUZZWORDS = [
  'spearheaded',
  'leveraged',
  'orchestrated',
  'revolutionized',
  'synergized',
  'game-changer',
  'visionary',
  'world-class',
  'cutting-edge',
];

export function scanNaturalWritingWarnings(resume: OptimizedResume): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  const allTextBlocks: { location: string; text: string }[] = [
    { location: 'Professional Summary', text: resume.professional_summary || '' },
  ];

  for (const exp of resume.experience || []) {
    for (const bullet of exp.bullets || []) {
      allTextBlocks.push({ location: `${exp.title} at ${exp.company}`, text: bullet });
    }
  }
  for (const proj of resume.projects || []) {
    for (const bullet of proj.bullets || []) {
      allTextBlocks.push({ location: `Project: ${proj.name}`, text: bullet });
    }
  }

  let successfullyCount = 0;
  for (const block of allTextBlocks) {
    const lower = block.text.toLowerCase();
    for (const word of BANNED_BUZZWORDS) {
      if (lower.includes(word)) {
        warnings.push({
          severity: 'warning',
          code: 'BUZZWORD_DETECTED',
          message: `Overused phrasing ("${word}") detected. Consider replacing with concrete, plain-language action verbs.`,
          location: block.location,
        });
      }
    }
    const matches = lower.match(/\bsuccessfully\b/g);
    if (matches) {
      successfullyCount += matches.length;
    }
  }

  if (successfullyCount >= 2) {
    warnings.push({
      severity: 'warning',
      code: 'REPEATED_SUCCESSFULLY',
      message: `The adverb "successfully" appears ${successfullyCount} times. Trim it to keep bullets direct and factual.`,
    });
  }

  return warnings;
}

export function normalizeMatchReport(raw: MatchScoreReport): MatchScoreReport {
  const b = raw?.breakdown || {
    required_skills: 0,
    relevant_experience: 0,
    keyword_coverage: 0,
    qualifications_certifications: 0,
    title_seniority_alignment: 0,
  };

  const breakdown = {
    required_skills: Math.max(0, Math.min(30, Math.round(Number(b.required_skills) || 0))),
    relevant_experience: Math.max(0, Math.min(25, Math.round(Number(b.relevant_experience) || 0))),
    keyword_coverage: Math.max(0, Math.min(20, Math.round(Number(b.keyword_coverage) || 0))),
    qualifications_certifications: Math.max(
      0,
      Math.min(15, Math.round(Number(b.qualifications_certifications) || 0))
    ),
    title_seniority_alignment: Math.max(
      0,
      Math.min(10, Math.round(Number(b.title_seniority_alignment) || 0))
    ),
  };

  const total_score =
    breakdown.required_skills +
    breakdown.relevant_experience +
    breakdown.keyword_coverage +
    breakdown.qualifications_certifications +
    breakdown.title_seniority_alignment;

  return {
    total_score,
    breakdown,
    direct_skill_matches: Array.isArray(raw?.direct_skill_matches) ? raw.direct_skill_matches : [],
    transferable_skill_matches: Array.isArray(raw?.transferable_skill_matches)
      ? raw.transferable_skill_matches
      : [],
    confirmed_additional_matches: Array.isArray(raw?.confirmed_additional_matches)
      ? raw.confirmed_additional_matches
      : [],
    remaining_gaps: Array.isArray(raw?.remaining_gaps) ? raw.remaining_gaps : [],
    rationale: raw?.rationale || '',
    is_estimated_notice:
      'Estimated compatibility score based on verified evidence against job requirements — not a guarantee of ATS ranking or recruiter outcome.',
  };
}

export function deriveRequirementsBuckets(
  jd: ParsedJobDescription,
  suggestedSkills: SuggestedAdditionalSkill[] = []
) {
  const matrix: JDRequirementItem[] = Array.isArray(jd?.requirements_matrix)
    ? jd.requirements_matrix
    : [];

  const matched_requirements = matrix.filter(
    (r) => Boolean(r.matched_by && r.matched_by.trim().length > 0)
  );

  const suggestedMap = new Map(
    suggestedSkills.map((s) => [s.skill_name.toLowerCase(), s.learning_resource_suggestion])
  );

  const missing_requirements = matrix
    .filter((r) => !r.matched_by || r.matched_by.trim().length === 0)
    .map((r) => {
      const lowerReq = r.requirement.toLowerCase();
      let suggestion = 'Review target role expectations or verify transferable experience.';
      for (const [key, val] of suggestedMap.entries()) {
        if (lowerReq.includes(key) && val) {
          suggestion = val;
          break;
        }
      }
      return {
        requirement: r.requirement,
        priority: (r.classification === 'Mandatory'
          ? 'Mandatory'
          : r.classification === 'Bonus qualification'
            ? 'Bonus'
            : 'Preferred') as 'Mandatory' | 'Preferred' | 'Bonus',
        impact_on_score: 'Unmatched in verified resume evidence.',
        learning_suggestion: suggestion,
        status: 'missing' as const,
      };
    });

  return { matched_requirements, missing_requirements };
}

function ensureParsedResumeDefaults(raw: ParsedResume): ParsedResume {
  return {
    full_name: raw?.full_name || '',
    email: raw?.email || '',
    phone: raw?.phone || '',
    location: raw?.location || '',
    linkedin: raw?.linkedin || '',
    portfolio_or_github: raw?.portfolio_or_github || '',
    current_title: raw?.current_title || '',
    estimated_seniority: raw?.estimated_seniority || '',
    summary: raw?.summary || '',
    skills: Array.isArray(raw?.skills) ? raw.skills : [],
    experience: Array.isArray(raw?.experience)
      ? raw.experience.map((e, i) => ({
          ...e,
          id: e.id || `exp-${i + 1}`,
          bullets: Array.isArray(e.bullets) ? e.bullets : [],
        }))
      : [],
    projects: Array.isArray(raw?.projects)
      ? raw.projects.map((p, i) => ({
          ...p,
          id: p.id || `proj-${i + 1}`,
          bullets: Array.isArray(p.bullets) ? p.bullets : [],
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
        }))
      : [],
    education: Array.isArray(raw?.education) ? raw.education : [],
    certifications: Array.isArray(raw?.certifications) ? raw.certifications : [],
    additional_sections: Array.isArray(raw?.additional_sections) ? raw.additional_sections : [],
  };
}

export function normalizeInitialAnalysisPayload(
  raw: Record<string, unknown>,
  localWarnings: ValidationWarning[] = [],
  parsedResumeOverride?: ParsedResume
) {
  const requiredKeys = ['parsed_resume', 'parsed_job_description', 'original_match'];
  const missingKeys = requiredKeys.filter((k) => !raw || !raw[k]);
  if (missingKeys.length > 0) {
    throw new AIProviderError(
      `The AI provider returned an incomplete initial analysis (missing: ${missingKeys.join(', ')}). Please retry.`,
      { statusCode: 502, code: 'INVALID_AI_RESPONSE' }
    );
  }

  const parsed_resume = parsedResumeOverride
    ? ensureParsedResumeDefaults(parsedResumeOverride)
    : ensureParsedResumeDefaults(raw.parsed_resume as ParsedResume);
  const parsed_job_description = raw.parsed_job_description as ParsedJobDescription;
  const original_match = normalizeMatchReport(raw.original_match as MatchScoreReport);
  const transferable_skills = Array.isArray(raw.transferable_skills)
    ? (raw.transferable_skills as TransferableSkillItem[])
    : [];
  const suggested_additional_skills = Array.isArray(raw.suggested_additional_skills)
    ? (raw.suggested_additional_skills as SuggestedAdditionalSkill[])
    : [];

  const { matched_requirements, missing_requirements } = deriveRequirementsBuckets(
    parsed_job_description,
    suggested_additional_skills
  );

  const validation_warnings: ValidationWarning[] = [
    ...localWarnings,
    ...(Array.isArray(raw.validation_warnings) ? (raw.validation_warnings as ValidationWarning[]) : []),
  ];

  return {
    parsed_resume,
    parsed_job_description,
    original_match,
    transferable_skills,
    suggested_additional_skills,
    matched_requirements,
    missing_requirements,
    validation_warnings,
  };
}

export function normalizeAdditiveEnhancementsPayload(
  raw: Record<string, unknown>,
  input: {
    parsed_resume: ParsedResume;
    parsed_job_description: ParsedJobDescription;
    original_match: MatchScoreReport;
    confirmed_skills: CandidateConfirmedSkill[];
    confirmed_transferables: TransferableSkillItem[];
    additional_context: string;
    hasNewEvidence: boolean;
    template_style: TemplateId;
  }
) {
  if (!raw || (!raw.additive_enhancements && !raw.optimized_resume) || !raw.optimized_match) {
    throw new AIProviderError(
      'The AI provider returned an incomplete additive enhancement payload. Please retry.',
      { statusCode: 502, code: 'INVALID_AI_RESPONSE' }
    );
  }

  const parsedResume = ensureParsedResumeDefaults(input.parsed_resume);
  const rawAdd = (raw.additive_enhancements || {}) as Record<string, unknown>;

  // Allowed skill whitelist: ONLY candidate-confirmed skills & confirmed transferable capabilities
  const allowedSkillMap = new Map<string, { category: string; evidence: string }>();
  for (const s of input.confirmed_skills) {
    if (s.can_include_in_cv) {
      allowedSkillMap.set(s.skill_name.toLowerCase(), {
        category: s.skill_category || 'Additional Verified Skills',
        evidence: s.evidence_source || 'Candidate verified',
      });
    }
  }
  for (const t of input.confirmed_transferables) {
    if (t.confirmed_by_candidate) {
      allowedSkillMap.set(t.skill_name.toLowerCase(), {
        category: t.skill_category || 'Transferable Capabilities',
        evidence: t.candidate_source_experience || 'Confirmed transferable skill',
      });
    }
  }

  const existingOriginalSkillsLower = new Set(
    parsedResume.skills.map((s) => s.skill_name.trim().toLowerCase())
  );

  const rawAddedSkills = Array.isArray(rawAdd.added_skills)
    ? (rawAdd.added_skills as { skill_name?: string; category?: string; evidence_source?: string }[])
    : [];

  const filteredAddedSkills: AddedSkillEntry[] = [];
  const addedSkillLowerSeen = new Set<string>();

  for (const item of rawAddedSkills) {
    const name = (item?.skill_name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (existingOriginalSkillsLower.has(key) || addedSkillLowerSeen.has(key)) continue;
    const allowed = allowedSkillMap.get(key);
    if (!allowed) continue; // Block any unconfirmed/invented skill!
    addedSkillLowerSeen.add(key);
    filteredAddedSkills.push({
      id: `add-skill-${filteredAddedSkills.length + 1}`,
      skill_name: name,
      category: item.category?.trim() || allowed.category,
      evidence_source: item.evidence_source?.trim() || allowed.evidence,
    });
  }

  // Ensure every candidate-confirmed skill is included even if AI omitted one
  for (const s of input.confirmed_skills) {
    if (!s.can_include_in_cv) continue;
    const name = s.skill_name.trim();
    const key = name.toLowerCase();
    if (!existingOriginalSkillsLower.has(key) && !addedSkillLowerSeen.has(key)) {
      addedSkillLowerSeen.add(key);
      filteredAddedSkills.push({
        id: `add-skill-${filteredAddedSkills.length + 1}`,
        skill_name: name,
        category: s.skill_category || 'Additional Verified Skills',
        evidence_source: s.evidence_source || 'Candidate verified',
      });
    }
  }

  // Enforce strict rule: NEVER invent an employment bullet unless candidate linked an experience_id (with usage info) or provided additional_context
  const validExpIds = new Set(parsedResume.experience.map((e) => e.id));
  const linkedExpIdsWithEvidence = new Set(
    input.confirmed_skills
      .filter((s) => s.can_include_in_cv && s.linked_experience_id && validExpIds.has(s.linked_experience_id))
      .map((s) => s.linked_experience_id)
  );
  const hasAdditionalContext = Boolean(input.additional_context && input.additional_context.trim().length > 0);

  const rawAddedBullets = Array.isArray(rawAdd.added_bullets)
    ? (rawAdd.added_bullets as {
        experience_id?: string;
        text?: string;
        evidence_basis?: string;
        linked_skill?: string;
      }[])
    : [];

  const filteredAddedBullets: AddedExperienceBullet[] = [];
  for (const b of rawAddedBullets) {
    const expId = (b?.experience_id || '').trim();
    const text = (b?.text || '').trim();
    if (!expId || !text || !validExpIds.has(expId)) continue;
    if (!linkedExpIdsWithEvidence.has(expId) && !hasAdditionalContext) {
      continue;
    }
    filteredAddedBullets.push({
      id: `add-bullet-${filteredAddedBullets.length + 1}`,
      experience_id: expId,
      text,
      evidence_basis: (b.evidence_basis || 'Candidate verified role context').trim(),
      linked_skill: b.linked_skill?.trim(),
    });
  }

  const proposedSummary =
    typeof rawAdd.enhanced_summary === 'string' && rawAdd.enhanced_summary.trim()
      ? rawAdd.enhanced_summary.trim()
      : parsedResume.summary || '';

  const additive_enhancements: AdditiveEnhancements = {
    target_headline:
      typeof rawAdd.target_headline === 'string' && rawAdd.target_headline.trim()
        ? rawAdd.target_headline.trim()
        : input.parsed_job_description.job_title || parsedResume.current_title || '',
    summary_mode: 'enhanced',
    enhanced_summary: proposedSummary,
    summary_addition_note:
      typeof rawAdd.summary_addition_note === 'string' ? rawAdd.summary_addition_note.trim() : '',
    added_skills: filteredAddedSkills,
    added_bullets: filteredAddedBullets,
    section_order: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'],
  };

  // Deterministically assemble final resume: Original Resume + Approved Additions
  const { optimizedResume } = assembleFinalResume(parsedResume, additive_enhancements);

  let optimized_match = normalizeMatchReport(raw.optimized_match as MatchScoreReport);

  if (!input.hasNewEvidence) {
    optimized_match = {
      ...optimized_match,
      breakdown: { ...input.original_match.breakdown },
      total_score: input.original_match.total_score,
      confirmed_additional_matches: [],
      rationale: `${optimized_match.rationale} Compatibility score remains unchanged from baseline because no additional skills or new verified achievements were confirmed.`,
    };
  } else if (optimized_match.total_score < input.original_match.total_score) {
    optimized_match = {
      ...optimized_match,
      breakdown: { ...input.original_match.breakdown },
      total_score: input.original_match.total_score,
    };
  }

  const { matched_requirements, missing_requirements } = deriveRequirementsBuckets(
    input.parsed_job_description
  );

  const writingWarnings = scanNaturalWritingWarnings(optimizedResume);
  const validation_warnings: ValidationWarning[] = [
    ...(Array.isArray(raw.validation_warnings) ? (raw.validation_warnings as ValidationWarning[]) : []),
    ...writingWarnings,
  ];

  if (!input.hasNewEvidence) {
    validation_warnings.unshift({
      severity: 'info',
      code: 'SCORE_UNCHANGED_NO_NEW_EVIDENCE',
      message:
        'Original resume preserved intact. Match score remains at baseline because no additional skills or new metrics were confirmed.',
    });
  }

  const improvement_report = Array.isArray(raw.improvement_report)
    ? (raw.improvement_report as ImprovementReportItem[])
    : [];

  const latex_source = generateLatexSource(optimizedResume, input.template_style);

  return {
    additive_enhancements,
    optimized_resume: optimizedResume,
    optimized_match,
    matched_requirements,
    missing_requirements,
    improvement_report,
    latex_source,
    validation_warnings,
  };
}

export function normalizeConsolidatedPayload(
  raw: Record<string, unknown>,
  templateStyle: TemplateId,
  localWarnings: ValidationWarning[] = [],
  parsedResumeOverride?: ParsedResume
) {
  const initial = normalizeInitialAnalysisPayload(raw, localWarnings, parsedResumeOverride);
  const rawAdd = (raw.additive_enhancements || {}) as Record<string, unknown>;

  const additive_enhancements: AdditiveEnhancements = {
    target_headline:
      typeof rawAdd.target_headline === 'string' && rawAdd.target_headline.trim()
        ? rawAdd.target_headline.trim()
        : initial.parsed_job_description.job_title || initial.parsed_resume.current_title || '',
    summary_mode: 'enhanced',
    enhanced_summary:
      typeof rawAdd.enhanced_summary === 'string' && rawAdd.enhanced_summary.trim()
        ? rawAdd.enhanced_summary.trim()
        : initial.parsed_resume.summary || '',
    summary_addition_note:
      typeof rawAdd.summary_addition_note === 'string' ? rawAdd.summary_addition_note.trim() : '',
    added_skills: [],
    added_bullets: [],
    section_order: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'],
  };

  const { optimizedResume } = assembleFinalResume(initial.parsed_resume, additive_enhancements);
  const improvement_report = Array.isArray(raw.improvement_report)
    ? (raw.improvement_report as ImprovementReportItem[])
    : [];

  const optimized_match: MatchScoreReport = {
    ...initial.original_match,
    confirmed_additional_matches: [],
    rationale: `${initial.original_match.rationale} Original resume content is preserved intact; confirm additional or transferable skills to update the match.`,
  };

  const writingWarnings = scanNaturalWritingWarnings(optimizedResume);
  const latex_source = generateLatexSource(optimizedResume, templateStyle);

  return {
    ...initial,
    additive_enhancements,
    optimized_resume: optimizedResume,
    optimized_match,
    improvement_report,
    latex_source,
    validation_warnings: [...initial.validation_warnings, ...writingWarnings],
  };
}

export function normalizeRegeneratedPayload(
  raw: Record<string, unknown>,
  input: {
    parsed_resume: ParsedResume;
    parsed_job_description: ParsedJobDescription;
    original_match: MatchScoreReport;
    confirmed_skills: CandidateConfirmedSkill[];
    confirmed_transferables: TransferableSkillItem[];
    additional_context: string;
    hasNewEvidence: boolean;
    template_style: TemplateId;
  }
) {
  return normalizeAdditiveEnhancementsPayload(raw, input);
}
