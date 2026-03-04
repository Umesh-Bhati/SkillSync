import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  QueryCommand,
  DeleteCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

// Export for use by planService (needs direct DynamoDB access for plan checks)
export const docClient = DynamoDBDocumentClient.from(client);

// Table names from environment
const TABLES = {
  USERS: process.env.DYNAMODB_USERS_TABLE || 'skillsync-users',
  JOBS: process.env.DYNAMODB_JOBS_TABLE || 'skillsync-jobs',
  APPLICATIONS: process.env.DYNAMODB_APPLICATIONS_TABLE || 'skillsync-applications',
  TAILORED_RESUMES: process.env.DYNAMODB_RESUMES_TABLE || 'skillsync-tailored-resumes',
  INTERVIEW_SESSIONS: process.env.DYNAMODB_INTERVIEWS_TABLE || 'skillsync-interview-sessions',
};

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function saveUserProfile(profile: Record<string, unknown>): Promise<void> {
  await docClient.send(new PutCommand({
    TableName: TABLES.USERS,
    Item: {
      ...profile,
      updatedAt: new Date().toISOString(),
    },
  }));
}

export async function getUserProfile(userId: string): Promise<Record<string, unknown> | null> {
  const result = await docClient.send(new GetCommand({
    TableName: TABLES.USERS,
    Key: { userId },
  }));
  return result.Item ?? null;
}

export async function updateUserProfile(userId: string, updates: Record<string, unknown>): Promise<void> {
  const entries = Object.entries(updates);
  const updateExpression = 'SET ' + entries.map((_, i) => `#k${i} = :v${i}`).join(', ') + ', updatedAt = :updatedAt';
  const expressionAttributeNames = Object.fromEntries(entries.map(([k], i) => [`#k${i}`, k]));
  const expressionAttributeValues = {
    ...Object.fromEntries(entries.map(([, v], i) => [`:v${i}`, v])),
    ':updatedAt': new Date().toISOString(),
  };

  await docClient.send(new UpdateCommand({
    TableName: TABLES.USERS,
    Key: { userId },
    UpdateExpression: updateExpression,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
  }));
}

// ─── Job Listings ─────────────────────────────────────────────────────────────

export async function saveJobListings(userId: string, jobs: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
  const savedJobs = jobs.map((job) => ({
    ...job,
    jobId: (job.jobId as string) || uuidv4(),
    userId,
    savedAt: new Date().toISOString(),
    applicationStatus: 'discovered',
  }));

  // DynamoDB batch write (25 items per batch)
  for (let i = 0; i < savedJobs.length; i += 25) {
    const batch = savedJobs.slice(i, i + 25);
    for (const job of batch) {
      await docClient.send(new PutCommand({
        TableName: TABLES.JOBS,
        Item: job,
      }));
    }
  }

  return savedJobs;
}

export async function getJobListings(userId: string, limit = 50): Promise<Record<string, unknown>[]> {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLES.JOBS,
    IndexName: 'userId-index',
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId },
    Limit: limit,
    ScanIndexForward: false,
  }));
  return result.Items ?? [];
}

export async function getJobById(jobId: string): Promise<Record<string, unknown> | null> {
  const result = await docClient.send(new GetCommand({
    TableName: TABLES.JOBS,
    Key: { jobId },
  }));
  return result.Item ?? null;
}

// ─── Tailored Resumes ─────────────────────────────────────────────────────────

export async function saveTailoredResume(resume: Record<string, unknown>): Promise<void> {
  await docClient.send(new PutCommand({
    TableName: TABLES.TAILORED_RESUMES,
    Item: {
      ...resume,
      createdAt: new Date().toISOString(),
    },
  }));
}

export async function getTailoredResume(userId: string, jobId: string): Promise<Record<string, unknown> | null> {
  const result = await docClient.send(new GetCommand({
    TableName: TABLES.TAILORED_RESUMES,
    Key: { userId, jobId },
  }));
  return result.Item ?? null;
}

// ─── Job Applications ─────────────────────────────────────────────────────────

export async function saveJobApplication(application: Record<string, unknown>): Promise<void> {
  await docClient.send(new PutCommand({
    TableName: TABLES.APPLICATIONS,
    Item: {
      ...application,
      createdAt: new Date().toISOString(),
    },
  }));
}

export async function updateJobApplication(applicationId: string, updates: Record<string, unknown>): Promise<void> {
  const entries = Object.entries(updates);
  const updateExpression = 'SET ' + entries.map((_, i) => `#k${i} = :v${i}`).join(', ') + ', updatedAt = :updatedAt';
  const expressionAttributeNames = Object.fromEntries(entries.map(([k], i) => [`#k${i}`, k]));
  const expressionAttributeValues = {
    ...Object.fromEntries(entries.map(([, v], i) => [`:v${i}`, v])),
    ':updatedAt': new Date().toISOString(),
  };

  await docClient.send(new UpdateCommand({
    TableName: TABLES.APPLICATIONS,
    Key: { applicationId },
    UpdateExpression: updateExpression,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
  }));
}

export async function getApplicationsByUser(userId: string): Promise<Record<string, unknown>[]> {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLES.APPLICATIONS,
    IndexName: 'userId-index',
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId },
    ScanIndexForward: false,
  }));
  return result.Items ?? [];
}

// ─── Interview Sessions ────────────────────────────────────────────────────────

export async function saveInterviewSession(session: Record<string, unknown>): Promise<void> {
  await docClient.send(new PutCommand({
    TableName: TABLES.INTERVIEW_SESSIONS,
    Item: session,
  }));
}

export async function getInterviewSession(sessionId: string): Promise<Record<string, unknown> | null> {
  const result = await docClient.send(new GetCommand({
    TableName: TABLES.INTERVIEW_SESSIONS,
    Key: { sessionId },
  }));
  return result.Item ?? null;
}

export async function updateInterviewSession(sessionId: string, updates: Record<string, unknown>): Promise<void> {
  const entries = Object.entries(updates);
  const updateExpression = 'SET ' + entries.map((_, i) => `#k${i} = :v${i}`).join(', ');
  const expressionAttributeNames = Object.fromEntries(entries.map(([k], i) => [`#k${i}`, k]));
  const expressionAttributeValues = Object.fromEntries(entries.map(([, v], i) => [`:v${i}`, v]));

  await docClient.send(new UpdateCommand({
    TableName: TABLES.INTERVIEW_SESSIONS,
    Key: { sessionId },
    UpdateExpression: updateExpression,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
  }));
}

export async function getInterviewSessionsByUser(userId: string): Promise<Record<string, unknown>[]> {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLES.INTERVIEW_SESSIONS,
    IndexName: 'userId-index',
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId },
    ScanIndexForward: false,
  }));
  return result.Items ?? [];
}
