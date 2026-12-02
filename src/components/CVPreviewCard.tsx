import { Fragment } from 'react';
import type { CVOriginMetadata, OptimizedResume, TemplateId } from '../types/resume.ts';

interface CVPreviewCardProps {
  resume: OptimizedResume;
  template: TemplateId;
  originMeta?: CVOriginMetadata;
  highlightAdditions?: boolean;
}

export function CVPreviewCard({
  resume,
  template,
  originMeta,
  highlightAdditions = false,
}: CVPreviewCardProps) {
  const isModern = template === 'modern';
  const isExecutive = template === 'executive';

  const addedSkillSet = new Set(
    (originMeta?.addedSkillNames || []).map((s) => s.toLowerCase())
  );

  const contactItems = [
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.portfolio_or_github,
  ].filter((v) => v && v.trim().length > 0);

  const headingClass = isModern
    ? 'text-xs font-bold tracking-wider uppercase text-[#1E40AF] border-b border-blue-200 pb-1 mb-2.5'
    : isExecutive
      ? 'text-xs font-bold tracking-[0.14em] uppercase text-slate-900 border-b-2 border-slate-800 pb-1 mb-3'
      : 'text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-300 pb-1 mb-2';

  const renderSection = (key: string) => {
    switch (key) {
      case 'summary':
        if (!resume.professional_summary?.trim()) return null;
        return (
          <section key="summary">
            <h3 className={headingClass}>
              Professional Summary
              {highlightAdditions && originMeta?.isSummaryEnhanced && (
                <span className="ml-2 text-[10px] font-medium normal-case tracking-normal text-[#1E40AF]">
                  · Enhanced (Original preserved)
                </span>
              )}
            </h3>
            <p
              className={`text-[13px] text-slate-800 leading-relaxed ${
                highlightAdditions && originMeta?.isSummaryEnhanced
                  ? 'border-l-2 border-[#1E40AF] pl-3'
                  : ''
              }`}
            >
              {resume.professional_summary}
            </p>
          </section>
        );
      case 'skills': {
        const groups = (resume.skill_groups || []).filter((g) => g.skills.length > 0);
        if (groups.length === 0) return null;
        return (
          <section key="skills">
            <h3 className={headingClass}>Technical & Core Skills</h3>
            <div className="space-y-1 text-[12.5px] text-slate-800">
              {groups.map((group, idx) => (
                <p key={idx} className="leading-snug">
                  <span className="font-semibold text-slate-900">{group.category}: </span>
                  <span>
                    {group.skills.map((skill, sIdx) => {
                      const isAdded =
                        highlightAdditions && addedSkillSet.has(skill.toLowerCase());
                      return (
                        <Fragment key={`${skill}-${sIdx}`}>
                          {sIdx > 0 && ', '}
                          <span
                            className={
                              isAdded ? 'font-semibold text-[#1E40AF]' : undefined
                            }
                          >
                            {skill}
                            {isAdded ? ' (+)' : ''}
                          </span>
                        </Fragment>
                      );
                    })}
                  </span>
                </p>
              ))}
            </div>
          </section>
        );
      }
      case 'experience':
        if (!resume.experience || resume.experience.length === 0) return null;
        return (
          <section key="experience">
            <h3 className={headingClass}>Experience</h3>
            <div className={isExecutive ? 'space-y-4' : 'space-y-3'}>
              {resume.experience.map((exp, idx) => {
                const addedIdxSet = new Set(
                  originMeta?.addedBulletsByExpId?.[exp.id] || []
                );
                return (
                  <div key={exp.id || idx}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-[13.5px] font-semibold text-slate-900">
                        {exp.title}
                      </span>
                      <span className="text-[11.5px] text-slate-600 tabular-nums shrink-0">
                        {[exp.start_date, exp.end_date].filter(Boolean).join(' – ')}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 text-[12.5px] text-slate-600 italic mb-1">
                      <span>{exp.company}</span>
                      {exp.location && <span className="shrink-0">{exp.location}</span>}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800 leading-snug">
                      {(exp.bullets || [])
                        .map((b, originalIdx) => ({ text: b, originalIdx }))
                        .filter((item) => item.text.trim().length > 0)
                        .map((item) => {
                          const isAdded =
                            highlightAdditions && addedIdxSet.has(item.originalIdx);
                          return (
                            <li
                              key={item.originalIdx}
                              className={
                                isAdded
                                  ? 'text-[#1E40AF] font-medium pl-1 border-l-2 border-[#1E40AF]/60 -ml-1'
                                  : undefined
                              }
                            >
                              {isAdded && (
                                <span className="text-[10px] uppercase tracking-wide mr-1.5 text-[#1E40AF]">
                                  [Added]
                                </span>
                              )}
                              {item.text}
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      case 'projects':
        if (!resume.projects || resume.projects.length === 0) return null;
        return (
          <section key="projects">
            <h3 className={headingClass}>Projects</h3>
            <div className="space-y-2.5">
              {resume.projects.map((proj, idx) => (
                <div key={proj.id || idx}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[13px] font-semibold text-slate-900">
                      {proj.name}
                      {proj.context ? (
                        <span className="font-normal italic text-slate-600"> · {proj.context}</span>
                      ) : null}
                    </span>
                    {proj.date && (
                      <span className="text-[11.5px] text-slate-600 tabular-nums shrink-0">
                        {proj.date}
                      </span>
                    )}
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800 leading-snug mt-0.5">
                    {(proj.bullets || [])
                      .filter((b) => b.trim().length > 0)
                      .map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      case 'education':
        if (!resume.education || resume.education.length === 0) return null;
        return (
          <section key="education">
            <h3 className={headingClass}>Education</h3>
            <div className="space-y-2">
              {resume.education.map((ed, idx) => (
                <div key={idx} className="flex items-baseline justify-between gap-4">
                  <div className="text-[12.5px]">
                    <span className="font-semibold text-slate-900">{ed.institution}</span>
                    {(ed.degree || ed.field) && (
                      <span className="text-slate-700">
                        {' '}
                        — {[ed.degree, ed.field].filter(Boolean).join(' in ')}
                      </span>
                    )}
                    {ed.details && <span className="text-slate-500"> · {ed.details}</span>}
                  </div>
                  {ed.graduation_date && (
                    <span className="text-[11.5px] text-slate-600 tabular-nums shrink-0">
                      {ed.graduation_date}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      case 'certifications': {
        const certs = (resume.certifications || []).filter((c) => c.trim().length > 0);
        if (certs.length === 0) return null;
        return (
          <section key="certifications">
            <h3 className={headingClass}>Certifications</h3>
            <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800">
              {certs.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </section>
        );
      }
      default:
        return null;
    }
  };

  const order =
    resume.section_order && resume.section_order.length > 0
      ? resume.section_order
      : ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];

  const extras = (resume.additional_sections || []).filter(
    (sec) => sec.title?.trim() && Array.isArray(sec.items) && sec.items.some((i) => i.trim().length > 0)
  );

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-7 sm:p-9 text-slate-900 print-only-cv">
      <header className={`${isModern ? 'text-left' : 'text-center'} pb-4 mb-5 border-b border-slate-200`}>
        <h2
          className={`font-display font-bold tracking-tight ${
            isModern ? 'text-2xl text-[#1E40AF]' : isExecutive ? 'text-2xl text-slate-900' : 'text-xl text-slate-900'
          }`}
        >
          {resume.full_name || 'Candidate Name'}
        </h2>
        {resume.target_headline && (
          <p className="text-xs font-semibold text-slate-600 mt-1">{resume.target_headline}</p>
        )}
        {contactItems.length > 0 && (
          <p className="text-[11.5px] text-slate-500 mt-1.5 break-words">
            {contactItems.join('  |  ')}
          </p>
        )}
      </header>

      <div className={isExecutive ? 'space-y-5' : 'space-y-4'}>
        {order.map((sec) => renderSection(sec))}
        {extras.map((sec, idx) => (
          <section key={`extra-${idx}`}>
            <h3 className={headingClass}>{sec.title}</h3>
            <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800">
              {sec.items
                .filter((i) => i.trim().length > 0)
                .map((item, iIdx) => (
                  <li key={iIdx}>{item}</li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
