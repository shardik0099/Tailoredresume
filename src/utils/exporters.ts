import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TabStopPosition,
  TabStopType,
  TextRun,
} from 'docx';
import { jsPDF } from 'jspdf';
import type { OptimizedResume, ResumeMatchFullPayload, TemplateId } from '../types/resume.ts';
import { generateLatexSource } from './latexGenerator.ts';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFileSlug(name: string): string {
  const cleaned = (name || 'candidate')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'candidate';
}

export function exportLatexFile(resume: OptimizedResume, template: TemplateId) {
  const source = generateLatexSource(resume, template);
  const blob = new Blob([source], { type: 'application/x-tex;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileSlug(resume.full_name)}-cv-${template}.tex`);
}

export function exportJsonReport(payload: ResumeMatchFullPayload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const slug = sanitizeFileSlug(payload.optimized_resume?.full_name || payload.parsed_resume.full_name);
  triggerDownload(blob, `${slug}-resumematch-report.json`);
}

export function exportPdfFile(resume: OptimizedResume, template: TemplateId) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 46;
  const contentWidth = pageWidth - marginX * 2;
  let y = 46;

  const accentRgb: [number, number, number] =
    template === 'modern' ? [30, 64, 175] : [15, 23, 42];
  const mutedRgb: [number, number, number] = [71, 85, 105];
  const bodyRgb: [number, number, number] = [15, 23, 42];
  const lineRgb: [number, number, number] =
    template === 'modern' ? [191, 219, 254] : [203, 213, 225];

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 46;
    }
  };

  // Header
  const alignCenter = template !== 'modern';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...accentRgb);
  doc.text(resume.full_name || 'Candidate Name', alignCenter ? pageWidth / 2 : marginX, y, {
    align: alignCenter ? 'center' : 'left',
  });
  y += 16;

  if (resume.target_headline) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...mutedRgb);
    doc.text(resume.target_headline, alignCenter ? pageWidth / 2 : marginX, y, {
      align: alignCenter ? 'center' : 'left',
    });
    y += 13;
  }

  const contacts = [
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.portfolio_or_github,
  ]
    .filter((v) => v && v.trim().length > 0)
    .join('  |  ');

  if (contacts) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...mutedRgb);
    const wrappedContacts = doc.splitTextToSize(contacts, contentWidth);
    doc.text(wrappedContacts, alignCenter ? pageWidth / 2 : marginX, y, {
      align: alignCenter ? 'center' : 'left',
    });
    y += wrappedContacts.length * 11 + 6;
  }

  const addSectionHeader = (title: string) => {
    ensureSpace(26);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...accentRgb);
    doc.text(title.toUpperCase(), marginX, y);
    y += 4;
    doc.setDrawColor(...lineRgb);
    doc.setLineWidth(0.8);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 12;
  };

  const renderSummary = () => {
    if (!resume.professional_summary?.trim()) return;
    addSectionHeader('Professional Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...bodyRgb);
    const lines = doc.splitTextToSize(resume.professional_summary.trim(), contentWidth);
    ensureSpace(lines.length * 12 + 4);
    doc.text(lines, marginX, y);
    y += lines.length * 12 + 4;
  };

  const renderSkills = () => {
    const groups = (resume.skill_groups || []).filter((g) => g.skills.length > 0);
    if (groups.length === 0) return;
    addSectionHeader('Technical & Core Skills');
    for (const group of groups) {
      const prefix = `${group.category}: `;
      const fullLine = `${prefix}${group.skills.join(', ')}`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      const lines = doc.splitTextToSize(fullLine, contentWidth);
      ensureSpace(lines.length * 12 + 2);

      // Bold category prefix on first line
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...bodyRgb);
      doc.text(prefix, marginX, y);
      const prefixWidth = doc.getTextWidth(prefix);

      const remainingFirstLine = lines[0].slice(prefix.length);
      doc.setFont('helvetica', 'normal');
      doc.text(remainingFirstLine, marginX + prefixWidth, y);
      y += 12;

      for (let i = 1; i < lines.length; i++) {
        doc.text(lines[i], marginX, y);
        y += 12;
      }
      y += 2;
    }
  };

  const renderExperience = () => {
    if (!resume.experience || resume.experience.length === 0) return;
    addSectionHeader('Experience');
    for (const item of resume.experience) {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...bodyRgb);
      doc.text(item.title, marginX, y);

      const dateStr = [item.start_date, item.end_date].filter(Boolean).join(' – ');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...mutedRgb);
      doc.text(dateStr, pageWidth - marginX, y, { align: 'right' });
      y += 12;

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.3);
      doc.setTextColor(...mutedRgb);
      doc.text(item.company, marginX, y);
      if (item.location) {
        doc.text(item.location, pageWidth - marginX, y, { align: 'right' });
      }
      y += 13;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      doc.setTextColor(...bodyRgb);
      for (const bullet of item.bullets || []) {
        if (!bullet.trim()) continue;
        const wrapped = doc.splitTextToSize(bullet.trim(), contentWidth - 14);
        ensureSpace(wrapped.length * 12 + 2);
        doc.text('•', marginX + 3, y);
        doc.text(wrapped, marginX + 13, y);
        y += wrapped.length * 12 + 2;
      }
      y += 4;
    }
  };

  const renderProjects = () => {
    if (!resume.projects || resume.projects.length === 0) return;
    addSectionHeader('Projects');
    for (const proj of resume.projects) {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(...bodyRgb);
      const titleLine = proj.context ? `${proj.name} — ${proj.context}` : proj.name;
      doc.text(titleLine, marginX, y);
      if (proj.date) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...mutedRgb);
        doc.text(proj.date, pageWidth - marginX, y, { align: 'right' });
      }
      y += 12;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      doc.setTextColor(...bodyRgb);
      for (const bullet of proj.bullets || []) {
        if (!bullet.trim()) continue;
        const wrapped = doc.splitTextToSize(bullet.trim(), contentWidth - 14);
        ensureSpace(wrapped.length * 12 + 2);
        doc.text('•', marginX + 3, y);
        doc.text(wrapped, marginX + 13, y);
        y += wrapped.length * 12 + 2;
      }
      y += 4;
    }
  };

  const renderEducation = () => {
    if (!resume.education || resume.education.length === 0) return;
    addSectionHeader('Education');
    for (const ed of resume.education) {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(...bodyRgb);
      doc.text(ed.institution, marginX, y);
      if (ed.graduation_date) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...mutedRgb);
        doc.text(ed.graduation_date, pageWidth - marginX, y, { align: 'right' });
      }
      y += 12;
      const deg = [ed.degree, ed.field].filter(Boolean).join(' in ');
      if (deg || ed.details) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.3);
        doc.setTextColor(...bodyRgb);
        doc.text([deg, ed.details].filter(Boolean).join(' · '), marginX, y);
        y += 13;
      }
    }
  };

  const renderCertifications = () => {
    const certs = (resume.certifications || []).filter((c) => c.trim().length > 0);
    if (certs.length === 0) return;
    addSectionHeader('Certifications');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.3);
    doc.setTextColor(...bodyRgb);
    for (const cert of certs) {
      const wrapped = doc.splitTextToSize(cert, contentWidth - 14);
      ensureSpace(wrapped.length * 12 + 2);
      doc.text('•', marginX + 3, y);
      doc.text(wrapped, marginX + 13, y);
      y += wrapped.length * 12 + 2;
    }
  };

  const renderAdditionalSections = () => {
    const extras = (resume.additional_sections || []).filter(
      (sec) => sec.title?.trim() && Array.isArray(sec.items) && sec.items.some((i) => i.trim().length > 0)
    );
    for (const sec of extras) {
      addSectionHeader(sec.title.trim());
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      doc.setTextColor(...bodyRgb);
      for (const item of sec.items) {
        if (!item.trim()) continue;
        const wrapped = doc.splitTextToSize(item.trim(), contentWidth - 14);
        ensureSpace(wrapped.length * 12 + 2);
        doc.text('•', marginX + 3, y);
        doc.text(wrapped, marginX + 13, y);
        y += wrapped.length * 12 + 2;
      }
    }
  };

  const defaultOrder = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];
  const order = resume.section_order?.length ? resume.section_order : defaultOrder;
  const map: Record<string, () => void> = {
    summary: renderSummary,
    skills: renderSkills,
    experience: renderExperience,
    projects: renderProjects,
    education: renderEducation,
    certifications: renderCertifications,
  };
  for (const key of order) {
    if (map[key]) map[key]();
  }
  renderAdditionalSections();

  doc.save(`${sanitizeFileSlug(resume.full_name)}-cv-${template}.pdf`);
}

