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
import { generateAtsResumeHandler, enhanceBulletHandler } from './lambdas/atsResumeHandler';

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

// Multipart adapter that rebuilds raw multipart body for Lambda handlers
function wrapMultipartHandler(handler: Function) {
  return async (req: express.Request, res: express.Response) => {
    try {
      // Rebuild multipart body so the Lambda's own parser can process it
      const boundary = 'local-dev-boundary-' + Date.now();
      const parts: Buffer[] = [];

      // Add file part
      if (req.file) {
        const fileHeader = `--${boundary}\r\nContent-Disposition: form-data; name="${req.file.fieldname}"; filename="${req.file.originalname}"\r\nContent-Type: ${req.file.mimetype}\r\n\r\n`;
        parts.push(Buffer.from(fileHeader, 'binary'));
        parts.push(req.file.buffer);
        parts.push(Buffer.from('\r\n', 'binary'));
      }

      // Add text fields from body
      if (req.body) {
        for (const [key, val] of Object.entries(req.body)) {
          const fieldHeader = `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n`;
          parts.push(Buffer.from(fieldHeader, 'binary'));
          parts.push(Buffer.from(String(val), 'binary'));
          parts.push(Buffer.from('\r\n', 'binary'));
        }
      }

      parts.push(Buffer.from(`--${boundary}--\r\n`, 'binary'));
      const rawBody = Buffer.concat(parts);

      const event = {
        body: rawBody.toString('base64'),
        isBase64Encoded: true,
        headers: {
          ...req.headers,
          'content-type': `multipart/form-data; boundary=${boundary}`,
        } as unknown as Record<string, string>,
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
      console.error('Handler error:', message);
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

// ⭐ ATS Resume Generator (core feature)
app.post('/ats-resume', upload.single('resume'), wrapMultipartHandler(generateAtsResumeHandler));
app.post('/enhance-bullet', wrapHandler(enhanceBulletHandler));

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
  console.log(`\n🚀 SkillSync Local Dev Server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`\n⭐ Core Feature:`);
  console.log(`  POST /ats-resume          - Generate ATS-optimized resume`);
  console.log(`\n  Other endpoints:`);
  console.log(`  POST /resume/upload       - Upload and parse resume`);
  console.log(`  GET  /resume/profile      - Get user profile`);
  console.log(`  POST /jobs/search         - AI job crawler`);
  console.log(`  POST /workflow/start      - Start full automation workflow\n`);
});
