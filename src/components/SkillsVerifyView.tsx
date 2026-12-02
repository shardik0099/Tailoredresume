import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Plus,
  XCircle,
} from 'lucide-react';
import type {
  CandidateConfirmedSkill,
  ConfirmationChoice,
  ParsedExperienceItem,
  SkillEvidenceRecord,
  SuggestedAdditionalSkill,
  TransferableSkillItem,
} from '../types/resume.ts';

interface SkillsVerifyViewProps {
  verifiedSkills: SkillEvidenceRecord[];
  transferableSkills: TransferableSkillItem[];
  suggestedSkills: SuggestedAdditionalSkill[];
  confirmedSkills: CandidateConfirmedSkill[];
  experiences: ParsedExperienceItem[];
  additionalContext: string;
  isGenerating: boolean;
  onToggleTransferable: (index: number, confirmed: boolean) => void;
  onUpdateConfirmedSkill: (skillName: string, update: Partial<CandidateConfirmedSkill> & { choice: ConfirmationChoice }) => void;
  onAddManualSkill: (skillName: string, category: string) => void;
  onChangeAdditionalContext: (val: string) => void;
  onGenerateCV: () => void;
  onViewMatchDashboard: () => void;
}

const CHOICE_OPTIONS: { value: ConfirmationChoice; label: string }[] = [
  { value: 'have_skill', label: 'I have this skill' },
  { value: 'used_in_project', label: 'I have used this skill in a project' },
  { value: 'basic_knowledge', label: 'I have basic knowledge of this skill' },
  { value: 'transferable_experience', label: 'I have transferable experience' },
  { value: 'do_not_have', label: 'I do not have this skill' },
  { value: 'manual_evidence', label: 'I want to add evidence manually' },
];

