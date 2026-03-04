/**
 * Local development server - wraps Lambda handlers in Express for local testing.
 * In production, these handlers are invoked by AWS API Gateway → Lambda.
 */
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

import { uploadResumeHandler, getProfileHandler } from './lambdas/resumeHandler';
import { searchJobsHandler, listJobsHandler, tailorResumeHandler, applyToJobHandler, listApplicationsHandler } from './lambdas/jobsHandler';
import {
  prepareInterviewHandler,
  submitAnswerHandler,
  getInterviewSessionHandler,
  getInterviewSummaryHandler,
  listInterviewSessionsHandler,
} from './lambdas/interviewHandler';
import { startWorkflowHandler, getWorkflowStatusHandler } from './lambdas/workflowHandler';

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

// Adapter: wrap Lambda handler signature for Express
function wrapHandler(handler: Function) {
  return async (req: express.Request, res: express.Response) => {
    try {
      const event = {
        body: req.file
          ? JSON.stringify({ file: req.file.buffer.toString('base64'), fileType: req.file.mimetype })
          : typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
        isBase64Encoded: false,
        headers: req.headers as Record<string, string>,
        pathParameters: req.params,
        queryStringParameters: req.query as Record<string, string>,
        requestContext: {
          authorizer: { userId: req.headers['x-user-id'] as string },
        },
        httpMethod: req.method,
        path: req.path,
      };

      const result = await handler(event as any);
      res.status(result.statusCode).json(JSON.parse(result.body));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  };
}

// Multipart file upload adapter
function wrapFileHandler(handler: Function) {
  return async (req: express.Request, res: express.Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const userId = req.headers['x-user-id'] as string;
      if (!userId) return res.status(401).json({ error: 'x-user-id header required for local dev' });

      const fileType = req.file.mimetype.includes('pdf') ? 'pdf' : 'docx';

      // Import agent directly for local dev (bypasses multipart parsing)
      const { runResumeAgent } = await import('./agents/resumeAgent');
      const { uploadResume } = await import('./services/s3Service');

      const resumeS3Key = await uploadResume(userId, req.file.buffer, fileType);
      const profile = await runResumeAgent({
        userId,
        resumeBuffer: req.file.buffer,
        fileType,
        resumeS3Key,
      });

      res.json({
        message: 'Resume processed successfully',
        profile: {
          name: profile.name,
          email: profile.email,
          skillsCount: profile.skills.length,
          skills: profile.skills,
          experienceYears: profile.yearsOfExperience,
          preferredRoles: profile.preferredRoles,
          resumeS3Key,
        },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  };
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Resume
app.post('/resume/upload', upload.single('resume'), wrapFileHandler(uploadResumeHandler));
app.get('/resume/profile', wrapHandler(getProfileHandler));

// Jobs
app.post('/jobs/search', wrapHandler(searchJobsHandler));
app.get('/jobs', wrapHandler(listJobsHandler));
app.post('/jobs/:jobId/tailor-resume', wrapHandler(tailorResumeHandler));
app.post('/jobs/:jobId/apply', wrapHandler(applyToJobHandler));
app.get('/applications', wrapHandler(listApplicationsHandler));

// Mock Interview
app.post('/interview/prepare', wrapHandler(prepareInterviewHandler));
app.post('/interview/:sessionId/answer', wrapHandler(submitAnswerHandler));
app.get('/interview/:sessionId/summary', wrapHandler(getInterviewSummaryHandler));
app.get('/interview/:sessionId', wrapHandler(getInterviewSessionHandler));
app.get('/interviews', wrapHandler(listInterviewSessionsHandler));

// Workflow
app.post('/workflow/start', wrapHandler(startWorkflowHandler));
app.get('/workflow/status', wrapHandler(getWorkflowStatusHandler));

// Health
app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`\n🚀 SkillSync AI Agent Server running on port ${PORT}`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`\nEndpoints:`);
  console.log(`  POST /resume/upload       - Upload and parse resume`);
  console.log(`  GET  /resume/profile      - Get user profile`);
  console.log(`  POST /jobs/search         - AI job crawler`);
  console.log(`  GET  /jobs               - List found jobs`);
  console.log(`  POST /jobs/:id/tailor-resume - ATS resume tailoring`);
  console.log(`  POST /jobs/:id/apply      - Auto-apply to job`);
  console.log(`  GET  /applications        - List applications`);
  console.log(`  POST /interview/prepare   - Create mock interview`);
  console.log(`  POST /interview/:id/answer - Evaluate answer`);
  console.log(`  GET  /interview/:id/summary - Interview feedback`);
  console.log(`  POST /workflow/start      - Start full automation workflow\n`);
});
