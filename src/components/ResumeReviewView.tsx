import { ArrowRight, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { ParsedResume } from '../types/resume.ts';

interface ResumeReviewViewProps {
  parsedResume: ParsedResume;
  isReanalyzing: boolean;
  onUpdateParsedResume: (updated: ParsedResume) => void;
  onReanalyzeWithEdits: () => void;
  onContinue: () => void;
}

export function ResumeReviewView({
  parsedResume,
  isReanalyzing,
  onUpdateParsedResume,
  onReanalyzeWithEdits,
  onContinue,
}: ResumeReviewViewProps) {
  const updateField = <K extends keyof ParsedResume>(key: K, value: ParsedResume[K]) => {
    onUpdateParsedResume({ ...parsedResume, [key]: value });
  };

  const updateExperienceBullet = (expIdx: number, bulletIdx: number, value: string) => {
    const next = [...parsedResume.experience];
    const bullets = [...next[expIdx].bullets];
    bullets[bulletIdx] = value;
    next[expIdx] = { ...next[expIdx], bullets };
    updateField('experience', next);
  };

  const addExperienceBullet = (expIdx: number) => {
    const next = [...parsedResume.experience];
    next[expIdx] = { ...next[expIdx], bullets: [...next[expIdx].bullets, ''] };
    updateField('experience', next);
  };

  const removeExperienceBullet = (expIdx: number, bulletIdx: number) => {
    const next = [...parsedResume.experience];
    next[expIdx] = {
      ...next[expIdx],
      bullets: next[expIdx].bullets.filter((_, i) => i !== bulletIdx),
    };
    updateField('experience', next);
  };

  const removeSkill = (idx: number) => {
    updateField(
      'skills',
      parsedResume.skills.filter((_, i) => i !== idx)
    );
  };

  const addVerifiedSkill = () => {
    updateField('skills', [
      ...parsedResume.skills,
      {
        skill_name: 'New Skill',
        evidence_source: 'Added by candidate during resume review',
        confidence: 100,
        skill_category: 'General',
        verification_status: 'verified_from_resume',
        can_include_in_cv: true,
      },
    ]);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Parsed Resume Review
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify extracted dates, job titles, and facts. Correct anything that looks inaccurate before tailoring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isReanalyzing}
            onClick={onReanalyzeWithEdits}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isReanalyzing ? 'animate-spin' : ''}`} />
            {isReanalyzing ? 'Recalculating...' : 'Re-run Match with Edits'}
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Job Analysis
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Candidate Identity & Contact */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Candidate Profile & Seniority
          </h2>
          <span className="text-xs text-slate-500">
            Detected Seniority: <strong className="text-slate-800">{parsedResume.estimated_seniority || 'Not specified'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Full Name</span>
            <input
              type="text"
              value={parsedResume.full_name}
              onChange={(e) => updateField('full_name', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Current / Most Recent Title</span>
            <input
              type="text"
              value={parsedResume.current_title}
              onChange={(e) => updateField('current_title', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Location</span>
            <input
              type="text"
              value={parsedResume.location}
              onChange={(e) => updateField('location', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Email</span>
            <input
              type="email"
              value={parsedResume.email}
              onChange={(e) => updateField('email', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Phone</span>
            <input
              type="text"
              value={parsedResume.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">LinkedIn / Portfolio</span>
            <input
              type="text"
              value={parsedResume.linkedin || parsedResume.portfolio_or_github}
              onChange={(e) => updateField('linkedin', e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-600">Original Summary</span>
          <textarea
            rows={3}
            value={parsedResume.summary}
            onChange={(e) => updateField('summary', e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          />
        </label>
      </section>

      {/* Extracted Verified Skills Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Skills Directly Observed in Resume ({parsedResume.skills.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified baseline skills with explicit evidence sources.
            </p>
          </div>
          <button
            type="button"
            onClick={addVerifiedSkill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4 font-medium">Skill</th>
                <th className="py-2 pr-4 font-medium">Category</th>
                <th className="py-2 pr-4 font-medium">Evidence Source</th>
                <th className="py-2 pr-4 font-medium text-right">Confidence</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parsedResume.skills.map((skill, idx) => (
                <tr key={`${skill.skill_name}-${idx}`} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-4">
                    <input
                      type="text"
                      value={skill.skill_name}
                      onChange={(e) => {
                        const next = [...parsedResume.skills];
                        next[idx] = { ...next[idx], skill_name: e.target.value };
                        updateField('skills', next);
                      }}
                      className="w-full px-2 py-1 text-sm font-medium text-slate-900 border border-transparent hover:border-slate-200 focus:border-slate-300 rounded bg-transparent focus:bg-white focus:outline-none"
                    />
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 whitespace-nowrap">
                    {skill.skill_category}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">{skill.evidence_source}</td>
                  <td className="py-2.5 pr-4 text-xs font-mono tabular-nums text-right text-slate-700">
                    {Math.round(skill.confidence)}%
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeSkill(idx)}
                      aria-label={`Remove ${skill.skill_name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Experience Timeline */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Work Experience ({parsedResume.experience.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Titles, employers, and dates remain factually locked during optimization.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {parsedResume.experience.map((exp, expIdx) => (
            <div key={exp.id || expIdx} className="py-5 first:pt-0 last:pb-0 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={exp.title}
                  onChange={(e) => {
                    const next = [...parsedResume.experience];
                    next[expIdx] = { ...next[expIdx], title: e.target.value };
                    updateField('experience', next);
                  }}
                  aria-label="Job Title"
                  className="sm:col-span-2 px-3 py-1.5 text-sm font-semibold text-slate-900 border border-slate-200 rounded-lg"
                />
                <input
                  type="text"
                  value={exp.company}
                  onChange={(e) => {
                    const next = [...parsedResume.experience];
                    next[expIdx] = { ...next[expIdx], company: e.target.value };
                    updateField('experience', next);
                  }}
                  aria-label="Company"
                  className="px-3 py-1.5 text-sm text-slate-700 border border-slate-200 rounded-lg"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={exp.start_date}
                    onChange={(e) => {
                      const next = [...parsedResume.experience];
                      next[expIdx] = { ...next[expIdx], start_date: e.target.value };
                      updateField('experience', next);
                    }}
                    aria-label="Start date"
                    className="w-1/2 px-2.5 py-1.5 text-xs font-mono text-slate-700 border border-slate-200 rounded-lg"
                  />
                  <span className="text-slate-400">–</span>
                  <input
                    type="text"
                    value={exp.end_date}
                    onChange={(e) => {
                      const next = [...parsedResume.experience];
                      next[expIdx] = { ...next[expIdx], end_date: e.target.value };
                      updateField('experience', next);
                    }}
                    aria-label="End date"
                    className="w-1/2 px-2.5 py-1.5 text-xs font-mono text-slate-700 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2 pl-2">
                {exp.bullets.map((bullet, bIdx) => (
                  <div key={bIdx} className="flex items-start gap-2">
                    <span className="text-slate-400 mt-2 text-xs">•</span>
                    <textarea
                      rows={2}
                      value={bullet}
                      onChange={(e) => updateExperienceBullet(expIdx, bIdx, e.target.value)}
                      className="flex-1 px-3 py-1.5 text-sm text-slate-700 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                    />
                    <button
                      type="button"
                      onClick={() => removeExperienceBullet(expIdx, bIdx)}
                      aria-label="Remove bullet"
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addExperienceBullet(expIdx)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline pl-4 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Bullet Point
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education & Certifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            Education ({parsedResume.education.length})
          </h2>
          {parsedResume.education.length === 0 ? (
            <p className="text-sm text-slate-500">No education entries detected.</p>
          ) : (
            <div className="space-y-3">
              {parsedResume.education.map((ed, idx) => (
                <div key={idx} className="text-sm">
                  <p className="font-semibold text-slate-900">{ed.institution}</p>
                  <p className="text-slate-600">
                    {[ed.degree, ed.field].filter(Boolean).join(' in ')}
                    {ed.graduation_date ? ` · ${ed.graduation_date}` : ''}
                  </p>
                  {ed.details && <p className="text-xs text-slate-500 mt-0.5">{ed.details}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            Certifications ({parsedResume.certifications.length})
          </h2>
          {parsedResume.certifications.length === 0 ? (
            <p className="text-sm text-slate-500">
              No existing certifications detected. Certifications are only added when genuinely held.
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
              {parsedResume.certifications.map((cert, idx) => (
                <li key={idx}>{cert}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