export function SkillsVerifyView({
  verifiedSkills,
  transferableSkills,
  suggestedSkills,
  confirmedSkills,
  experiences,
  additionalContext,
  isGenerating,
  onToggleTransferable,
  onUpdateConfirmedSkill,
  onAddManualSkill,
  onChangeAdditionalContext,
  onGenerateCV,
  onViewMatchDashboard,
}: SkillsVerifyViewProps) {
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Technical & Domain');

  const getRecordForSuggested = (skillName: string): CandidateConfirmedSkill | undefined =>
    confirmedSkills.find((c) => c.skill_name.toLowerCase() === skillName.toLowerCase());

  const confirmedCount = confirmedSkills.filter((c) => c.can_include_in_cv).length;
  const confirmedTransferablesCount = transferableSkills.filter(
    (t) => t.confirmed_by_candidate && t.classification !== 'Directly demonstrated'
  ).length;
  const hasNewEvidence =
    confirmedCount > 0 || confirmedTransferablesCount > 0 || additionalContext.trim().length > 0;
  const missingCount = confirmedSkills.filter((c) => c.choice === 'do_not_have').length;
  const pendingCount = suggestedSkills.filter((s) => !getRecordForSuggested(s.skill_name)).length;

  const handleAddCustom = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    onAddManualSkill(trimmed, newSkillCategory);
    setNewSkillName('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Transferable & Additional Skills Verification
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Only skills verified in your resume or explicitly confirmed by you below are incorporated into the generated CV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!hasNewEvidence && (
            <button
              type="button"
              onClick={onViewMatchDashboard}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Match Score
            </button>
          )}
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateCV}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Additive Tailored CV...
              </>
            ) : hasNewEvidence ? (
              <>
                Apply Verified Skills & Generate Additive CV
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                Generate Additive Tailored CV
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Clear Distinction Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <p className="text-xs text-slate-500">Verified in Resume</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-emerald-700 mt-1">
            {verifiedSkills.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Candidate-Confirmed Additions</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-[#1E40AF] mt-1">
            {confirmedCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Pending Verification</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-amber-700 mt-1">
            {pendingCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Marked Not Possessed</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-slate-600 mt-1">
            {missingCount}
          </p>
        </div>
      </section>

      {/* Section 1: Verified Baseline Skills */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            01. Verified Skills from Original Resume
          </h2>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          {verifiedSkills.map((s) => s.skill_name).join(' · ') || 'No skills extracted.'}
        </p>
      </section>

      {/* Section 2: Transferable Skills Mapping Engine */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            02. Transferable Skills Mapping ({transferableSkills.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Capabilities inferred from your responsibilities, reporting, leadership, and workflows. Confirm strongly or potentially transferable items before adding them as established skills.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {transferableSkills.map((item, idx) => {
            const isDirect = item.classification === 'Directly demonstrated';
            const isUnsupported = item.classification === 'Not currently supported';
            return (
              <div
                key={`${item.skill_name}-${idx}`}
                className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-sm font-semibold text-slate-900">{item.skill_name}</span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`font-medium ${
                        isDirect
                          ? 'text-emerald-700'
                          : isUnsupported
                            ? 'text-slate-500'
                            : 'text-[#1E40AF]'
                      }`}
                    >
                      {item.classification}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{item.skill_category}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">From your experience:</strong> {item.candidate_source_experience}{' '}
                    <span className="text-slate-400">→</span>{' '}
                    <strong className="text-slate-800">Maps to JD:</strong> {item.target_jd_requirement}
                  </p>
                  <p className="text-xs text-slate-500">{item.explanation}</p>
                </div>

                <div className="shrink-0">
                  {isDirect ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Directly Verified
                    </span>
                  ) : isUnsupported ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <XCircle className="w-4 h-4" /> Excluded (Unsupported)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleTransferable(idx, !item.confirmed_by_candidate)}
                      className={`min-h-[44px] px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        item.confirmed_by_candidate
                          ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {item.confirmed_by_candidate
                        ? 'Confirmed for CV'
                        : 'Confirm Transferable Capability'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Additional Skills You May Have */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            03. Additional Skills You May Have ({suggestedSkills.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Missing or undocumented job requirements. Confirm only what you genuinely possess, and tell us where you used it so we never fabricate past job history.
          </p>
        </div>

        <div className="space-y-6">
          {suggestedSkills.map((skill) => {
            const current = getRecordForSuggested(skill.skill_name);
            const choice = current?.choice || 'pending';
            const isConfirmed =
              choice !== 'pending' && choice !== 'do_not_have';
            const isDeclined = choice === 'do_not_have';

            return (
              <div
                key={skill.skill_name}
                className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 bg-[#FAFAFA]/60"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {skill.skill_name}
                      </h3>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs font-medium text-slate-600">
                        {skill.requirement_priority}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500">
                        {skill.relevance_type === 'directly_relevant'
                          ? 'Directly relevant'
                          : skill.relevance_type === 'implied_by_work'
                            ? 'Implied by experience'
                            : 'Transferable'}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500">
                        Suggested: {skill.suggested_proficiency}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{skill.why_it_matters}</p>
                    <p className="text-xs text-slate-500">
                      <strong className="text-slate-700">Resume observation:</strong>{' '}
                      {skill.evidence_from_resume}
                    </p>
                  </div>

                  <div className="shrink-0 text-xs font-medium">
                    {isConfirmed && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" /> Confirmed for CV
                      </span>
                    )}
                    {isDeclined && (
                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                        <XCircle className="w-4 h-4" /> Excluded (Not possessed)
                      </span>
                    )}
                    {choice === 'pending' && (
                      <span className="inline-flex items-center gap-1.5 text-amber-700">
                        <HelpCircle className="w-4 h-4" /> Confirmation required
                      </span>
                    )}
                  </div>
                </div>

                {/* Mobile-friendly 44px touch target choices */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {CHOICE_OPTIONS.map((opt) => {
                    const selected = choice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateConfirmedSkill(skill.skill_name, {
                            skill_name: skill.skill_name,
                            skill_category: skill.skill_category,
                            evidence_source:
                              current?.evidence_source || `Candidate verified (${opt.label})`,
                            confidence: opt.value === 'do_not_have' ? 0 : 95,
                            choice: opt.value,
                            verification_status:
                              opt.value === 'do_not_have'
                                ? current?.planning_to_learn
                                  ? 'planning_to_learn'
                                  : 'not_possessed'
                                : 'candidate_confirmed',
                            can_include_in_cv: opt.value !== 'do_not_have',
                            proficiency: current?.proficiency || skill.suggested_proficiency,
                            usage_context: current?.usage_context || 'Professional',
                            where_used: current?.where_used || 'Recent projects / independent practice',
                            linked_experience_id: current?.linked_experience_id || '',
                            how_used: current?.how_used || '',
                            recency: current?.recency || 'Within last 12 months',
                          })
                        }
                        className={`min-h-[44px] px-3.5 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? opt.value === 'do_not_have'
                              ? 'bg-slate-800 text-white border-slate-800'
                              : 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Optional Evidence Fields when Confirmed */}
                {isConfirmed && current && (
                  <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">
                        Where did you use it?
                      </span>
                      <select
                        value={current.linked_experience_id || '__other__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const matchedExp = experiences.find((ex) => ex.id === val);
                          onUpdateConfirmedSkill(skill.skill_name, {
                            choice: current.choice,
                            linked_experience_id: val === '__other__' ? '' : val,
                            where_used: matchedExp
                              ? `${matchedExp.title} at ${matchedExp.company}`
                              : 'Independent / Personal / Academic Project',
                          });
                        }}
                        className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="__other__">
                          Recent project / Independent (do not alter old job bullets)
                        </option>
                        {experiences.map((exp) => (
                          <option key={exp.id} value={exp.id}>
                            Used in: {exp.title} ({exp.company})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Proficiency</span>
                      <select
                        value={current.proficiency}
                        onChange={(e) =>
                          onUpdateConfirmedSkill(skill.skill_name, {
                            choice: current.choice,
                            proficiency: e.target.value as 'Beginner' | 'Intermediate' | 'Advanced',
                          })
                        }
                        className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Context</span>
                      <select
                        value={current.usage_context}
                        onChange={(e) =>
                          onUpdateConfirmedSkill(skill.skill_name, {
                            choice: current.choice,
                            usage_context: e.target.value as 'Professional' | 'Academic' | 'Personal',
                          })
                        }
                        className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="Professional">Professional</option>
                        <option value="Academic">Academic</option>
                        <option value="Personal">Personal</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">How recently</span>
                      <input
                        type="text"
                        value={current.recency}
                        onChange={(e) =>
                          onUpdateConfirmedSkill(skill.skill_name, {
                            choice: current.choice,
                            recency: e.target.value,
                          })
                        }
                        placeholder="e.g. Current / 6 months ago"
                        className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </label>

                    <label className="block sm:col-span-2 lg:col-span-4">
                      <span className="text-xs font-medium text-slate-600">
                        How you used it (optional specific evidence — improves bullet grounding)
                      </span>
                      <input
                        type="text"
                        value={current.how_used}
                        onChange={(e) =>
                          onUpdateConfirmedSkill(skill.skill_name, {
                            choice: current.choice,
                            how_used: e.target.value,
                            evidence_source: e.target.value || current.evidence_source,
                          })
                        }
                        placeholder={`Example: Used ${skill.skill_name} to clean weekly tracking exports and verify reporting totals.`}
                        className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </label>
                  </div>
                )}

                {/* Declined Skill: Gap Impact & Learning Path */}
                {isDeclined && (
                  <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-2">
                    <p>
                      <strong className="text-slate-800">Match Score Impact:</strong>{' '}
                      {skill.gap_impact_explanation} This skill will NOT be listed as an established capability.
                    </p>
                    <p className="inline-flex items-start gap-1.5 text-slate-700">
                      <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#1E40AF]" />
                      <span>
                        <strong>Suggested Resource / Project:</strong> {skill.learning_resource_suggestion}
                      </span>
                    </p>
                    <div>
                      <label className="inline-flex items-center gap-2 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={Boolean(current?.planning_to_learn)}
                          onChange={(e) =>
                            onUpdateConfirmedSkill(skill.skill_name, {
                              choice: 'do_not_have',
                              planning_to_learn: e.target.checked,
                              verification_status: e.target.checked
                                ? 'planning_to_learn'
                                : 'not_possessed',
                              can_include_in_cv: false,
                            })
                          }
                          className="rounded border-slate-300"
                        />
                        <span className="font-medium text-slate-700">
                          Track as "Planning to Learn" (excluded from current CV skills; you can confirm later once learned)
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Custom Confirmed Skill */}
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-700 mb-2">
            Have another relevant skill not listed above? Add it directly:
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g. SQL (PostgreSQL), Tableau, JIRA..."
              className="flex-1 min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value)}
              placeholder="Category"
              className="sm:w-48 min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={handleAddCustom}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Verified Skill
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Optional Real Metrics / Additional Context */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
          04. Add Verified Achievements or Real Metrics (Optional)
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          ResumeMatch AI never invents metrics. If you have real numbers, tools, or outcomes you forgot to write in your original resume, list them here so the CV generator can include them accurately.
        </p>
        <textarea
          rows={3}
          value={additionalContext}
          onChange={(e) => onChangeAdditionalContext(e.target.value)}
          placeholder="Example: Reduced weekly reporting prep time from 3 hours to 45 minutes using Excel Power Query; completed Google Data Analytics certificate in October 2025."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
        />
      </section>
    </div>
  );
}
