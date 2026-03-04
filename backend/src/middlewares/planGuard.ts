/**
 * Plan Guard - wraps Lambda handlers to enforce freemium limits.
 *
 * Usage:
 *   export const handler = withPlanGuard('jobSearches', rawHandler);
 *
 * - Checks user plan BEFORE running the agent
 * - Passes llmPlan ('free' | 'pro') into the event so the handler can forward it to agents
 * - Returns 402 Payment Required when free limit is exceeded
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { checkAndIncrementUsage, FeatureKey, getUserPlan, buildUsageSummary } from '../services/planService';

export type LambdaHandler = (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;

const sharedHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-user-id',
};

/**
 * Wrap a Lambda handler with plan enforcement.
 * Injects `event.requestContext.authorizer.llmPlan` so handlers can forward it to agents.
 */
export function withPlanGuard(feature: FeatureKey, handler: LambdaHandler): LambdaHandler {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];

    if (!userId) {
      return {
        statusCode: 401,
        headers: sharedHeaders,
        body: JSON.stringify({ error: 'Unauthorized' }),
      };
    }

    const check = await checkAndIncrementUsage(userId, feature);

    if (!check.allowed) {
      return {
        statusCode: 402,
        headers: sharedHeaders,
        body: JSON.stringify({
          error: 'Plan limit reached',
          feature,
          used: check.usageAfter,
          limit: check.limit,
          upgradeMessage: check.upgradeMessage,
          upgradePath: '/billing/upgrade',
          currentPlan: 'free',
          currentModel: 'Groq llama-3.3-70b (free)',
          proModel: 'Anthropic Claude claude-sonnet-4-6 (pro)',
        }),
      };
    }

    // Inject llmPlan so the handler can pass it into agent calls
    if (!event.requestContext) (event as Record<string, unknown>).requestContext = {};
    if (!event.requestContext.authorizer) {
      (event.requestContext as Record<string, unknown>).authorizer = {};
    }
    (event.requestContext.authorizer as Record<string, unknown>).llmPlan = check.llmPlan;
    (event.requestContext.authorizer as Record<string, unknown>).userId = userId;

    return handler(event);
  };
}

/** Convenience helper - extract llmPlan from event (set by planGuard) */
export function getLlmPlan(event: APIGatewayProxyEvent): 'free' | 'pro' {
  return (event.requestContext?.authorizer?.llmPlan as 'free' | 'pro') || 'free';
}
