import { AlertTriangle, ArrowRight, Check, Info, Loader2, Minus } from 'lucide-react';
import type {
  AIUsageSummary,
  ImprovementReportItem,
  MatchScoreReport,
  ParsedResume,
  TransferableSkillItem,
  ValidationWarning,
} from '../types/resume.ts';

interface MatchDashboardViewProps {
  parsedResume: ParsedResume;
  originalMatch: MatchScoreReport;
  optimizedMatch: MatchScoreReport | null;
  transferableSkills: TransferableSkillItem[];
  improvementReport: ImprovementReportItem[];
  validationWarnings: ValidationWarning[];
  missingRequirements: {
    requirement: string;
    priority: string;
    impact_on_score: string;
    learning_suggestion: string;
    status: string;
  }[];
  aiUsage?: AIUsageSummary;
  isEnhancing: boolean;
  onVerifySkills: () => void;
  onGenerateAdditiveNow: () => void;
  onContinueToEditor: () => void;
}

const RUBRIC_ROWS: {
  key: keyof MatchScoreReport['breakdown'];
  label: string;
  max: number;
}[] = [
  { key: 'required_skills', label: 'Required Skills Alignment', max: 30 },
  { key: 'relevant_experience', label: 'Relevant Experience & Responsibilities', max: 25 },
  { key: 'keyword_coverage', label: 'Technical & Domain Keyword Coverage', max: 20 },
  { key: 'qualifications_certifications', label: 'Qualifications & Certifications', max: 15 },
  { key: 'title_seniority_alignment', label: 'Job Title & Seniority Alignment', max: 10 },
];

