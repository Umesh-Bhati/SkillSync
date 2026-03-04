/**
 * Plan Service - Freemium tier management
 *
 * FREE plan (default):
 *   - AI powered by Groq (llama-3.3-70b-versatile) — no cost to us
 *   - Monthly limits per feature to prevent abuse
 *   - No credit card required
 *
 * PRO plan ($X/month):
 *   - AI powered by Anthropic Claude claude-sonnet-4-6 — premium quality
 *   - Unlimited usage (fair-use rate limits apply)
 *   - Priority support
 */

import { docClient } from './dynamoService';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { LLMPlan } from './llmProviderService';

const USERS_TABLE = process.env.DYNAMODB_USERS_TABLE || 'skillsync-users';

// ─── Limits ────────────────────────────────────────────────────────────────────

export const FREE_LIMITS = {
  jobSearches: 10,         // searches per month
  resumeTailoring: 5,      // tailored resumes per month
  autoApplications: 5,     // auto-applies per month
  mockInterviews: 2,       // interview sessions per month
} as const;

export type FeatureKey = keyof typeof FREE_LIMITS;

export interface UserPlan {
  plan: 'free' | 'pro';
  usageThisMonth: Record<FeatureKey, number>;
  usageResetDate: string; // ISO date - resets monthly
  proExpiresAt?: string;  // ISO date for pro subscriptions
  stripeCustomerId?: string;
}

// ─── Read plan ────────────────────────────────────────────────────────────────

export async function getUserPlan(userId: string): Promise<UserPlan> {
  const result = await docClient.send(new GetCommand({
    TableName: USERS_TABLE,
    Key: { userId },
    ProjectionExpression: 'plan, usageThisMonth, usageResetDate, proExpiresAt, stripeCustomerId',
  }));

  const item = result.Item || {};
  const now = new Date();

  // Default to free plan
  const plan = (item.plan as 'free' | 'pro') || 'free';

  // Check if pro plan has expired → downgrade to free
  const effectivePlan: 'free' | 'pro' = (
    plan === 'pro' &&
    item.proExpiresAt &&
    new Date(item.proExpiresAt as string) < now
  ) ? 'free' : plan;

  // Reset monthly usage if past reset date
  const resetDate = item.usageResetDate
    ? new Date(item.usageResetDate as string)
    : new Date(0);

  const needsReset = now.getMonth() !== resetDate.getMonth() || now.getFullYear() !== resetDate.getFullYear();

  const usageThisMonth: Record<FeatureKey, number> = needsReset
    ? { jobSearches: 0, resumeTailoring: 0, autoApplications: 0, mockInterviews: 0 }
    : {
        jobSearches: (item.usageThisMonth as Record<string, number>)?.jobSearches || 0,
        resumeTailoring: (item.usageThisMonth as Record<string, number>)?.resumeTailoring || 0,
        autoApplications: (item.usageThisMonth as Record<string, number>)?.autoApplications || 0,
        mockInterviews: (item.usageThisMonth as Record<string, number>)?.mockInterviews || 0,
      };

  return {
    plan: effectivePlan,
    usageThisMonth,
    usageResetDate: item.usageResetDate as string || now.toISOString(),
    proExpiresAt: item.proExpiresAt as string | undefined,
    stripeCustomerId: item.stripeCustomerId as string | undefined,
  };
}

// ─── Check + increment usage ──────────────────────────────────────────────────

export interface PlanCheckResult {
  allowed: boolean;
  plan: 'free' | 'pro';
  llmPlan: LLMPlan;
  reason?: string;
  usageAfter?: number;
  limit?: number;
  upgradeMessage?: string;
}

/**
 * Check if a user is allowed to use a feature, and if so, increment usage.
 * Call this BEFORE running any agent.
 */
