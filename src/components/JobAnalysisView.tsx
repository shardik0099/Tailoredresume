import { useState } from 'react';
import { ArrowRight, Check, Minus } from 'lucide-react';
import type { ParsedJobDescription } from '../types/resume.ts';

interface JobAnalysisViewProps {
  jd: ParsedJobDescription;
  onContinue: () => void;
}

type RequirementFilter = 'all' | 'Mandatory' | 'Preferred' | 'Responsibility' | 'Bonus qualification';

export function JobAnalysisView({ jd, onContinue }: JobAnalysisViewProps) {
  const [filter, setFilter] = useState<RequirementFilter>('all');

  const filteredMatrix = (jd.requirements_matrix || []).filter((item) =>
    filter === 'all' ? true : item.classification === filter
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Job Description Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Structured breakdown of mandatory qualifications, preferred tools, and transferable vs. direct technical needs.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Verify Additional & Transferable Skills
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Role Summary Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
          <div>
            <p className="text-xs text-slate-500">Target Role</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{jd.job_title || 'Not specified'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Company</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{jd.company || 'Not specified'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Seniority</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{jd.seniority || 'Mid-Level'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Experience Required</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{jd.required_experience || 'Not specified'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Business Domain</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{jd.business_domain || 'General'}</p>
          </div>
        </div>
      </section>

      {/* Extracted Keyword & Skill Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5 mb-3">
            Mandatory Skills ({jd.mandatory_skills.length})
          </h2>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {jd.mandatory_skills.map((item, i) => (
              <li key={i} className="leading-snug">· {item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5 mb-3">
            Preferred Skills & Tools ({jd.preferred_skills.length + jd.tools_and_technologies.length})
          </h2>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {[...jd.preferred_skills, ...jd.tools_and_technologies].map((item, i) => (
              <li key={i} className="leading-snug">· {item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5 mb-3">
            Priority Keywords & Outcomes
          </h2>
          <p className="text-xs text-slate-500 mb-2">Important Keywords</p>
          <p className="text-sm text-slate-800 leading-relaxed mb-4">
            {jd.important_keywords.join(' · ') || 'None extracted'}
          </p>
          {jd.expected_achievements.length > 0 && (
            <>
              <p className="text-xs text-slate-500 mb-1.5">Expected Achievements</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {jd.expected_achievements.map((ach, i) => (
                  <li key={i}>· {ach}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* Requirements Classification Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Requirements Classification Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Indicates whether each requirement demands direct technical experience or can be met via transferable background.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'Mandatory', 'Preferred', 'Responsibility', 'Bonus qualification'] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Requirement</th>
                <th className="py-2.5 pr-4 font-medium">Priority</th>
                <th className="py-2.5 pr-4 font-medium">Path</th>
                <th className="py-2.5 font-medium">Original Resume Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMatrix.map((req, idx) => {
                const isMatched = Boolean(req.matched_by && req.matched_by.trim().length > 0);
                return (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4 text-slate-900 font-medium">{req.requirement}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                      {req.classification}
                    </td>
                    <td className="py-3 pr-4 text-xs whitespace-nowrap">
                      {req.experience_type === 'transferable_possible' ? (
                        <span className="text-[#1E40AF] font-medium">Transferable Possible</span>
                      ) : (
                        <span className="text-slate-700">Direct Technical</span>
                      )}
                    </td>
                    <td className="py-3 text-xs">
                      {isMatched ? (
                        <span className="inline-flex items-start gap-1.5 text-emerald-700">
                          <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span>{req.matched_by}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-700">
                          <Minus className="w-3.5 h-3.5 shrink-0" />
                          <span>Gap — verify skill or transferable proof next</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