export function MatchDashboardView({
  parsedResume,
  originalMatch,
  optimizedMatch,
  transferableSkills,
  improvementReport,
  validationWarnings,
  missingRequirements,
  aiUsage,
  isEnhancing,
  onVerifySkills,
  onGenerateAdditiveNow,
  onContinueToEditor,
}: MatchDashboardViewProps) {
  const activeMatch = optimizedMatch || originalMatch;
  const hasEnhanced = Boolean(optimizedMatch);
  const delta = optimizedMatch ? optimizedMatch.total_score - originalMatch.total_score : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {hasEnhanced
              ? 'Match Score & Additive Tailoring Report'
              : 'Immediate Original Match Score'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeMatch.is_estimated_notice}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!hasEnhanced ? (
            <>
              <button
                type="button"
                disabled={isEnhancing}
                onClick={onGenerateAdditiveNow}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isEnhancing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Additive Summary...
                  </>
                ) : (
                  'Quick Additive Summary'
                )}
              </button>
              <button
                type="button"
                onClick={onVerifySkills}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Verify Additional & Transferable Skills
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onVerifySkills}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Adjust Verified Skills
              </button>
              <button
                type="button"
                onClick={onContinueToEditor}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Side-by-Side Editor
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Top KPI Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div>
          <p className="text-xs text-slate-500">Original Match Score</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-slate-900 mt-1">
            {originalMatch.total_score}
            <span className="text-base font-normal text-slate-400">/100</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {hasEnhanced ? 'Enhanced Match Score' : 'Tailored CV Status'}
          </p>
          {hasEnhanced && optimizedMatch ? (
            <p className="font-mono text-3xl font-bold tabular-nums text-[#1E40AF] mt-1">
              {optimizedMatch.total_score}
              <span className="text-base font-normal text-slate-400">/100</span>
            </p>
          ) : (
            <p className="text-sm font-semibold text-slate-700 mt-2">
              Ready for skill verification
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {hasEnhanced ? 'Verified Improvement' : 'Transferable Capabilities'}
          </p>
          {hasEnhanced ? (
            <p
              className={`font-mono text-3xl font-bold tabular-nums mt-1 ${
                delta > 0 ? 'text-emerald-700' : 'text-slate-600'
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
              <span className="text-base font-normal text-slate-400"> pts</span>
            </p>
          ) : (
            <p className="font-mono text-3xl font-bold tabular-nums text-[#1E40AF] mt-1">
              {transferableSkills.length}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-slate-500">Remaining Gaps</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-amber-700 mt-1">
            {activeMatch.remaining_gaps.length}
          </p>
        </div>
      </section>

      {/* Validation & Integrity Notices */}
      {validationWarnings.length > 0 && (
        <section className="space-y-2">
          {validationWarnings.map((w, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${
                w.severity === 'warning'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {w.severity === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-[#1E40AF] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium">
                  {w.location ? `${w.location}: ` : ''}
                  {w.message}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Weighted 5-Part Scoring Breakdown Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            100-Point Scoring Rubric Breakdown
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{activeMatch.rationale}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Scoring Dimension</th>
                <th className="py-2.5 pr-4 font-medium text-right">Weight</th>
                <th className="py-2.5 pr-4 font-medium text-right">Original</th>
                {hasEnhanced && (
                  <>
                    <th className="py-2.5 pr-4 font-medium text-right">Enhanced</th>
                    <th className="py-2.5 font-medium text-right">Delta</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RUBRIC_ROWS.map((row) => {
                const orig = originalMatch.breakdown[row.key];
                const opt = optimizedMatch ? optimizedMatch.breakdown[row.key] : orig;
                const diff = opt - orig;
                return (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.label}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-500">
                      {row.max}%
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {orig} / {row.max}
                    </td>
                    {hasEnhanced && (
                      <>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold text-[#1E40AF]">
                          {opt} / {row.max}
                        </td>
                        <td
                          className={`py-3 text-right font-mono tabular-nums ${
                            diff > 0 ? 'text-emerald-700 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {aiUsage && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              Provider: <strong className="text-slate-700 uppercase">{aiUsage.provider}</strong> ·{' '}
              <span className="font-mono">{aiUsage.model}</span>
            </span>
            <span className="font-mono tabular-nums">
              {aiUsage.prompt_tokens.toLocaleString()} prompt +{' '}
              {aiUsage.completion_tokens.toLocaleString()} output ={' '}
              {aiUsage.total_tokens.toLocaleString()} tokens
              {aiUsage.estimated_daily_capacity > 0
                ? ` (~${aiUsage.estimated_daily_capacity} jobs/day at 200k TPD)`
                : ''}
            </span>
          </div>
        )}
      </section>

      {/* Match Categorization Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            Matched Skills & Relevant Experience
          </h2>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">Direct Skill Matches</p>
            <ul className="space-y-1 text-sm text-slate-800">
              {activeMatch.direct_skill_matches.length > 0 ? (
                activeMatch.direct_skill_matches.map((s, i) => (
                  <li key={i} className="inline-flex items-start gap-2 w-full">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500 text-xs">None recorded.</li>
              )}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Relevant Roles Preserved ({parsedResume.experience.length})
            </p>
            <ul className="space-y-1 text-xs text-slate-700">
              {parsedResume.experience.map((exp, i) => (
                <li key={exp.id || i}>
                  <strong className="text-slate-900">{exp.title}</strong> · {exp.company} (
                  {exp.start_date} – {exp.end_date})
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Transferable Skill Matches
            </p>
            <ul className="space-y-1 text-sm text-slate-800">
              {activeMatch.transferable_skill_matches.length > 0 ? (
                activeMatch.transferable_skill_matches.map((s, i) => (
                  <li key={i} className="inline-flex items-start gap-2 w-full">
                    <Check className="w-4 h-4 text-[#1E40AF] shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500 text-xs">None recorded yet.</li>
              )}
            </ul>
          </div>

          {hasEnhanced && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-1.5">
                Candidate-Confirmed Additional Skills
              </p>
              <ul className="space-y-1 text-sm text-slate-800">
                {activeMatch.confirmed_additional_matches.length > 0 ? (
                  activeMatch.confirmed_additional_matches.map((s, i) => (
                    <li key={i} className="inline-flex items-start gap-2 w-full">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 text-xs">No additional skills confirmed.</li>
                )}
              </ul>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            Missing Requirements & Improvement Log
          </h2>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Unmatched Requirements (Excluded Unless Verified)
            </p>
            {missingRequirements.length > 0 ? (
              <ul className="space-y-2.5 text-sm">
                {missingRequirements.map((gap, i) => (
                  <li key={i} className="text-slate-700">
                    <div className="flex items-start gap-2">
                      <Minus className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium text-slate-900">{gap.requirement}</span>
                        <span className="text-xs text-slate-500 ml-1.5">· {gap.priority}</span>
                        <p className="text-xs text-slate-500 mt-0.5">{gap.learning_suggestion}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : activeMatch.remaining_gaps.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-slate-700">
                {activeMatch.remaining_gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Minus className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-700">All identified requirements are addressed.</p>
            )}
          </div>

          {improvementReport.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Additive Enhancements Applied (Original Content Preserved)
              </p>
              <ul className="space-y-2 text-xs text-slate-600">
                {improvementReport.map((item, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{item.area}:</strong> {item.change_summary}{' '}
                    <span className="text-slate-500">({item.evidence_basis})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
