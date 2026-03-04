import { runAgent, AgentTool } from './baseAgent';
import { saveToS3, getFromS3 } from '../services/s3Service';
import { saveTailoredResume } from '../services/dynamoService';
import { generateResumePdf } from '../services/documentService';

export interface TailoredResume {
  userId: string;
  jobId: string;
  originalResumeS3Key: string;
  tailoredResumeS3Key: string;
  tailoredResumeUrl: string;
  atsScore: number;
  keywordsAdded: string[];
  changes: string[];
  coverLetter: string;
}

const RESUME_TAILOR_SYSTEM_PROMPT = `You are an expert ATS (Applicant Tracking System) resume specialist and career coach. Your goal is to:

1. Analyze the job description to identify ALL important keywords, skills, and requirements
2. Review the candidate's original resume
3. Tailor the resume to maximize ATS score while maintaining authenticity
4. Generate a targeted cover letter

ATS Optimization Rules:
- Mirror the exact keywords and phrases from the job description
- Quantify achievements with numbers wherever possible (e.g., "increased performance by 40%")
- Use the same job title terminology as the JD
- Ensure skills section matches required technologies exactly
- Optimize the professional summary to target this specific role
- Reorder experience bullets to prioritize most relevant accomplishments
- Add relevant keywords naturally throughout (not keyword stuffing)
- Use standard section headings (Experience, Education, Skills, Summary)
- Avoid tables, graphics, columns that ATS can't parse

CRITICAL: Never fabricate experience or skills the candidate doesn't have. Only reorganize and rephrase existing information.

Always:
1. Call analyze_job_description first
2. Then call tailor_resume_content with the analysis
3. Then call generate_cover_letter
4. Finally call save_tailored_resume to persist everything`;

const tools: AgentTool[] = [
  {
    name: 'analyze_job_description',
    description: 'Extract all keywords, required skills, nice-to-have skills, and key requirements from a job description',
    input_schema: {
      type: 'object',
      properties: {
        jobDescription: { type: 'string', description: 'Full job description text' },
        jobTitle: { type: 'string', description: 'Job title' },
        company: { type: 'string', description: 'Company name' },
      },
      required: ['jobDescription'],
    },
  },
  {
    name: 'tailor_resume_content',
    description: 'Rewrite and optimize resume content to match the job description, maximizing ATS score',
    input_schema: {
      type: 'object',
      properties: {
        originalResume: {
          type: 'object',
          description: 'Original resume data',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            summary: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } },
            experience: { type: 'array', items: { type: 'object' } },
            education: { type: 'array', items: { type: 'object' } },
          },
        },
        requiredKeywords: {
          type: 'array',
          items: { type: 'string' },
          description: 'Must-have keywords from JD',
        },
        niceToHaveKeywords: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional keywords from JD',
        },
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        tailoredSummary: { type: 'string', description: 'Rewritten professional summary targeting this role' },
        tailoredSkills: { type: 'array', items: { type: 'string' }, description: 'Reorganized and keyword-optimized skills list' },
        tailoredExperience: {
          type: 'array',
          description: 'Rewritten experience entries with quantified achievements and relevant keywords',
          items: { type: 'object' },
        },
        atsScore: { type: 'number', description: 'Estimated ATS score (0-100) after tailoring' },
        keywordsAdded: { type: 'array', items: { type: 'string' }, description: 'Keywords incorporated from JD' },
        changes: { type: 'array', items: { type: 'string' }, description: 'List of changes made' },
      },
      required: ['originalResume', 'requiredKeywords', 'tailoredSummary', 'tailoredSkills', 'tailoredExperience', 'atsScore'],
    },
  },
  {
    name: 'generate_cover_letter',
    description: 'Generate a targeted, compelling cover letter for the specific role and company',
    input_schema: {
      type: 'object',
      properties: {
        candidateName: { type: 'string' },
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        jobDescription: { type: 'string' },
        candidateSkills: { type: 'array', items: { type: 'string' } },
        candidateExperience: { type: 'string', description: 'Brief summary of relevant experience' },
        tone: {
          type: 'string',
          enum: ['professional', 'enthusiastic', 'technical'],
          description: 'Tone for the cover letter',
        },
      },
      required: ['candidateName', 'jobTitle', 'company', 'jobDescription'],
    },
  },
  {
    name: 'save_tailored_resume',
    description: 'Save the tailored resume and cover letter to S3 and record in DynamoDB',
    input_schema: {
      type: 'object',
      properties: {
        userId: { type: 'string' },
        jobId: { type: 'string' },
        tailoredResumeContent: {
          type: 'object',
          description: 'Complete tailored resume data',
        },
        coverLetter: { type: 'string' },
        atsScore: { type: 'number' },
        keywordsAdded: { type: 'array', items: { type: 'string' } },
        changes: { type: 'array', items: { type: 'string' } },
      },
      required: ['userId', 'jobId', 'tailoredResumeContent', 'coverLetter', 'atsScore'],
    },
  },
];

