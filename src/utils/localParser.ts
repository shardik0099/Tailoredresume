import type { ParsedEducationItem, ParsedExperienceItem, ParsedResume } from '../types/resume.ts';

export interface LocalPreparseResult {
  condensedResumeText: string;
  condensedJobDescriptionText: string;
  localResumeHint: Partial<ParsedResume>;
  localJdHint: {
    job_title: string;
    company: string;
    boilerplateLinesRemoved: number;
  };
  removedNoiseCount: number;
}

const JD_BOILERPLATE_PATTERNS = [
  /equal opportunity employer/i,
  /without regard to race, color, religion/i,
  /reasonable accommodation/i,
  /401\(k\)|medical, dental, and vision|paid parental leave|unlimited pto/i,
  /all qualified applicants will receive consideration/i,
  /e-verify/i,
  /background check may be required/i,
  /click apply|submit your application today/i,
];

function cleanLines(raw: string): { lines: string[]; removedCount: number } {
  const rawLines = raw.split(/\r?\n/);
  const kept: string[] = [];
  let removedCount = 0;

  for (const line of rawLines) {
    const trimmed = line.replace(/\s+/g, ' ').trim();
    if (!trimmed) continue;
    if (JD_BOILERPLATE_PATTERNS.some((re) => re.test(trimmed))) {
      removedCount++;
      continue;
    }
    kept.push(trimmed);
  }
  return { lines: kept, removedCount };
}

export function extractLocalResumeHint(rawResume: string): Partial<ParsedResume> {
  const { lines } = cleanLines(rawResume);
  const fullText = lines.join('\n');

  const emailMatch = fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = fullText.match(/(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const linkedinMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);

  const firstLine = lines[0] || '';
  const full_name =
    firstLine && !firstLine.includes('@') && firstLine.length <= 60 ? firstLine : '';

  // Simple section splitter for local structural hints
  const experience: ParsedExperienceItem[] = [];
  const education: ParsedEducationItem[] = [];
  let section: 'header' | 'summary' | 'experience' | 'projects' | 'education' | 'skills' = 'header';
  let currentExp: ParsedExperienceItem | null = null;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const upper = line.toUpperCase();
    if (/^(SUMMARY|PROFILE|OBJECTIVE)\b/.test(upper)) {
      section = 'summary';
      continue;
    }
    if (/^(EXPERIENCE|WORK EXPERIENCE|EMPLOYMENT)\b/.test(upper)) {
      section = 'experience';
      continue;
    }
    if (/^(PROJECTS|KEY PROJECTS)\b/.test(upper)) {
      section = 'projects';
      continue;
    }
    if (/^(EDUCATION|ACADEMIC)\b/.test(upper)) {
      section = 'education';
      continue;
    }
    if (/^(SKILLS|TECHNICAL SKILLS|CORE COMPETENCIES)\b/.test(upper)) {
      section = 'skills';
      continue;
    }

    if (section === 'experience') {
      const isBullet = /^[-•*]\s+/.test(line);
      if (!isBullet && (line.includes('—') || line.includes('|') || /\b(19|20)\d{2}\b/.test(line))) {
        if (currentExp) experience.push(currentExp);
        currentExp = {
          id: `exp-${experience.length + 1}`,
          company: '',
          title: line.replace(/\s*\(.*\)\s*$/, '').trim(),
          location: '',
          start_date: '',
          end_date: '',
          bullets: [],
        };
      } else if (isBullet && currentExp) {
        currentExp.bullets.push(line.replace(/^[-•*]\s+/, '').trim());
      }
    } else if (section === 'education' && education.length < 4) {
      education.push({
        institution: line,
        degree: '',
        field: '',
        graduation_date: '',
        details: '',
      });
    }
  }
  if (currentExp) experience.push(currentExp);

  return {
    full_name,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0] : '',
    linkedin: linkedinMatch ? linkedinMatch[0] : '',
    portfolio_or_github: githubMatch ? githubMatch[0] : '',
    experience,
    education,
  };
}

export function extractLocalJobHint(rawJd: string): {
  job_title: string;
  company: string;
  condensedText: string;
  boilerplateLinesRemoved: number;
} {
  const { lines, removedCount } = cleanLines(rawJd);
  const firstLine = lines[0] || '';
  const parts = firstLine.split(/\s*[—–|-]\s*/);

  return {
    job_title: parts[0]?.trim() || '',
    company: parts[1]?.trim() || '',
    condensedText: lines.join('\n'),
    boilerplateLinesRemoved: removedCount,
  };
}

export function preparseDocumentsLocally(
  resumeText: string,
  jobDescriptionText: string
): LocalPreparseResult {
  const resumeCleaned = cleanLines(resumeText);
  const jdHint = extractLocalJobHint(jobDescriptionText);
  const resumeHint = extractLocalResumeHint(resumeText);

  return {
    condensedResumeText: resumeCleaned.lines.join('\n'),
    condensedJobDescriptionText: jdHint.condensedText,
    localResumeHint: resumeHint,
    localJdHint: {
      job_title: jdHint.job_title,
      company: jdHint.company,
      boilerplateLinesRemoved: jdHint.boilerplateLinesRemoved,
    },
    removedNoiseCount: resumeCleaned.removedCount + jdHint.boilerplateLinesRemoved,
  };
}
