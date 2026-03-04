import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { getUserProfile } from '../services/dynamoService';

const sfn = new SFNClient({ region: process.env.AWS_REGION || 'us-east-1' });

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
 * POST /workflow/start
 * Trigger the full job application workflow via Step Functions.
 * This kicks off: Resume Parse → Job Search → For each job: Tailor Resume → Auto Apply
 */
export async function startWorkflowHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const profile = await getUserProfile(userId);
    if (!profile) {
      return respond(400, {
        error: 'No profile found. Please upload your resume first via POST /resume/upload',
      });
    }

    const body = event.body ? JSON.parse(event.body) : {};
    const { maxJobsToApply = 5, preferredLocations, preferredRoles } = body;

    const workflowInput = {
      userId,
      resumeS3Key: profile.resumeS3Key,
      skills: profile.skills,
      preferredRoles: preferredRoles || profile.preferredRoles || [],
      preferredLocations: preferredLocations || profile.preferredLocations || ['remote'],
      yearsOfExperience: profile.yearsOfExperience || 0,
      maxJobsToApply,
      startedAt: new Date().toISOString(),
    };

    const execution = await sfn.send(new StartExecutionCommand({
      stateMachineArn: process.env.STEP_FUNCTIONS_ARN,
      name: `workflow-${userId}-${Date.now()}`,
      input: JSON.stringify(workflowInput),
    }));

    return respond(200, {
      message: 'Job application workflow started successfully',
      executionArn: execution.executionArn,
      startDate: execution.startDate,
      status: 'RUNNING',
      description: 'The AI agent is now: searching for jobs → tailoring your resume → auto-applying',
      checkStatusUrl: `/workflow/status?executionArn=${encodeURIComponent(execution.executionArn || '')}`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to start workflow', details: message });
  }
}

/**
 * GET /workflow/status
 * Check the status of a running workflow execution.
 */
export async function getWorkflowStatusHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const executionArn = event.queryStringParameters?.executionArn;
    if (!executionArn) return respond(400, { error: 'executionArn query parameter is required' });

    const { DescribeExecutionCommand } = await import('@aws-sdk/client-sfn');
    const execution = await sfn.send(new DescribeExecutionCommand({ executionArn }));

    const statusMessages: Record<string, string> = {
      RUNNING: 'Agent is working - searching jobs and preparing applications...',
      SUCCEEDED: 'Workflow completed! Check your applications and interview sessions.',
      FAILED: 'Workflow encountered an error. Check individual job applications.',
      TIMED_OUT: 'Workflow timed out. Please try again.',
      ABORTED: 'Workflow was stopped.',
    };

    return respond(200, {
      status: execution.status,
      message: statusMessages[execution.status || ''] || 'Unknown status',
      startDate: execution.startDate,
      stopDate: execution.stopDate,
      executionArn,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to get workflow status', details: message });
  }
}
