import { runAgent, AgentTool } from './baseAgent';
import { LLMPlan } from '../services/llmProviderService';
import { parseResume } from '../services/resumeParserService';
import { saveUserProfile, getUserProfile } from '../services/dynamoService';
import { uploadToS3, getPresignedUrl } from '../services/s3Service';

export interface ResumeAnalysis {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  skills: string[];
  experience: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  summary: string;
  preferredRoles: string[];
  preferredLocations: string[];
  yearsOfExperience: number;
  resumeS3Key: string;
}

const RESUME_AGENT_SYSTEM_PROMPT = `You are an expert HR professional and resume analyst. Your job is to:
1. Parse the resume text provided to extract all relevant information
2. Identify the candidate's skills (technical and soft), experience, education, and preferences
3. Infer their preferred job roles and locations from context
4. Calculate total years of experience
5. Save the structured profile to the database

Always call the tools in this order:
1. First call parse_resume_text to extract structured information
2. Then call save_user_profile with the extracted data
3. Finally return a summary confirming the profile was saved

Be thorough and extract every detail from the resume.`;

const tools: AgentTool[] = [
  {
    name: 'parse_resume_text',
    description: 'Parse raw resume text and extract structured information including skills, experience, education, and personal details',
    input_schema: {
      type: 'object',
      properties: {
        resumeText: {
          type: 'string',
          description: 'The raw text content of the resume',
        },
      },
      required: ['resumeText'],
    },
  },
  {
    name: 'save_user_profile',
    description: 'Save the parsed user profile to DynamoDB',
    input_schema: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: 'Unique user identifier' },
        name: { type: 'string', description: 'Full name' },
        email: { type: 'string', description: 'Email address' },
        phone: { type: 'string', description: 'Phone number' },
        skills: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of technical and soft skills',
        },
        experience: {
          type: 'array',
          description: 'Work experience entries',
          items: {
            type: 'object',
            properties: {
              company: { type: 'string' },
              role: { type: 'string' },
              duration: { type: 'string' },
              highlights: { type: 'array', items: { type: 'string' } },
            },
          },
        },
        education: {
          type: 'array',
          description: 'Education history',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              year: { type: 'string' },
            },
          },
        },
        summary: { type: 'string', description: 'Professional summary' },
        preferredRoles: {
          type: 'array',
          items: { type: 'string' },
          description: 'Inferred job roles the candidate would be suitable for',
        },
        preferredLocations: {
          type: 'array',
          items: { type: 'string' },
          description: 'Preferred work locations (remote, cities, countries)',
        },
        yearsOfExperience: { type: 'number', description: 'Total years of professional experience' },
        resumeS3Key: { type: 'string', description: 'S3 key where the resume file is stored' },
      },
      required: ['userId', 'name', 'skills', 'experience', 'education', 'yearsOfExperience', 'resumeS3Key'],
    },
  },
];

export async function runResumeAgent(params: {
  userId: string;
  resumeBuffer: Buffer;
  fileType: 'pdf' | 'docx';
  resumeS3Key: string;
  llmPlan?: LLMPlan;
}): Promise<ResumeAnalysis> {
  const { userId, resumeBuffer, fileType, resumeS3Key, llmPlan = 'free' } = params;

  // Parse the resume file to raw text
  const resumeText = await parseResume(resumeBuffer, fileType);

  const toolHandlers = {
    parse_resume_text: async (input: Record<string, unknown>) => {
      // Claude calls this to get structured parsing via its own intelligence
      // We return the raw text and let Claude do the extraction
      return JSON.stringify({
        rawText: input.resumeText,
        hint: 'Extract all information: name, email, phone, skills, work history, education, and infer preferred roles from context.',
      });
    },

    save_user_profile: async (input: Record<string, unknown>) => {
      const profile = { ...input, userId, resumeS3Key } as unknown as ResumeAnalysis;
      await saveUserProfile(profile);
      return JSON.stringify({ success: true, message: 'Profile saved successfully', userId });
    },
  };

  const result = await runAgent({
    systemPrompt: RESUME_AGENT_SYSTEM_PROMPT,
    userMessage: `Parse this resume for user ${userId} and save their profile. Resume text:\n\n${resumeText}\n\nResume S3 Key: ${resumeS3Key}`,
    tools,
    toolHandlers,
    maxIterations: 5,
    llmPlan,
  });

  if (!result.success) {
    throw new Error(`Resume agent failed: ${result.output}`);
  }

  // Return the saved profile
  const profile = await getUserProfile(userId);
  if (!profile) throw new Error('Profile not found after agent save');
  return profile as ResumeAnalysis;
}