export async function runResumeTailorAgent(params: {
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  userProfile: {
    name: string;
    email: string;
    phone?: string;
    skills: string[];
    experience: Array<{ company: string; role: string; duration: string; highlights: string[] }>;
    education: Array<{ institution: string; degree: string; year: string }>;
    summary: string;
  };
  llmPlan?: import('../services/llmProviderService').LLMPlan;
}): Promise<TailoredResume> {
  const { userId, jobId, jobTitle, company, jobDescription, userProfile, llmPlan = 'free' } = params;

  let tailoredResumeContent: Record<string, unknown> = {};
  let coverLetterText = '';
  let atsScore = 0;
  let keywordsAdded: string[] = [];
  let changes: string[] = [];

  const toolHandlers = {
    analyze_job_description: async (input: Record<string, unknown>) => {
      // Return the JD for Claude to analyze - it does the extraction itself
      return JSON.stringify({
        jobDescription: input.jobDescription,
        jobTitle: input.jobTitle,
        company: input.company,
        hint: 'Extract: required skills, nice-to-have skills, responsibilities, company culture keywords, seniority level, tech stack',
      });
    },

    tailor_resume_content: async (input: Record<string, unknown>) => {
      tailoredResumeContent = {
        name: (input.originalResume as Record<string, unknown>)?.name,
        email: (input.originalResume as Record<string, unknown>)?.email,
        phone: (input.originalResume as Record<string, unknown>)?.phone,
        summary: input.tailoredSummary,
        skills: input.tailoredSkills,
        experience: input.tailoredExperience,
        education: (input.originalResume as Record<string, unknown>)?.education,
      };
      atsScore = (input.atsScore as number) || 0;
      keywordsAdded = (input.keywordsAdded as string[]) || [];
      changes = (input.changes as string[]) || [];

      return JSON.stringify({
        success: true,
        tailoredResume: tailoredResumeContent,
        atsScore,
        keywordsAdded,
        changes,
      });
    },

    generate_cover_letter: async (input: Record<string, unknown>) => {
      // Claude generates the cover letter via its response - we capture it
      coverLetterText = `Dear Hiring Manager at ${input.company},\n\n[Cover letter will be generated by Claude based on the template]\n\nSincerely,\n${input.candidateName}`;
      // Claude will provide the actual content in its message history
      return JSON.stringify({ success: true, hint: 'Generate the full cover letter text and include it in the save_tailored_resume call' });
    },

    save_tailored_resume: async (input: Record<string, unknown>) => {
      const resumeData = input.tailoredResumeContent as Record<string, unknown>;
      const coverLetter = (input.coverLetter as string) || coverLetterText;
      const score = (input.atsScore as number) || atsScore;

      // Generate PDF of tailored resume
      let pdfBuffer: Buffer | null = null;
      try {
        pdfBuffer = await generateResumePdf(resumeData);
      } catch (e) {
        console.warn('PDF generation failed, saving JSON instead:', e);
      }

      const s3Key = `tailored-resumes/${userId}/${jobId}/resume.pdf`;
      const s3KeyJson = `tailored-resumes/${userId}/${jobId}/resume.json`;
      const s3KeyCover = `tailored-resumes/${userId}/${jobId}/cover-letter.txt`;

      if (pdfBuffer) {
        await saveToS3(s3Key, pdfBuffer, 'application/pdf');
      }
      await saveToS3(s3KeyJson, Buffer.from(JSON.stringify(resumeData, null, 2)), 'application/json');
      await saveToS3(s3KeyCover, Buffer.from(coverLetter), 'text/plain');

      const tailored: TailoredResume = {
        userId,
        jobId,
        originalResumeS3Key: `resumes/${userId}/original.pdf`,
        tailoredResumeS3Key: pdfBuffer ? s3Key : s3KeyJson,
        tailoredResumeUrl: `https://${process.env.S3_BUCKET}.s3.amazonaws.com/${pdfBuffer ? s3Key : s3KeyJson}`,
        atsScore: score,
        keywordsAdded: (input.keywordsAdded as string[]) || keywordsAdded,
        changes: (input.changes as string[]) || changes,
        coverLetter,
      };

      await saveTailoredResume(tailored);

      return JSON.stringify({ success: true, tailoredResumeS3Key: tailored.tailoredResumeS3Key, atsScore: score });
    },
  };

  const result = await runAgent({
    systemPrompt: RESUME_TAILOR_SYSTEM_PROMPT,
    userMessage: `Tailor this resume for the following job and save the result.

JOB DETAILS:
Title: ${jobTitle}
Company: ${company}
Job Description:
${jobDescription}

CANDIDATE PROFILE:
${JSON.stringify(userProfile, null, 2)}

User ID: ${userId}
Job ID: ${jobId}

Please analyze the JD, tailor the resume for maximum ATS score, generate a compelling cover letter, and save everything.`,
    tools,
    toolHandlers,
    maxIterations: 6,
    llmPlan,
  });

  if (!result.success) {
    throw new Error(`Resume tailor agent failed: ${result.output}`);
  }

  // Retrieve the saved tailored resume
  const { getTailoredResume } = await import('../services/dynamoService');
  const saved = await getTailoredResume(userId, jobId);
  if (!saved) throw new Error('Tailored resume not found after agent save');
  return saved as TailoredResume;
}
