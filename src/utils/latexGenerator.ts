import type { OptimizedResume, TemplateId } from '../types/resume.ts';

function escapeLatex(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function buildContactLine(resume: OptimizedResume): string {
  const parts: string[] = [];
  if (resume.location) parts.push(escapeLatex(resume.location));
  if (resume.phone) parts.push(escapeLatex(resume.phone));
  if (resume.email) {
    const safeEmail = resume.email.trim();
    parts.push(`\\href{mailto:${escapeLatex(safeEmail)}}{${escapeLatex(safeEmail)}}`);
  }
  if (resume.linkedin) {
    const raw = resume.linkedin.trim();
    const url = raw.startsWith('http') ? raw : `https://${raw}`;
    parts.push(`\\href{${escapeLatex(url)}}{${escapeLatex(raw.replace(/^https?:\/\//, ''))}}`);
  }
  if (resume.portfolio_or_github) {
    const raw = resume.portfolio_or_github.trim();
    const url = raw.startsWith('http') ? raw : `https://${raw}`;
    parts.push(`\\href{${escapeLatex(url)}}{${escapeLatex(raw.replace(/^https?:\/\//, ''))}}`);
  }
  return parts.join(' \\textbar{} ');
}

export function generateLatexSource(
  resume: OptimizedResume,
  template: TemplateId = 'faang'
): string {
  const accentColor =
    template === 'faang' ? '0F172A' : template === 'modern' ? '1E40AF' : '1E293B';

  const sectionSpacing = template === 'executive' ? '6pt' : '4pt';
  const bodySize = template === 'executive' ? '10.5pt' : '10pt';

  const preamble = `% ResumeMatch AI — Generated Compilable LaTeX Source (${template.toUpperCase()} Template)
\\documentclass[letterpaper,${bodySize === '10.5pt' ? '11pt' : '10pt'}]{article}

\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{xcolor}
\\usepackage{tabularx}
\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage{lmodern}

\\definecolor{AccentInk}{HTML}{${accentColor}}
\\definecolor{MutedInk}{HTML}{475569}

\\pagestyle{empty}
\\addtolength{\\oddsidemargin}{-0.55in}
\\addtolength{\\evensidemargin}{-0.55in}
\\addtolength{\\textwidth}{1.1in}
\\addtolength{\\topmargin}{-0.6in}
\\addtolength{\\textheight}{1.2in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-${sectionSpacing}}\\scshape\\raggedright\\large\\bfseries\\color{AccentInk}
}{}{0em}{}[\\color{AccentInk}\\titlerule\\vspace{-4pt}]

\\newcommand{\\resumeItem}[1]{
  \\item\\small{#1\\vspace{-2pt}}
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-1pt}\\item
    \\begin{tabular*}{0.99\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & \\small\\color{MutedInk}#2 \\\\
      \\textit{\\small #3} & \\textit{\\small\\color{MutedInk} #4} \\\\
    \\end{tabular*}\\vspace{-5pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
  \\item
    \\begin{tabular*}{0.99\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small\\textbf{#1} & \\small\\color{MutedInk}#2 \\\\
    \\end{tabular*}\\vspace{-5pt}
}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.0in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}[leftmargin=0.16in]}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-4pt}}

\\begin{document}
`;

  const headerAlignment = template === 'modern' ? 'flushleft' : 'center';
  const header = `\\begin{${headerAlignment}}
  {\\Huge\\bfseries\\color{AccentInk} ${escapeLatex(resume.full_name || 'Candidate Name')}} \\\\ \\vspace{3pt}
  ${
    resume.target_headline
      ? `{\\small\\bfseries\\color{MutedInk} ${escapeLatex(resume.target_headline)}} \\\\ \\vspace{2pt}\n  `
      : ''
  }{\\small ${buildContactLine(resume)}}
\\end{${headerAlignment}}
\\vspace{2pt}
`;

  const renderSummary = () => {
    if (!resume.professional_summary?.trim()) return '';
    return `\\section{Professional Summary}
\\small ${escapeLatex(resume.professional_summary.trim())}
\\vspace{4pt}
`;
  };

  const renderSkills = () => {
    const validGroups = (resume.skill_groups || []).filter((g) => g.skills && g.skills.length > 0);
    if (validGroups.length === 0) return '';
    const lines = validGroups
      .map(
        (g) =>
          `\\textbf{${escapeLatex(g.category)}: }${g.skills.map((s) => escapeLatex(s)).join(', ')}`
      )
      .join(' \\\\\n  ');
    return `\\section{Technical \\& Core Skills}
\\begin{itemize}[leftmargin=0.0in, label={}]
  \\small{\\item{
  ${lines}
  }}
\\end{itemize}
\\vspace{-2pt}
`;
  };

  const renderExperience = () => {
    const exp = resume.experience || [];
    if (exp.length === 0) return '';
    const items = exp
      .map((item) => {
        const dateRange = [item.start_date, item.end_date].filter(Boolean).join(' -- ');
        const bullets = (item.bullets || [])
          .filter((b) => b.trim().length > 0)
          .map((b) => `      \\resumeItem{${escapeLatex(b.trim())}}`)
          .join('\n');
        return `  \\resumeSubheading
    {${escapeLatex(item.title)}}{${escapeLatex(dateRange)}}
    {${escapeLatex(item.company)}}{${escapeLatex(item.location)}}
    \\resumeItemListStart
${bullets}
    \\resumeItemListEnd`;
      })
      .join('\n');

    return `\\section{Experience}
\\resumeSubHeadingListStart
${items}
\\resumeSubHeadingListEnd
`;
  };

  const renderProjects = () => {
    const projects = resume.projects || [];
    if (projects.length === 0) return '';
    const items = projects
      .map((proj) => {
        const headingLeft = proj.context
          ? `${escapeLatex(proj.name)} \\textbar{} \\emph{${escapeLatex(proj.context)}}`
          : escapeLatex(proj.name);
        const bullets = (proj.bullets || [])
          .filter((b) => b.trim().length > 0)
          .map((b) => `      \\resumeItem{${escapeLatex(b.trim())}}`)
          .join('\n');
        return `  \\resumeProjectHeading
    {${headingLeft}}{${escapeLatex(proj.date)}}
    \\resumeItemListStart
${bullets}
    \\resumeItemListEnd`;
      })
      .join('\n');

    return `\\section{Projects}
\\resumeSubHeadingListStart
${items}
\\resumeSubHeadingListEnd
`;
  };

  const renderEducation = () => {
    const edu = resume.education || [];
    if (edu.length === 0) return '';
    const items = edu
      .map((ed) => {
        const degreeLine = [ed.degree, ed.field].filter(Boolean).join(' in ');
        return `  \\resumeSubheading
    {${escapeLatex(ed.institution)}}{${escapeLatex(ed.graduation_date)}}
    {${escapeLatex(degreeLine)}}{${escapeLatex(ed.details)}}`;
      })
      .join('\n');
    return `\\section{Education}
\\resumeSubHeadingListStart
${items}
\\resumeSubHeadingListEnd
`;
  };

  const renderCertifications = () => {
    const certs = (resume.certifications || []).filter((c) => c.trim().length > 0);
    if (certs.length === 0) return '';
    const items = certs.map((c) => `  \\resumeItem{${escapeLatex(c.trim())}}`).join('\n');
    return `\\section{Certifications}
\\begin{itemize}[leftmargin=0.16in]
${items}
\\end{itemize}
`;
  };

  const renderAdditionalSections = () => {
    const extras = (resume.additional_sections || []).filter(
      (sec) => sec.title?.trim() && Array.isArray(sec.items) && sec.items.some((i) => i.trim().length > 0)
    );
    if (extras.length === 0) return '';
    return extras
      .map((sec) => {
        const items = sec.items
          .filter((i) => i.trim().length > 0)
          .map((i) => `  \\resumeItem{${escapeLatex(i.trim())}}`)
          .join('\n');
        return `\\section{${escapeLatex(sec.title.trim())}}
\\begin{itemize}[leftmargin=0.16in]
${items}
\\end{itemize}
`;
      })
      .join('\n');
  };

  const defaultOrder = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];
  const order =
    resume.section_order && resume.section_order.length > 0 ? resume.section_order : defaultOrder;

  const sectionMap: Record<string, () => string> = {
    summary: renderSummary,
    skills: renderSkills,
    experience: renderExperience,
    projects: renderProjects,
    education: renderEducation,
    certifications: renderCertifications,
  };

  const bodySections = [
    ...order.map((key) => (sectionMap[key] ? sectionMap[key]() : '')),
    renderAdditionalSections(),
  ]
    .filter(Boolean)
    .join('\n');

  return `${preamble}\n${header}\n${bodySections}\n\\end{document}\n`;
}