export async function checkAndIncrementUsage(
  userId: string,
  feature: FeatureKey,
): Promise<PlanCheckResult> {
  const userPlan = await getUserPlan(userId);

  // PRO users have no monthly limits
  if (userPlan.plan === 'pro') {
    await incrementUsage(userId, feature, userPlan);
    return { allowed: true, plan: 'pro', llmPlan: 'pro' };
  }

  // FREE plan: check limits
  const currentUsage = userPlan.usageThisMonth[feature];
  const limit = FREE_LIMITS[feature];

  if (currentUsage >= limit) {
    return {
      allowed: false,
      plan: 'free',
      llmPlan: 'free',
      reason: `Free plan limit reached for ${feature}`,
      usageAfter: currentUsage,
      limit,
      upgradeMessage: buildUpgradeMessage(feature, limit),
    };
  }

  await incrementUsage(userId, feature, userPlan);

  return {
    allowed: true,
    plan: 'free',
    llmPlan: 'free',
    usageAfter: currentUsage + 1,
    limit,
  };
}

async function incrementUsage(userId: string, feature: FeatureKey, userPlan: UserPlan): Promise<void> {
  const now = new Date().toISOString();
  const newUsage = { ...userPlan.usageThisMonth, [feature]: userPlan.usageThisMonth[feature] + 1 };

  await docClient.send(new UpdateCommand({
    TableName: USERS_TABLE,
    Key: { userId },
    UpdateExpression: 'SET usageThisMonth = :usage, usageResetDate = :resetDate, updatedAt = :now',
    ExpressionAttributeValues: {
      ':usage': newUsage,
      ':resetDate': userPlan.usageResetDate || now,
      ':now': now,
    },
  }));
}

// ─── Plan upgrade (called after payment confirmed) ────────────────────────────

export async function upgradeToPro(userId: string, durationMonths = 1, stripeCustomerId?: string): Promise<void> {
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

  await docClient.send(new UpdateCommand({
    TableName: USERS_TABLE,
    Key: { userId },
    UpdateExpression: 'SET #plan = :pro, proExpiresAt = :expires, updatedAt = :now' +
      (stripeCustomerId ? ', stripeCustomerId = :stripe' : ''),
    ExpressionAttributeNames: { '#plan': 'plan' },
    ExpressionAttributeValues: {
      ':pro': 'pro',
      ':expires': expiresAt.toISOString(),
      ':now': new Date().toISOString(),
      ...(stripeCustomerId ? { ':stripe': stripeCustomerId } : {}),
    },
  }));
}

export async function downgradeToFree(userId: string): Promise<void> {
  await docClient.send(new UpdateCommand({
    TableName: USERS_TABLE,
    Key: { userId },
    UpdateExpression: 'SET #plan = :free, updatedAt = :now',
    ExpressionAttributeNames: { '#plan': 'plan' },
    ExpressionAttributeValues: { ':free': 'free', ':now': new Date().toISOString() },
  }));
}

// ─── Usage summary (for dashboard) ────────────────────────────────────────────

export function buildUsageSummary(userPlan: UserPlan) {
  const isFree = userPlan.plan === 'free';
  return {
    plan: userPlan.plan,
    proExpiresAt: userPlan.proExpiresAt,
    model: isFree ? 'Groq llama-3.3-70b (free)' : 'Anthropic Claude claude-sonnet-4-6 (pro)',
    features: isFree
      ? Object.entries(FREE_LIMITS).map(([key, limit]) => ({
          feature: key,
          used: userPlan.usageThisMonth[key as FeatureKey],
          limit,
          remaining: Math.max(0, limit - userPlan.usageThisMonth[key as FeatureKey]),
        }))
      : Object.keys(FREE_LIMITS).map((key) => ({
          feature: key,
          used: userPlan.usageThisMonth[key as FeatureKey],
          limit: 'unlimited',
          remaining: 'unlimited',
        })),
    resetDate: getNextResetDate(),
  };
}

function getNextResetDate(): string {
  const next = new Date();
  next.setMonth(next.getMonth() + 1, 1);
  next.setHours(0, 0, 0, 0);
  return next.toISOString();
}

function buildUpgradeMessage(feature: FeatureKey, limit: number): string {
  const featureLabels: Record<FeatureKey, string> = {
    jobSearches: `${limit} job searches`,
    resumeTailoring: `${limit} ATS resume tailoring`,
    autoApplications: `${limit} auto-applications`,
    mockInterviews: `${limit} mock interview sessions`,
  };
  return `You've used all ${featureLabels[feature]} included in the free plan this month. ` +
    `Upgrade to Pro for unlimited access with Anthropic Claude AI.`;
}
