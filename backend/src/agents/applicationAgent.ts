import { runAgent, AgentTool } from './baseAgent';
import { saveJobApplication, updateJobApplication } from '../services/dynamoService';
import { getPresignedUrl } from '../services/s3Service';
import { sendApplicationEmail } from '../services/sesService';
import axios from 'axios';

export type ApplicationStatus = 'pending' | 'applied' | 'failed' | 'manual_required';

export interface JobApplication {
  applicationId: string;
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  applicationUrl: string;
  status: ApplicationStatus;
  appliedAt?: string;
  tailoredResumeUrl: string;
  coverLetter: string;
  notes: string;
  nextSteps: string;
}

const APPLICATION_AGENT_SYSTEM_PROMPT = `You are an intelligent job application agent. Your role is to:
1. Assess whether a job application can be submitted automatically or requires manual action
2. For automatable applications (email-based, simple form): submit the application
3. For complex applications (LinkedIn, multi-step forms): provide detailed instructions to the user
4. Track all application attempts and update the status

Auto-apply eligibility criteria:
- Email applications: YES - send email with resume and cover letter
- Simple job board forms (direct company sites with email field): YES - attempt form fill
- LinkedIn Easy Apply: YES - use the LinkedIn API approach
- Complex multi-step applications with assessments: NO - mark as manual_required with instructions
- Applications requiring login to external ATS (Workday, Greenhouse, Lever): NO - mark as manual_required

Always:
1. Call check_application_type first to determine the approach
2. If auto-applicable: call submit_application
3. If manual: call generate_application_instructions
4. Always call save_application_record at the end`;

const tools: AgentTool[] = [
  {
    name: 'check_application_type',
    description: 'Analyze the job application URL and description to determine if it can be auto-applied or needs manual application',
    input_schema: {
      type: 'object',
      properties: {
        applicationUrl: { type: 'string', description: 'The URL to apply for the job' },
        company: { type: 'string' },
        jobDescription: { type: 'string' },
      },
      required: ['applicationUrl', 'company'],
    },
  },
  {
    name: 'submit_email_application',
    description: 'Submit a job application via email with resume and cover letter',
    input_schema: {
      type: 'object',
      properties: {
        toEmail: { type: 'string', description: 'HR/recruiter email address' },
        candidateName: { type: 'string' },
        candidateEmail: { type: 'string' },
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        coverLetter: { type: 'string' },
        resumeS3Key: { type: 'string', description: 'S3 key for the tailored resume PDF' },
      },
      required: ['toEmail', 'candidateName', 'candidateEmail', 'jobTitle', 'company', 'coverLetter', 'resumeS3Key'],
    },
  },
  {
    name: 'submit_linkedin_easy_apply',
    description: 'Submit a LinkedIn Easy Apply application using the LinkedIn API',
    input_schema: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'LinkedIn job ID' },
        resumeS3Key: { type: 'string' },
        coverLetter: { type: 'string' },
      },
      required: ['jobId', 'resumeS3Key'],
    },
  },
  {
    name: 'generate_application_instructions',
    description: 'Generate step-by-step instructions for the user to manually apply to a job',
    input_schema: {
      type: 'object',
      properties: {
        applicationUrl: { type: 'string' },
        company: { type: 'string' },
        jobTitle: { type: 'string' },
        atsType: {
          type: 'string',
          enum: ['workday', 'greenhouse', 'lever', 'icims', 'taleo', 'smartrecruiters', 'custom', 'unknown'],
          description: 'Type of ATS system being used',
        },
        specificTips: { type: 'string', description: 'Role or company-specific application tips' },
      },
      required: ['applicationUrl', 'company', 'jobTitle'],
    },
  },
  {
    name: 'save_application_record',
    description: 'Save the application record to DynamoDB with current status',
    input_schema: {
      type: 'object',
      properties: {
        applicationId: { type: 'string' },
        userId: { type: 'string' },
        jobId: { type: 'string' },
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        applicationUrl: { type: 'string' },
        status: {
          type: 'string',
          enum: ['pending', 'applied', 'failed', 'manual_required'],
        },
        appliedAt: { type: 'string' },
        notes: { type: 'string' },
        nextSteps: { type: 'string' },
      },
      required: ['applicationId', 'userId', 'jobId', 'status'],
    },
  },
];

