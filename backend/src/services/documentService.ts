/**
 * Document generation service - creates PDF resumes from structured data.
 * Uses a simple HTML-to-text approach for Lambda compatibility.
 * For production, integrate with Puppeteer Lambda layer or WeasyPrint.
 */

export interface ResumeData {
  name?: string;
  email?: string;
  phone?: string;
  summary?: string;
  skills?: string[];
  experience?: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
}

/**
 * Generate a PDF resume buffer from structured resume data.
 * In production: use Puppeteer with Lambda layer or AWS Lambda with Chrome.
 * This implementation generates an HTML file that can be rendered.
 */
export async function generateResumePdf(resumeData: Record<string, unknown>): Promise<Buffer> {
  const data = resumeData as ResumeData;
  const html = generateResumeHtml(data);
  // Return HTML as buffer - in production replace with actual PDF generation
  return Buffer.from(html, 'utf-8');
}

export function generateResumeHtml(data: ResumeData): string {
  const skills = (data.skills || []).join(' • ');
  const experience = (data.experience || []).map((exp) => `
    <div class="exp-entry">
      <div class="exp-header">
        <span class="exp-role">${exp.role}</span>
        <span class="exp-duration">${exp.duration}</span>
      </div>
      <div class="exp-company">${exp.company}</div>
      <ul>
        ${(exp.highlights || []).map((h) => `<li>${h}</li>`).join('')}
      </ul>
    </div>
  `).join('');

  const education = (data.education || []).map((edu) => `
    <div class="edu-entry">
      <strong>${edu.degree}</strong> - ${edu.institution} (${edu.year})
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.name || 'Resume'} - Resume</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; color: #222; max-width: 800px; margin: 0 auto; padding: 40px; font-size: 11pt; line-height: 1.5; }
    h1 { font-size: 24pt; color: #1a1a2e; border-bottom: 2px solid #0066cc; padding-bottom: 8px; margin-bottom: 4px; }
    .contact { color: #555; margin-bottom: 20px; font-size: 10pt; }
    h2 { font-size: 13pt; color: #0066cc; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin: 20px 0 10px; }
    .summary { font-style: italic; color: #333; margin-bottom: 10px; }
    .skills { font-size: 10pt; line-height: 1.8; }
    .exp-entry { margin-bottom: 16px; }
    .exp-header { display: flex; justify-content: space-between; }
    .exp-role { font-weight: bold; font-size: 11pt; }
    .exp-duration { color: #666; font-size: 10pt; }
    .exp-company { color: #0066cc; font-size: 10pt; margin-bottom: 4px; }
    ul { padding-left: 20px; margin-top: 4px; }
    li { margin-bottom: 3px; font-size: 10pt; }
    .edu-entry { margin-bottom: 8px; font-size: 10pt; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>${data.name || 'Candidate Name'}</h1>
  <div class="contact">${data.email || ''} ${data.phone ? '| ' + data.phone : ''}</div>

  ${data.summary ? `<h2>Professional Summary</h2><p class="summary">${data.summary}</p>` : ''}

  ${skills ? `<h2>Skills</h2><p class="skills">${skills}</p>` : ''}

  ${(data.experience || []).length > 0 ? `<h2>Professional Experience</h2>${experience}` : ''}

  ${(data.education || []).length > 0 ? `<h2>Education</h2>${education}` : ''}
</body>
</html>`;
}