export async function exportDocxFile(resume: OptimizedResume, template: TemplateId) {
  const accentHex = template === 'modern' ? '1E40AF' : '0F172A';
  const mutedHex = '475569';
  const align = template === 'modern' ? AlignmentType.LEFT : AlignmentType.CENTER;

  const children: Paragraph[] = [
    new Paragraph({
      alignment: align,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: resume.full_name || 'Candidate Name',
          bold: true,
          size: 32,
          color: accentHex,
          font: 'Calibri',
        }),
      ],
    }),
  ];

  if (resume.target_headline) {
    children.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: resume.target_headline,
            bold: true,
            size: 20,
            color: mutedHex,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const contactParts = [
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.portfolio_or_github,
  ].filter(Boolean);

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: contactParts.join('  |  '),
            size: 18,
            color: mutedHex,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const sectionHeading = (title: string) =>
    new Paragraph({
      spacing: { before: 140, after: 80 },
      border: {
        bottom: {
          color: accentHex,
          space: 2,
          style: BorderStyle.SINGLE,
          size: 6,
        },
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 21,
          color: accentHex,
          font: 'Calibri',
        }),
      ],
    });

  const renderSummary = () => {
    if (!resume.professional_summary?.trim()) return;
    children.push(sectionHeading('Professional Summary'));
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: resume.professional_summary.trim(),
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );
  };

  const renderSkills = () => {
    const groups = (resume.skill_groups || []).filter((g) => g.skills.length > 0);
    if (groups.length === 0) return;
    children.push(sectionHeading('Technical & Core Skills'));
    for (const group of groups) {
      children.push(
        new Paragraph({
          spacing: { after: 50 },
          children: [
            new TextRun({ text: `${group.category}: `, bold: true, size: 20, font: 'Calibri' }),
            new TextRun({ text: group.skills.join(', '), size: 20, font: 'Calibri' }),
          ],
        })
      );
    }
  };

  const renderExperience = () => {
    if (!resume.experience || resume.experience.length === 0) return;
    children.push(sectionHeading('Experience'));
    for (const exp of resume.experience) {
      const dateStr = [exp.start_date, exp.end_date].filter(Boolean).join(' – ');
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: exp.title, bold: true, size: 21, font: 'Calibri' }),
            new TextRun({ text: `\t${dateStr}`, size: 19, color: mutedHex, font: 'Calibri' }),
          ],
        })
      );
      children.push(
        new Paragraph({
          spacing: { after: 50 },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: exp.company, italics: true, size: 20, color: mutedHex, font: 'Calibri' }),
            new TextRun({
              text: exp.location ? `\t${exp.location}` : '',
              italics: true,
              size: 19,
              color: mutedHex,
              font: 'Calibri',
            }),
          ],
        })
      );
      for (const bullet of exp.bullets || []) {
        if (!bullet.trim()) continue;
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: bullet.trim(), size: 20, font: 'Calibri' })],
          })
        );
      }
    }
  };

  const renderProjects = () => {
    if (!resume.projects || resume.projects.length === 0) return;
    children.push(sectionHeading('Projects'));
    for (const proj of resume.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 30 },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({
              text: proj.context ? `${proj.name} | ${proj.context}` : proj.name,
              bold: true,
              size: 20,
              font: 'Calibri',
            }),
            new TextRun({
              text: proj.date ? `\t${proj.date}` : '',
              size: 19,
              color: mutedHex,
              font: 'Calibri',
            }),
          ],
        })
      );
      for (const bullet of proj.bullets || []) {
        if (!bullet.trim()) continue;
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: bullet.trim(), size: 20, font: 'Calibri' })],
          })
        );
      }
    }
  };

  const renderEducation = () => {
    if (!resume.education || resume.education.length === 0) return;
    children.push(sectionHeading('Education'));
    for (const ed of resume.education) {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 20 },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: ed.institution, bold: true, size: 20, font: 'Calibri' }),
            new TextRun({
              text: ed.graduation_date ? `\t${ed.graduation_date}` : '',
              size: 19,
              color: mutedHex,
              font: 'Calibri',
            }),
          ],
        })
      );
      const deg = [ed.degree, ed.field].filter(Boolean).join(' in ');
      if (deg || ed.details) {
        children.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: [deg, ed.details].filter(Boolean).join(' · '),
                size: 20,
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }
  };

  const renderCertifications = () => {
    const certs = (resume.certifications || []).filter((c) => c.trim().length > 0);
    if (certs.length === 0) return;
    children.push(sectionHeading('Certifications'));
    for (const cert of certs) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [new TextRun({ text: cert, size: 20, font: 'Calibri' })],
        })
      );
    }
  };

  const renderAdditionalSections = () => {
    const extras = (resume.additional_sections || []).filter(
      (sec) => sec.title?.trim() && Array.isArray(sec.items) && sec.items.some((i) => i.trim().length > 0)
    );
    for (const sec of extras) {
      children.push(sectionHeading(sec.title.trim()));
      for (const item of sec.items) {
        if (!item.trim()) continue;
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: item.trim(), size: 20, font: 'Calibri' })],
          })
        );
      }
    }
  };

  const defaultOrder = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'];
  const order = resume.section_order?.length ? resume.section_order : defaultOrder;
  const map: Record<string, () => void> = {
    summary: renderSummary,
    skills: renderSkills,
    experience: renderExperience,
    projects: renderProjects,
    education: renderEducation,
    certifications: renderCertifications,
  };
  for (const key of order) {
    if (map[key]) map[key]();
  }
  renderAdditionalSections();

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${sanitizeFileSlug(resume.full_name)}-cv-${template}.docx`);
}