export async function runApplicationAgent(params: {
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  applicationUrl: string;
  jobDescription: string;
  tailoredResumeS3Key: string;
  tailoredResumeUrl: string;
  coverLetter: string;
  candidateName: string;
  candidateEmail: string;
  llmPlan?: import('../services/llmProviderService').LLMPlan;
}): Promise<JobApplication> {
  const {
    userId, jobId, jobTitle, company, applicationUrl,
    jobDescription, tailoredResumeS3Key, tailoredResumeUrl,
    coverLetter, candidateName, candidateEmail, llmPlan = 'free',
  } = params;

  const applicationId = `${userId}-${jobId}-${Date.now()}`;
  let applicationRecord: JobApplication = {
    applicationId,
    userId,
    jobId,
    jobTitle,
    company,
    applicationUrl,
    status: 'pending',
    tailoredResumeUrl,
    coverLetter,
    notes: '',
    nextSteps: '',
  };

  const toolHandlers = {
    check_application_type: async (input: Record<string, unknown>) => {
      const url = (input.applicationUrl as string).toLowerCase();

      // Detect application type from URL patterns
      const isLinkedIn = url.includes('linkedin.com');
      const isEmail = url.includes('mailto:');
      const isWorkday = url.includes('workday.com') || url.includes('myworkdayjobs');
      const isGreenhouse = url.includes('greenhouse.io');
      const isLever = url.includes('lever.co');
      const isSmartRecruiters = url.includes('smartrecruiters.com');
      const isIndeed = url.includes('indeed.com');

      let type = 'manual_required';
      let atsType = 'unknown';
      let autoApplyMethod = null;

      if (isEmail) { type = 'email'; autoApplyMethod = 'email'; }
      else if (isLinkedIn) { type = 'linkedin_easy_apply'; autoApplyMethod = 'linkedin'; }
      else if (isWorkday) { type = 'ats'; atsType = 'workday'; }
      else if (isGreenhouse) { type = 'ats'; atsType = 'greenhouse'; }
      else if (isLever) { type = 'ats'; atsType = 'lever'; }
      else if (isSmartRecruiters) { type = 'ats'; atsType = 'smartrecruiters'; }
      else if (isIndeed) { type = 'ats'; atsType = 'custom'; }

      return JSON.stringify({ type, atsType, autoApplyMethod, canAutoApply: ['email', 'linkedin_easy_apply'].includes(type) });
    },

    submit_email_application: async (input: Record<string, unknown>) => {
      try {
        const resumeUrl = await getPresignedUrl(tailoredResumeS3Key, 7 * 24 * 3600);
        await sendApplicationEmail({
          to: input.toEmail as string,
          candidateName: input.candidateName as string,
          candidateEmail: input.candidateEmail as string,
          jobTitle: input.jobTitle as string,
          company: input.company as string,
          coverLetter: input.coverLetter as string,
          resumeDownloadUrl: resumeUrl,
        });
        applicationRecord.status = 'applied';
        applicationRecord.appliedAt = new Date().toISOString();
        return JSON.stringify({ success: true, method: 'email', appliedAt: applicationRecord.appliedAt });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        applicationRecord.status = 'failed';
        applicationRecord.notes = `Email submission failed: ${msg}`;
        return JSON.stringify({ success: false, error: msg });
      }
    },

    submit_linkedin_easy_apply: async (input: Record<string, unknown>) => {
      // LinkedIn Easy Apply requires OAuth token - mark as instructions instead
      applicationRecord.status = 'manual_required';
      applicationRecord.nextSteps = 'Go to LinkedIn and use Easy Apply button. Your tailored resume has been prepared.';
      return JSON.stringify({
        success: false,
        reason: 'LinkedIn Easy Apply requires user OAuth token. Providing manual instructions instead.',
        tailoredResumeUrl,
        linkedInJobUrl: applicationUrl,
      });
    },

    generate_application_instructions: async (input: Record<string, unknown>) => {
      applicationRecord.status = 'manual_required';
      const instructions = `
## Application Instructions for ${company} - ${jobTitle}

**Application URL:** ${applicationUrl}
**ATS System:** ${input.atsType || 'Unknown'}

### Steps to Apply:
1. Visit: ${applicationUrl}
2. Create/login to your account on their system
3. Upload your tailored resume: ${tailoredResumeUrl}
4. Copy the cover letter below into their form
5. Fill in required fields with your profile information

### Tips for ${input.atsType || 'this'} system:
${input.specificTips || '- Complete all required fields\n- Double-check your contact information\n- Attach the tailored resume PDF'}

### Your Tailored Resume Download:
${tailoredResumeUrl}
      `.trim();

      applicationRecord.nextSteps = instructions;
      return JSON.stringify({ success: true, instructions, tailoredResumeUrl });
    },

    save_application_record: async (input: Record<string, unknown>) => {
      applicationRecord = {
        ...applicationRecord,
        status: (input.status as ApplicationStatus) || applicationRecord.status,
        notes: (input.notes as string) || applicationRecord.notes,
        nextSteps: (input.nextSteps as string) || applicationRecord.nextSteps,
        appliedAt: (input.appliedAt as string) || applicationRecord.appliedAt,
      };
      await saveJobApplication(applicationRecord);
      return JSON.stringify({ success: true, applicationId, status: applicationRecord.status });
    },
  };

  await runAgent({
    systemPrompt: APPLICATION_AGENT_SYSTEM_PROMPT,
    userMessage: `Process this job application:

Application ID: ${applicationId}
User: ${candidateName} (${candidateEmail})
User ID: ${userId}
Job ID: ${jobId}
Job Title: ${jobTitle}
Company: ${company}
Application URL: ${applicationUrl}
Tailored Resume: ${tailoredResumeUrl}

Cover Letter (first 500 chars):
${coverLetter.substring(0, 500)}...

Determine how to apply, submit if possible, and save the application record.`,
    tools,
    toolHandlers,
    maxIterations: 5,
    llmPlan,
  });

  return applicationRecord;
}
