import { runAgent, AgentTool } from './baseAgent';
import { searchJobsViaSerper, searchJobsViaAdzuna } from '../services/jobSearchService';
import { saveJobListings, getJobListings } from '../services/dynamoService';

export interface JobListing {
  jobId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  description: string;
  requirements: string[];
  salary?: string;
  applicationUrl: string;
  source: string;
  postedAt: string;
  matchScore?: number;
}

export interface JobCrawlerResult {
  userId: string;
  jobs: JobListing[];
  totalFound: number;
  searchQuery: string;
}

const JOB_CRAWLER_SYSTEM_PROMPT = `You are an intelligent job search agent. Your mission is to:
1. Analyze the user's skills and experience to determine the best job search queries
2. Search multiple job sources to find relevant positions
3. Filter and rank results by relevance to the user's profile
4. Save qualified job listings for the user to review and apply to

Strategy:
- Generate 3-5 targeted search queries based on skills (e.g. "Senior React Developer remote", "Full Stack Engineer Node.js")
- Search at least 2 different job sources for diversity
- Filter out clearly irrelevant results (wrong experience level, wrong domain)
- Rank by relevance and recency
- Aim to find 10-20 high-quality job matches

Always use the tools: first search_jobs multiple times with different queries, then filter and save the best results with save_job_listings.`;

const tools: AgentTool[] = [
  {
    name: 'search_jobs',
    description: 'Search for job listings matching specific keywords and location via multiple job boards',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Job search query (e.g. "Senior React Developer", "Full Stack Engineer Python")',
        },
        location: {
          type: 'string',
          description: 'Location filter (e.g. "remote", "New York", "San Francisco", "London")',
        },
        source: {
          type: 'string',
          enum: ['serper', 'adzuna', 'both'],
          description: 'Which job search API to use',
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results to return (default: 10)',
        },
      },
      required: ['query', 'source'],
    },
  },
  {
    name: 'filter_and_rank_jobs',
    description: 'Filter job listings by relevance to user skills and rank them by match quality',
    input_schema: {
      type: 'object',
      properties: {
        jobs: {
          type: 'array',
          description: 'Array of job listings to filter and rank',
          items: { type: 'object' },
        },
        userSkills: {
          type: 'array',
          items: { type: 'string' },
          description: 'User skills to match against',
        },
        yearsOfExperience: {
          type: 'number',
          description: 'Years of experience to filter appropriate seniority levels',
        },
        minMatchScore: {
          type: 'number',
          description: 'Minimum match score (0-100) to include a job (default: 40)',
        },
      },
      required: ['jobs', 'userSkills'],
    },
  },
  {
    name: 'save_job_listings',
    description: 'Save the filtered and ranked job listings to DynamoDB for the user',
    input_schema: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User ID to associate job listings with',
        },
        jobs: {
          type: 'array',
          description: 'Final curated list of job listings to save',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              company: { type: 'string' },
              location: { type: 'string' },
              remote: { type: 'boolean' },
              description: { type: 'string' },
              requirements: { type: 'array', items: { type: 'string' } },
              salary: { type: 'string' },
              applicationUrl: { type: 'string' },
              source: { type: 'string' },
              postedAt: { type: 'string' },
              matchScore: { type: 'number' },
            },
          },
        },
      },
      required: ['userId', 'jobs'],
    },
  },
];

export async function runJobCrawlerAgent(params: {
  userId: string;
  skills: string[];
  preferredRoles: string[];
  preferredLocations: string[];
  yearsOfExperience: number;
  llmPlan?: import('../services/llmProviderService').LLMPlan;
}): Promise<JobCrawlerResult> {
  const { userId, skills, preferredRoles, preferredLocations, yearsOfExperience, llmPlan = 'free' } = params;
  const allFoundJobs: JobListing[] = [];

  const toolHandlers = {
    search_jobs: async (input: Record<string, unknown>) => {
      const { query, location = 'remote', source = 'serper', maxResults = 10 } = input as {
        query: string;
        location?: string;
        source?: 'serper' | 'adzuna' | 'both';
        maxResults?: number;
      };

      let jobs: JobListing[] = [];

      try {
        if (source === 'serper' || source === 'both') {
          const serperJobs = await searchJobsViaSerper(query, location, maxResults as number);
          jobs.push(...serperJobs);
        }
        if (source === 'adzuna' || source === 'both') {
          const adzunaJobs = await searchJobsViaAdzuna(query, location, maxResults as number);
          jobs.push(...adzunaJobs);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error('Job search error:', msg);
        return JSON.stringify({ jobs: [], error: msg });
      }

      allFoundJobs.push(...jobs);
      return JSON.stringify({ jobs, count: jobs.length, query, location });
    },

    filter_and_rank_jobs: async (input: Record<string, unknown>) => {
      const { jobs, userSkills, yearsOfExperience: yoe, minMatchScore = 40 } = input as {
        jobs: JobListing[];
        userSkills: string[];
        yearsOfExperience?: number;
        minMatchScore?: number;
      };

      // Claude decides filtering logic; we provide the scoring function
      const scored = jobs.map((job) => {
        const desc = (job.description + ' ' + (job.requirements || []).join(' ')).toLowerCase();
        const matchingSkills = userSkills.filter((skill) => desc.includes(skill.toLowerCase()));
        const matchScore = Math.round((matchingSkills.length / Math.max(userSkills.length, 1)) * 100);
        return { ...job, matchScore, matchingSkills };
      });

      const filtered = scored.filter((job) => job.matchScore >= (minMatchScore as number));
      filtered.sort((a, b) => b.matchScore - a.matchScore);

      return JSON.stringify({ filteredJobs: filtered, totalBeforeFilter: jobs.length, totalAfterFilter: filtered.length });
    },

    save_job_listings: async (input: Record<string, unknown>) => {
      const { jobs } = input as { userId: string; jobs: JobListing[] };
      const saved = await saveJobListings(userId, jobs);
      return JSON.stringify({ success: true, savedCount: saved.length, userId });
    },
  };

  const userProfile = {
    skills: skills.slice(0, 20), // Top 20 skills for context
    preferredRoles,
    preferredLocations: preferredLocations.length > 0 ? preferredLocations : ['remote'],
    yearsOfExperience,
  };

  const result = await runAgent({
    systemPrompt: JOB_CRAWLER_SYSTEM_PROMPT,
    userMessage: `Find relevant job listings for this candidate:

User ID: ${userId}
Skills: ${skills.join(', ')}
Preferred Roles: ${preferredRoles.join(', ')}
Preferred Locations: ${preferredLocations.join(', ') || 'remote or any'}
Years of Experience: ${yearsOfExperience}

Search for jobs, filter by relevance, and save the best matches. Target at least 10 quality job listings.`,
    tools,
    toolHandlers,
    maxIterations: 8,
    llmPlan,
  });

  if (!result.success) {
    console.warn('Job crawler agent partial result:', result.output);
  }

  const savedJobs = await getJobListings(userId);
  return {
    userId,
    jobs: savedJobs as JobListing[],
    totalFound: allFoundJobs.length,
    searchQuery: `${preferredRoles.join(' OR ')} - ${skills.slice(0, 5).join(', ')}`,
  };
}
