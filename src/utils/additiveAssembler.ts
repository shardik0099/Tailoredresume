import type {
  AdditiveEnhancements,
  CVOriginMetadata,
  OptimizedExperienceItem,
  OptimizedResume,
  OptimizedSkillGroup,
  ParsedResume,
} from '../types/resume.ts';

const DEFAULT_SECTION_ORDER = [
  'summary',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
];

function normalizeText(value: string): string {
  return (value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function preserveOriginalSummaryContent(originalSummary: string, proposedEnhanced: string): string {
  const orig = (originalSummary || '').trim();
  const enhanced = (proposedEnhanced || '').trim();

  if (!orig) {
    return enhanced;
  }
  if (!enhanced) {
    return orig;
  }

  // If the AI already included the verbatim original summary or most of its sentences, keep it
  const normOrig = normalizeText(orig);
  const normEnh = normalizeText(enhanced);
  if (normEnh.includes(normOrig)) {
    return enhanced;
  }

  // Check if all meaningful original clauses exist in the enhanced summary; if not, prepend original summary verbatim
  const origSentences = orig
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  const missingCount = origSentences.filter(
    (s) => !normEnh.includes(normalizeText(s))
  ).length;

  if (missingCount === 0 && enhanced.length >= orig.length) {
    return enhanced;
  }

  // Deterministically keep original summary intact and append additive phrasing
  const additionOnly = enhanced
    .replace(orig, '')
    .trim()
    .replace(/^[-–—:,.\s]+/, '');

  if (!additionOnly) {
    return orig;
  }

  const origEndsWithPunctuation = /[.!?]$/.test(orig);
  return `${orig}${origEndsWithPunctuation ? ' ' : '. '}${additionOnly}`;
}

export function createEmptyAdditions(original: ParsedResume): AdditiveEnhancements {
  return {
    target_headline: original.current_title || '',
    summary_mode: 'original',
    enhanced_summary: original.summary || '',
    summary_addition_note: '',
    added_skills: [],
    added_bullets: [],
    section_order: [...DEFAULT_SECTION_ORDER],
  };
}

export function assembleFinalResume(
  original: ParsedResume,
  additions: AdditiveEnhancements | null
): {
  optimizedResume: OptimizedResume;
  originMeta: CVOriginMetadata;
} {
  const originalSummary = (original.summary || '').trim();
  const useEnhancedSummary =
    Boolean(additions) &&
    additions?.summary_mode === 'enhanced' &&
    Boolean(additions.enhanced_summary?.trim());

  const finalSummary = useEnhancedSummary
    ? preserveOriginalSummaryContent(originalSummary, additions!.enhanced_summary)
    : originalSummary;

  // Preserve EVERY original skill in its category, never deleting or filtering out original skills
  const categoryMap = new Map<string, string[]>();
  const seenSkillsLower = new Set<string>();

  const ensureCategory = (categoryName: string): string => {
    const clean = (categoryName || 'Technical & Core Skills').trim();
    const existingKey = Array.from(categoryMap.keys()).find(
      (k) => k.toLowerCase() === clean.toLowerCase()
    );
    if (existingKey) return existingKey;
    categoryMap.set(clean, []);
    return clean;
  };

  for (const s of original.skills || []) {
    const skillName = (s.skill_name || '').trim();
    if (!skillName) continue;
    const key = skillName.toLowerCase();
    if (seenSkillsLower.has(key)) continue;
    seenSkillsLower.add(key);
    const catKey = ensureCategory(s.skill_category || 'Technical & Core Skills');
    categoryMap.get(catKey)!.push(skillName);
  }

  // Append ONLY approved additive skills
  const addedSkillNames: string[] = [];
  for (const added of additions?.added_skills || []) {
    const skillName = (added.skill_name || '').trim();
    if (!skillName) continue;
    const key = skillName.toLowerCase();
    if (seenSkillsLower.has(key)) continue;
    seenSkillsLower.add(key);
    const catKey = ensureCategory(added.category || 'Additional Verified Skills');
    categoryMap.get(catKey)!.push(skillName);
    addedSkillNames.push(skillName);
  }

  const skill_groups: OptimizedSkillGroup[] = Array.from(categoryMap.entries()).map(
    ([category, skills]) => ({ category, skills })
  );

  // Preserve EVERY original experience entry & EVERY original bullet verbatim; append approved added bullets
  const addedBulletsByExpId: Record<string, number[]> = {};
  const experience: OptimizedExperienceItem[] = (original.experience || []).map((exp) => {
    const originalBullets = (exp.bullets || []).filter((b) => b && b.trim().length > 0);
    const seenBulletsNorm = new Set(originalBullets.map((b) => normalizeText(b)));
    const combinedBullets = [...originalBullets];
    const addedIndices: number[] = [];

    for (const added of additions?.added_bullets || []) {
      if (added.experience_id !== exp.id) continue;
      const text = (added.text || '').trim();
      if (!text) continue;
      const norm = normalizeText(text);
      if (!norm || seenBulletsNorm.has(norm)) continue;
      seenBulletsNorm.add(norm);
      addedIndices.push(combinedBullets.length);
      combinedBullets.push(text);
    }

    if (addedIndices.length > 0) {
      addedBulletsByExpId[exp.id] = addedIndices;
    }

    return {
      id: exp.id,
      company: exp.company,
      title: exp.title,
      location: exp.location,
      start_date: exp.start_date,
      end_date: exp.end_date,
      bullets: combinedBullets,
    };
  });

  // Preserve ALL original projects, education, certifications, and any additional sections verbatim
  const projects = (original.projects || []).map((proj) => ({
    id: proj.id,
    name: proj.name,
    context: proj.role_or_context || '',
    date: proj.date || '',
    bullets: [...(proj.bullets || [])],
  }));

  const education = (original.education || []).map((ed) => ({ ...ed }));
  const certifications = [...(original.certifications || [])];
  const additional_sections = (original.additional_sections || [])
    .filter((sec) => sec.title?.trim() && Array.isArray(sec.items) && sec.items.length > 0)
    .map((sec) => ({
      title: sec.title.trim(),
      items: sec.items.filter((i) => i && i.trim().length > 0),
    }));

  const section_order =
    additions?.section_order && additions.section_order.length > 0
      ? [...additions.section_order]
      : [...DEFAULT_SECTION_ORDER];

  const optimizedResume: OptimizedResume = {
    full_name: original.full_name,
    email: original.email,
    phone: original.phone,
    location: original.location,
    linkedin: original.linkedin,
    portfolio_or_github: original.portfolio_or_github,
    target_headline: additions?.target_headline?.trim() || original.current_title || '',
    professional_summary: finalSummary,
    skill_groups,
    experience,
    projects,
    education,
    certifications,
    additional_sections: additional_sections.length > 0 ? additional_sections : undefined,
    section_order,
  };

  return {
    optimizedResume,
    originMeta: {
      originalSummary,
      isSummaryEnhanced: useEnhancedSummary && finalSummary !== originalSummary,
      addedSkillNames,
      addedBulletsByExpId,
    },
  };
}
