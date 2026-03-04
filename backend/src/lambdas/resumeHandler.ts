import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { runResumeAgent } from '../agents/resumeAgent';
import { uploadResume } from '../services/s3Service';
import { getUserProfile } from '../services/dynamoService';

/**
 * Lambda: POST /resume/upload
 * Accepts multipart form with resume file, triggers Resume Agent to parse and save profile.
 */
export async function uploadResumeHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) {
      return respond(401, { error: 'Unauthorized - userId required' });
    }

    // API Gateway + Lambda with base64 encoded body
    if (!event.body) {
      return respond(400, { error: 'No file provided' });
    }

    const body = event.isBase64Encoded ? Buffer.from(event.body, 'base64') : Buffer.from(event.body);
    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';

    // Parse multipart form data
    const { fileBuffer, fileType } = parseMultipartBody(body, contentType);
    if (!fileBuffer || !fileType) {
      return respond(400, { error: 'Invalid file. Send PDF or DOCX resume.' });
    }

    // Upload to S3
    const resumeS3Key = await uploadResume(userId, fileBuffer, fileType);

    // Run Resume Agent (async parsing + profile save)
    const profile = await runResumeAgent({ userId, resumeBuffer: fileBuffer, fileType, resumeS3Key });

    return respond(200, {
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
    console.error('uploadResumeHandler error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to process resume', details: message });
  }
}

/**
 * Lambda: GET /resume/profile
 * Returns the user's parsed profile.
 */
export async function getProfileHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const profile = await getUserProfile(userId);
    if (!profile) return respond(404, { error: 'Profile not found. Please upload your resume first.' });

    return respond(200, { profile });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to get profile', details: message });
  }
}

// ─── Multipart parser (lightweight, no external deps) ─────────────────────────

function parseMultipartBody(body: Buffer, contentType: string): { fileBuffer: Buffer | null; fileType: 'pdf' | 'docx' | null } {
  try {
    const boundaryMatch = contentType.match(/boundary=([^\s;]+)/);
    if (!boundaryMatch) return { fileBuffer: null, fileType: null };

    const boundary = boundaryMatch[1];
    const bodyStr = body.toString('binary');
    const parts = bodyStr.split(`--${boundary}`).filter((p) => p.trim() && !p.trim().startsWith('--'));

    for (const part of parts) {
      const [headerSection, ...contentParts] = part.split('\r\n\r\n');
      const content = contentParts.join('\r\n\r\n').replace(/\r\n$/, '');

      if (!headerSection.toLowerCase().includes('filename')) continue;

      const isPdf = headerSection.toLowerCase().includes('.pdf') || headerSection.toLowerCase().includes('application/pdf');
      const isDocx = headerSection.toLowerCase().includes('.docx');

      if (!isPdf && !isDocx) continue;

      const fileBuffer = Buffer.from(content, 'binary');
      const fileType = isPdf ? 'pdf' : 'docx';
      return { fileBuffer, fileType };
    }

    return { fileBuffer: null, fileType: null };
  } catch {
    return { fileBuffer: null, fileType: null };
  }
}

function respond(statusCode: number, body: Record<string, unknown>): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-user-id',
    },
    body: JSON.stringify(body),
  };
}
