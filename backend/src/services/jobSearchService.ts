import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

export interface RawJobListing {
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
}

// ─── Serper API (Google Jobs) ──────────────────────────────────────────────────

export async function searchJobsViaSerper(
  query: string,
  location = 'remote',
  maxResults = 10,
): Promise<RawJobListing[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) {
    console.warn('SERPER_API_KEY not set, returning mock results');
    return getMockJobs(query, location, maxResults);
  }

  try {
    const response = await axios.post(
      'https://google.serper.dev/jobs',
      { q: `${query} jobs`, location, num: maxResults },
      {
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      },
    );

    const jobs = response.data.jobs || [];
    return jobs.slice(0, maxResults).map((job: Record<string, unknown>) => ({
      jobId: uuidv4(),
      title: (job.title as string) || 'Unknown Title',
      company: (job.company as string) || 'Unknown Company',
      location: (job.location as string) || location,
      remote: ((job.location as string) || '').toLowerCase().includes('remote'),
      description: (job.description as string) || '',
      requirements: extractRequirements((job.description as string) || ''),
      salary: (job.salary as string) || undefined,
      applicationUrl: (job.link as string) || (job.applyLink as string) || '#',
      source: 'google_jobs_serper',
      postedAt: (job.date as string) || new Date().toISOString(),
    }));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Serper job search error:', msg);
    return getMockJobs(query, location, maxResults);
  }
}

// ─── Adzuna API ────────────────────────────────────────────────────────────────

export async function searchJobsViaAdzuna(
  query: string,
  location = 'us',
  maxResults = 10,
): Promise<RawJobListing[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const apiKey = process.env.ADZUNA_API_KEY;

  if (!appId || !apiKey) {
    console.warn('Adzuna credentials not set, skipping');
    return [];
  }

  try {
    const country = location.toLowerCase().includes('uk') || location.toLowerCase().includes('london') ? 'gb' : 'us';
    const response = await axios.get(
      `https://api.adzuna.com/v1/api/jobs/${country}/search/1`,
      {
        params: {
          app_id: appId,
          app_key: apiKey,
          what: query,
          where: location === 'remote' ? '' : location,
          results_per_page: maxResults,
          content_type: 'application/json',
        },
        timeout: 10000,
      },
    );

    const results = response.data.results || [];
    return results.map((job: Record<string, unknown>) => ({
      jobId: uuidv4(),
      title: (job.title as string) || 'Unknown Title',
      company: ((job.company as Record<string, unknown>)?.display_name as string) || 'Unknown Company',
      location: ((job.location as Record<string, unknown>)?.display_name as string) || location,
      remote: (job.title as string || '').toLowerCase().includes('remote') || (job.description as string || '').toLowerCase().includes('remote'),
      description: (job.description as string) || '',
      requirements: extractRequirements((job.description as string) || ''),
      salary: job.salary_min ? `$${job.salary_min} - $${job.salary_max}` : undefined,
      applicationUrl: (job.redirect_url as string) || '#',
      source: 'adzuna',
      postedAt: (job.created as string) || new Date().toISOString(),
    }));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Adzuna job search error:', msg);
    return [];
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractRequirements(description: string): string[] {
  // Simple heuristic: extract bullet points and sentences with requirement keywords
  const lines = description.split(/\n|•|·|-/).map((l) => l.trim()).filter(Boolean);
  const requirementKeywords = ['require', 'must', 'experience with', 'knowledge of', 'proficient', 'familiar'];
  return lines
    .filter((line) => requirementKeywords.some((kw) => line.toLowerCase().includes(kw)))
    .slice(0, 10);
}

function getMockJobs(query: string, location: string, count: number): RawJobListing[] {
  const companies = ['TechCorp', 'StartupXYZ', 'MegaSoft', 'InnovateCo', 'CloudBase'];
  const roles = query.split(' ').slice(0, 3).join(' ');

  return Array.from({ length: Math.min(count, 5) }, (_, i) => ({
    jobId: uuidv4(),
    title: `${roles} - Position ${i + 1}`,
    company: companies[i % companies.length],
    location: location || 'Remote',
    remote: true,
    description: `We are looking for a talented ${roles} to join our team. You will work on exciting projects using cutting-edge technologies. This is a great opportunity to grow your career.`,
    requirements: [`3+ years of ${roles} experience`, 'Strong problem-solving skills', 'Team player'],
    salary: '$80,000 - $120,000',
    applicationUrl: `https://example.com/jobs/${i + 1}`,
    source: 'mock',
    postedAt: new Date().toISOString(),
  }));
}
