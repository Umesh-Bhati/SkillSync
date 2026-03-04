import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  createInterviewSession,
  evaluateInterviewAnswer,
  getInterviewFeedbackSummary,
} from '../agents/mockInterviewAgent';
import { getUserProfile, getJobById, getInterviewSession, getInterviewSessionsByUser } from '../services/dynamoService';
import { sendInterviewNotification } from '../services/sesService';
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

/**
 * POST /interview/prepare
 * Create a personalized mock interview session for a specific job.
 * Called when user has an interview scheduled or wants to prepare.
 */
export async function prepareInterviewHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const body = event.body ? JSON.parse(event.body) : {};
    const { jobId, interviewType } = body;

    if (!jobId) return respond(400, { error: 'jobId is required' });

    const [profile, job] = await Promise.all([getUserProfile(userId), getJobById(jobId)]);

    if (!profile) return respond(404, { error: 'Profile not found. Please upload your resume first.' });
    if (!job) return respond(404, { error: 'Job not found' });

    // Calculate missing skills for targeted preparation
    const userSkills = (profile.skills as string[]) || [];
    const jobRequirements = (job.requirements as string[]) || [];
    const missingSkills = jobRequirements.filter(
      (req) => !userSkills.some((skill) => req.toLowerCase().includes(skill.toLowerCase())),
    );

    const session = await createInterviewSession({
      userId,
      jobId,
      jobTitle: job.title as string,
      company: job.company as string,
      jobDescription: job.description as string,
      candidateSkills: userSkills,
      missingSkills,
      yearsOfExperience: (profile.yearsOfExperience as number) || 0,
      interviewType: interviewType || 'mixed',
      llmPlan: getLlmPlan(event),
    });

    // Send email notification to user
    if (profile.email) {
      try {
        await sendInterviewNotification({
          to: profile.email as string,
          candidateName: profile.name as string,
          company: job.company as string,
          jobTitle: job.title as string,
          sessionId: session.sessionId,
          dashboardUrl: process.env.FRONTEND_URL || 'https://skillsync.ai',
        });
      } catch (emailErr) {
        console.warn('Failed to send email notification:', emailErr);
      }
    }

    return respond(200, {
      message: 'Mock interview session created successfully',
      session: {
        sessionId: session.sessionId,
        jobTitle: session.jobTitle,
        company: session.company,
        interviewType: session.interviewType,
        questionCount: session.questions.length,
        questions: session.questions.map((q) => ({
          questionId: q.questionId,
          type: q.type,
          difficulty: q.difficulty,
          question: q.question,
          timeLimit: q.timeLimit,
        })),
        preparationTips: session.preparationTips,
        companyOverview: session.companyOverview,
        companySpecificInsights: session.companySpecificInsights,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to create interview session', details: message });
  }
}

/**
 * POST /interview/:sessionId/answer
 * Submit an answer to an interview question for AI evaluation.
 */
export async function submitAnswerHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const sessionId = event.pathParameters?.sessionId;
    if (!sessionId) return respond(400, { error: 'sessionId is required' });

    const body = event.body ? JSON.parse(event.body) : {};
    const { questionId, answer } = body;

    if (!questionId) return respond(400, { error: 'questionId is required' });
    if (!answer || answer.trim().length < 10) {
      return respond(400, { error: 'Please provide a meaningful answer (at least 10 characters)' });
    }

    const evaluation = await evaluateInterviewAnswer({
      sessionId,
      questionId,
      userAnswer: answer,
      llmPlan: getLlmPlan(event),
    });

    return respond(200, {
      evaluation: {
        score: evaluation.score,
        feedback: evaluation.feedback,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        modelAnswer: evaluation.modelAnswer,
        keyPointsCovered: evaluation.keyPointsCovered,
        keyPointsMissed: evaluation.keyPointsMissed,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to evaluate answer', details: message });
  }
}

/**
 * GET /interview/:sessionId
 * Get interview session details and current progress.
 */
export async function getInterviewSessionHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const sessionId = event.pathParameters?.sessionId;
    if (!sessionId) return respond(400, { error: 'sessionId is required' });

    const session = await getInterviewSession(sessionId);
    if (!session) return respond(404, { error: 'Interview session not found' });
    if (session.userId !== userId) return respond(403, { error: 'Forbidden' });

    return respond(200, { session });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to get session', details: message });
  }
}

/**
 * GET /interview/:sessionId/summary
 * Get the final performance summary after completing the interview.
 */
export async function getInterviewSummaryHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const sessionId = event.pathParameters?.sessionId;
    if (!sessionId) return respond(400, { error: 'sessionId is required' });

    const summary = await getInterviewFeedbackSummary(sessionId);

    return respond(200, {
      summary: {
        ...summary,
        readinessMessage: summary.readyForInterview
          ? '🎉 You are ready for the interview! Great performance.'
          : '📚 Keep practicing - focus on the improvement areas listed below.',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to get summary', details: message });
  }
}

/**
 * GET /interviews
 * List all interview sessions for the user.
 */
export async function listInterviewSessionsHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const sessions = await getInterviewSessionsByUser(userId);
    return respond(200, {
      sessions: sessions.map((s) => ({
        sessionId: s.sessionId,
        jobTitle: s.jobTitle,
        company: s.company,
        status: s.status,
        overallScore: s.overallScore,
        questionCount: (s.questions as unknown[])?.length || 0,
        answeredCount: (s.evaluations as unknown[])?.length || 0,
        createdAt: s.createdAt,
        completedAt: s.completedAt,
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to list sessions', details: message });
  }
}

// ─── Plan-guarded exports ─────────────────────────────────────────────────────
export const guardedPrepareInterviewHandler = withPlanGuard('mockInterviews', prepareInterviewHandler);
