import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedFileResult {
  text: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  pageCount?: number;
}

export async function parseDocumentFile(file: File): Promise<ParsedFileResult> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      let lastY: number | null = null;
      let lineBuffer = '';
      const lines: string[] = [];

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const textItem = item as { str: string; transform?: number[] };
        const currentY = textItem.transform ? Math.round(textItem.transform[5]) : null;

        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
          if (lineBuffer.trim()) {
            lines.push(lineBuffer.trim());
          }
          lineBuffer = textItem.str;
        } else {
          lineBuffer += (lineBuffer && textItem.str ? ' ' : '') + textItem.str;
        }
        if (currentY !== null) {
          lastY = currentY;
        }
      }

      if (lineBuffer.trim()) {
        lines.push(lineBuffer.trim());
      }
      pageTexts.push(lines.join('\n'));
    }

    const extracted = pageTexts.join('\n\n').trim();
    if (!extracted) {
      throw new Error(
        'Could not extract selectable text from this PDF. If it is a scanned image PDF, please paste the text directly.'
      );
    }

    return {
      text: extracted,
      fileName: file.name,
      fileType: 'pdf',
      pageCount: pdf.numPages,
    };
  }

  if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const extracted = (result.value || '').trim();
    if (!extracted) {
      throw new Error('This DOCX file appears to be empty or contains no readable text.');
    }
    return {
      text: extracted,
      fileName: file.name,
      fileType: 'docx',
    };
  }

  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md') || file.type.startsWith('text/')) {
    const extracted = (await file.text()).trim();
    if (!extracted) {
      throw new Error('The selected text file is empty.');
    }
    return {
      text: extracted,
      fileName: file.name,
      fileType: 'txt',
    };
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
}
