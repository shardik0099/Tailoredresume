import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  AdditiveEnhancements,
  OptimizedResume,
  ParsedResume,
  TemplateId,
} from '../types/resume.ts';
import { assembleFinalResume } from '../utils/additiveAssembler.ts';
import { CVPreviewCard } from './CVPreviewCard.tsx';

interface CVEditorViewProps {
  originalResume: ParsedResume;
  additiveEnhancements: AdditiveEnhancements;
  optimizedResume: OptimizedResume;
  template: TemplateId;
  isRegenerating: boolean;
  onUpdateAdditions: (updated: AdditiveEnhancements) => void;
  onRestoreOriginal: () => void;
  onRegenerate: () => void;
  onContinueToTemplates: () => void;
}

export function CVEditorView({
  originalResume,
  additiveEnhancements,
  optimizedResume,
  template,
  isRegenerating,
  onUpdateAdditions,
  onRestoreOriginal,
  onRegenerate,
  onContinueToTemplates,
}: CVEditorViewProps) {
  const [viewMode, setViewMode] = useState<'compare' | 'edit'>('compare');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Additional Verified Skills');

  const { originMeta } = useMemo(
    () => assembleFinalResume(originalResume, additiveEnhancements),
    [originalResume, additiveEnhancements]
  );

  const updateAdditionsField = <K extends keyof AdditiveEnhancements>(
    key: K,
    value: AdditiveEnhancements[K]
  ) => {
    onUpdateAdditions({ ...additiveEnhancements, [key]: value });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const order =
      additiveEnhancements.section_order && additiveEnhancements.section_order.length > 0
        ? [...additiveEnhancements.section_order]
        : ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const temp = order[index];
    order[index] = order[target];
    order[target] = temp;
    updateAdditionsField('section_order', order);
  };

  const sectionOrder =
    additiveEnhancements.section_order && additiveEnhancements.section_order.length > 0
      ? additiveEnhancements.section_order
      : ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];

  const handleAddSkillAddition = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    const alreadyExists =
      originalResume.skills.some((s) => s.skill_name.toLowerCase() === trimmed.toLowerCase()) ||
      additiveEnhancements.added_skills.some(
        (s) => s.skill_name.toLowerCase() === trimmed.toLowerCase()
      );
    if (alreadyExists) {
      setNewSkillName('');
      return;
    }
    updateAdditionsField('added_skills', [
      ...additiveEnhancements.added_skills,
      {
        id: `add-skill-${Date.now()}`,
        skill_name: trimmed,
        category: newSkillCategory.trim() || 'Additional Verified Skills',
        evidence_source: 'Added by candidate in CV Editor',
      },
    ]);
    setNewSkillName('');
  };

  const hasAnyAdditions =
    originMeta.isSummaryEnhanced ||
    additiveEnhancements.added_skills.length > 0 ||
    additiveEnhancements.added_bullets.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Additive CV Editor & Side-by-Side Comparison
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your original resume remains 100% intact. Edit or remove individual additions below, or restore your original version anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'compare'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Side-by-Side Original vs Enhanced
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'edit'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Edit Additions + Live Preview
            </button>
          </div>

          <button
            type="button"
            disabled={!hasAnyAdditions}
            onClick={onRestoreOriginal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-45"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Original
          </button>

          <button
            type="button"
            disabled={isRegenerating}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {isRegenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Regenerate Additions
          </button>

          <button
            type="button"
            onClick={onContinueToTemplates}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Choose Template
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {viewMode === 'compare' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Original Resume Reference Column */}
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-5">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Preserved Original Source</p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Original Resume ({originalResume.full_name})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
              >
                Manage Additions →
              </button>
            </div>

            {originalResume.summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Original Summary
                </h3>
                <p className="text-[13px] text-slate-700 leading-relaxed">
                  {originalResume.summary}
                </p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Original Skills ({originalResume.skills.length})
              </h3>
              <p className="text-[12.5px] text-slate-700 leading-relaxed">
                {originalResume.skills.map((s) => s.skill_name).join(', ') || 'None listed'}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Original Experience
              </h3>
              <div className="space-y-4">
                {originalResume.experience.map((exp, idx) => (
                  <div key={exp.id || idx}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-slate-900">
                        {exp.title}
                      </span>
                      <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                        {exp.start_date} – {exp.end_date}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-slate-600 italic mb-1">{exp.company}</p>
                    <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-700">
                      {exp.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {originalResume.education.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Original Education
                </h3>
                <ul className="space-y-1 text-[12.5px] text-slate-700">
                  {originalResume.education.map((ed, idx) => (
                    <li key={idx}>
                      <strong>{ed.institution}</strong> — {[ed.degree, ed.field].filter(Boolean).join(' in ')}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {originalResume.certifications.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Original Certifications
                </h3>
                <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-700">
                  {originalResume.certifications.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Enhanced Additive CV Column */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-medium text-[#1E40AF]">
                Enhanced CV ({template.toUpperCase()} Format · Additions Marked)
              </span>
              <span className="text-xs text-slate-500">Exports render cleanly without markers</span>
            </div>
            <CVPreviewCard
              resume={optimizedResume}
              template={template}
              originMeta={originMeta}
              highlightAdditions={true}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Editor Controls (Separate Original Reference vs Editable Additions) */}
          <div className="lg:col-span-6 space-y-5">
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Header & Summary (Additive)
                </h2>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md text-xs">
                  <button
                    type="button"
                    onClick={() => updateAdditionsField('summary_mode', 'enhanced')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      additiveEnhancements.summary_mode === 'enhanced'
                        ? 'bg-white font-medium text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Enhanced
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAdditionsField('summary_mode', 'original')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      additiveEnhancements.summary_mode === 'original'
                        ? 'bg-white font-medium text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Original Only
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Target Headline</span>
                <input
                  type="text"
                  value={additiveEnhancements.target_headline}
                  onChange={(e) => updateAdditionsField('target_headline', e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>

              {originalResume.summary && (
                <div className="p-3 bg-[#FAFAFA] border border-slate-200 rounded-lg">
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 mb-1">
                    <Lock className="w-3 h-3" /> Original Summary (Preserved)
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">{originalResume.summary}</p>
                </div>
              )}

              {additiveEnhancements.summary_mode === 'enhanced' && (
                <label className="block">
                  <span className="text-xs font-medium text-[#1E40AF]">
                    Enhanced Summary (Retains original content + verified additions)
                  </span>
                  <textarea
                    rows={4}
                    value={additiveEnhancements.enhanced_summary}
                    onChange={(e) => updateAdditionsField('enhanced_summary', e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg leading-relaxed"
                  />
                </label>
              )}
            </section>

            {/* Skills: Preserved Original vs Added Verified Skills */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Technical Skills (Original Protected + Verified Additions)
              </h2>

              <div className="p-3 bg-[#FAFAFA] border border-slate-200 rounded-lg">
                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 mb-1">
                  <Lock className="w-3 h-3" /> Original Skills Preserved ({originalResume.skills.length})
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {originalResume.skills.map((s) => s.skill_name).join(', ') || 'None'}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#1E40AF]">
                  Added Verified Skills ({additiveEnhancements.added_skills.length})
                </p>
                {additiveEnhancements.added_skills.length === 0 ? (
                  <p className="text-xs text-slate-500">No additional skills added.</p>
                ) : (
                  additiveEnhancements.added_skills.map((added, idx) => (
                    <div
                      key={added.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 border border-blue-200/80 bg-blue-50/30 rounded-lg"
                    >
                      <input
                        type="text"
                        value={added.skill_name}
                        onChange={(e) => {
                          const next = [...additiveEnhancements.added_skills];
                          next[idx] = { ...next[idx], skill_name: e.target.value };
                          updateAdditionsField('added_skills', next);
                        }}
                        className="flex-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded"
                      />
                      <input
                        type="text"
                        value={added.category}
                        onChange={(e) => {
                          const next = [...additiveEnhancements.added_skills];
                          next[idx] = { ...next[idx], category: e.target.value };
                          updateAdditionsField('added_skills', next);
                        }}
                        className="sm:w-44 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateAdditionsField(
                            'added_skills',
                            additiveEnhancements.added_skills.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label={`Remove added skill ${added.skill_name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer self-end sm:self-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="Add verified skill..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value)}
                    placeholder="Category"
                    className="sm:w-40 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkillAddition}
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1E40AF] border border-blue-200 bg-blue-50/40 hover:bg-blue-50 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Skill
                  </button>
                </div>
              </div>
            </section>

            {/* Experience: Preserved Original Bullets + Editable/Removable Added Bullets */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Experience (Original Bullets Preserved + Added Bullets)
              </h2>
              {originalResume.experience.map((exp, eIdx) => {
                const roleAdditions = additiveEnhancements.added_bullets.filter(
                  (b) => b.experience_id === exp.id
                );
                return (
                  <div
                    key={exp.id || eIdx}
                    className="space-y-2.5 pb-4 border-b border-slate-100 last:border-0"
                  >
                    <div className="text-xs font-semibold text-slate-900">
                      {exp.title} · <span className="text-slate-500 font-normal">{exp.company}</span>
                    </div>

                    {/* Locked Original Bullets */}
                    <div className="space-y-1 pl-2 border-l-2 border-slate-200">
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Lock className="w-3 h-3" /> Original Bullets ({exp.bullets.length})
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                        {exp.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Editable / Removable Added Bullets */}
                    {roleAdditions.map((addedBullet) => (
                      <div key={addedBullet.id} className="flex items-start gap-2 pl-2">
                        <div className="flex-1">
                          <span className="text-[10px] font-medium text-[#1E40AF]">
                            Added Bullet ({addedBullet.evidence_basis})
                          </span>
                          <textarea
                            rows={2}
                            value={addedBullet.text}
                            onChange={(e) => {
                              const nextBullets = additiveEnhancements.added_bullets.map((b) =>
                                b.id === addedBullet.id ? { ...b, text: e.target.value } : b
                              );
                              updateAdditionsField('added_bullets', nextBullets);
                            }}
                            className="mt-0.5 w-full px-2.5 py-1.5 text-xs text-slate-800 border border-blue-200 rounded-lg leading-relaxed"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateAdditionsField(
                              'added_bullets',
                              additiveEnhancements.added_bullets.filter(
                                (b) => b.id !== addedBullet.id
                              )
                            )
                          }
                          aria-label="Remove added bullet"
                          className="p-1.5 mt-5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        updateAdditionsField('added_bullets', [
                          ...additiveEnhancements.added_bullets,
                          {
                            id: `add-bullet-${Date.now()}`,
                            experience_id: exp.id,
                            text: '',
                            evidence_basis: 'Added manually by candidate',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Supporting Bullet
                    </button>
                  </div>
                );
              })}
            </section>

            {/* Section Ordering */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Section Ordering
              </h2>
              <div className="divide-y divide-slate-100">
                {sectionOrder.map((sec, idx) => (
                  <div key={sec} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-medium capitalize text-slate-800">{sec}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        aria-label={`Move ${sec} up`}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sectionOrder.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        aria-label={`Move ${sec} down`}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sticky Live Preview */}
          <div className="lg:col-span-6 lg:sticky lg:top-20">
            <CVPreviewCard
              resume={optimizedResume}
              template={template}
              originMeta={originMeta}
              highlightAdditions={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
