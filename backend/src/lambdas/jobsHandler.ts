import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { runJobCrawlerAgent } from '../agents/jobCrawlerAgent';
import { runResumeTailorAgent } from '../agents/resumeTailorAgent';
import { runApplicationAgent } from '../agents/applicationAgent';
import { getUserProfile, getJobListings, getJobById, getApplicationsByUser, getTailoredResume } from '../services/dynamoService';
import { withPlanGuard, getLlmPlan } from '../middlewares/planGuard';

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-user-id',
};

const respond = (statusCode: number, body: Record<string, unknown>): APIGatewayProxyResult => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

// ─── Job Search ────────────────────────────────────────────────────────────────

/**
 * POST /jobs/search
 * Trigger the Job Crawler Agent to find jobs matching the user's profile.
 */
export async function searchJobsHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    // Get user profile with skills
    const profile = await getUserProfile(userId);
    if (!profile) return respond(404, { error: 'Profile not found. Please upload your resume first.' });

    const body = event.body ? JSON.parse(event.body) : {};
    const { preferredLocations, preferredRoles } = body;

    const result = await runJobCrawlerAgent({
      userId,
      skills: (profile.skills as string[]) || [],
      preferredRoles: preferredRoles || (profile.preferredRoles as string[]) || [],
      preferredLocations: preferredLocations || (profile.preferredLocations as string[]) || ['remote'],
      yearsOfExperience: (profile.yearsOfExperience as number) || 0,
      llmPlan: getLlmPlan(event),
    });

    return respond(200, {
      message: `Found ${result.jobs.length} matching jobs`,
      jobs: result.jobs,
      totalFound: result.totalFound,
      searchQuery: result.searchQuery,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Job search failed', details: message });
  }
}

/**
 * GET /jobs
 * List all discovered jobs for the user.
 */
export async function listJobsHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const jobs = await getJobListings(userId);
    return respond(200, { jobs, count: jobs.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to list jobs', details: message });
  }
}

// ─── Resume Tailoring ──────────────────────────────────────────────────────────

/**
 * POST /jobs/:jobId/tailor-resume
 * Run the Resume Tailor Agent to create an ATS-optimized resume for a specific job.
 */
export async function tailorResumeHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const jobId = event.pathParameters?.jobId;
    if (!jobId) return respond(400, { error: 'jobId is required' });

    const [profile, job] = await Promise.all([getUserProfile(userId), getJobById(jobId)]);

    if (!profile) return respond(404, { error: 'Profile not found' });
    if (!job) return respond(404, { error: 'Job not found' });

    const tailored = await runResumeTailorAgent({
      userId,
      jobId,
      jobTitle: job.title as string,
      company: job.company as string,
      jobDescription: job.description as string,
      userProfile: {
        name: profile.name as string,
        email: profile.email as string,
        phone: profile.phone as string,
        skills: profile.skills as string[],
        experience: profile.experience as Array<{ company: string; role: string; duration: string; highlights: string[] }>,
        education: profile.education as Array<{ institution: string; degree: string; year: string }>,
        summary: profile.summary as string,
      },
      llmPlan: getLlmPlan(event),
    });

    return respond(200, {
      message: 'Resume tailored successfully',
      atsScore: tailored.atsScore,
      keywordsAdded: tailored.keywordsAdded,
      changes: tailored.changes,
      tailoredResumeUrl: tailored.tailoredResumeUrl,
      coverLetter: tailored.coverLetter,
      jobId,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Resume tailoring failed', details: message });
  }
}

// ─── Auto-Apply ────────────────────────────────────────────────────────────────

/**
 * POST /jobs/:jobId/apply
 * Run the Application Agent to submit the application automatically.
 */
export async function applyToJobHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const jobId = event.pathParameters?.jobId;
    if (!jobId) return respond(400, { error: 'jobId is required' });

    const [profile, job, tailoredResume] = await Promise.all([
      getUserProfile(userId),
      getJobById(jobId),
      getTailoredResume(userId, jobId),
    ]);

    if (!profile) return respond(404, { error: 'Profile not found' });
    if (!job) return respond(404, { error: 'Job not found' });
    if (!tailoredResume) {
      return respond(400, {
        error: 'No tailored resume found for this job. Call POST /jobs/:jobId/tailor-resume first.',
      });
    }

    const application = await runApplicationAgent({
      userId,
      jobId,
      jobTitle: job.title as string,
      company: job.company as string,
      applicationUrl: job.applicationUrl as string,
      jobDescription: job.description as string,
      tailoredResumeS3Key: tailoredResume.tailoredResumeS3Key as string,
      tailoredResumeUrl: tailoredResume.tailoredResumeUrl as string,
      coverLetter: tailoredResume.coverLetter as string,
      candidateName: profile.name as string,
      candidateEmail: profile.email as string,
      llmPlan: getLlmPlan(event),
    });

    return respond(200, {
      message: application.status === 'applied'
        ? 'Application submitted successfully!'
        : application.status === 'manual_required'
          ? 'Manual application required - see instructions'
          : 'Application processing',
      applicationId: application.applicationId,
      status: application.status,
      appliedAt: application.appliedAt,
      nextSteps: application.nextSteps,
      tailoredResumeUrl: tailoredResume.tailoredResumeUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Application failed', details: message });
  }
}

/**
 * GET /applications
 * List all job applications for the user.
 */
export async function listApplicationsHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const applications = await getApplicationsByUser(userId);
    return respond(200, { applications, count: applications.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to list applications', details: message });
  }
}

// ─── Plan-guarded exports (used by SAM / Lambda) ──────────────────────────────
// These are the actual Lambda handler exports. Plan limits are enforced before
// any AI agent is invoked, saving API costs on free-tier abusers.
export const guardedSearchJobsHandler = withPlanGuard('jobSearches', searchJobsHandler);
export const guardedTailorResumeHandler = withPlanGuard('resumeTailoring', tailorResumeHandler);
export const guardedApplyToJobHandler = withPlanGuard('autoApplications', applyToJobHandler);
