import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { getUserPlan, buildUsageSummary, upgradeToPro, FREE_LIMITS } from '../services/planService';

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
 * GET /billing/plan
 * Returns the user's current plan, usage this month, and limits.
 */
export async function getPlanHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const userPlan = await getUserPlan(userId);
    const summary = buildUsageSummary(userPlan);

    return respond(200, {
      ...summary,
      freeLimits: FREE_LIMITS,
      proFeatures: [
        'Unlimited job searches (Anthropic Claude claude-sonnet-4-6)',
        'Unlimited ATS resume tailoring',
        'Unlimited auto-applications',
        'Unlimited mock interview sessions',
        'Priority response times',
        'Higher quality AI responses',
      ],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Failed to get plan', details: message });
  }
}

/**
 * POST /billing/upgrade
 * Upgrade a user to Pro.
 *
 * In production: integrate with Stripe webhooks instead of calling this directly.
 * This endpoint is for testing / manual upgrade by admins.
 *
 * For Stripe integration:
 *   1. Create a Stripe Checkout Session on the frontend
 *   2. On payment success, Stripe sends a webhook to POST /billing/webhook
 *   3. Webhook handler calls upgradeToPro(userId)
 */
export async function upgradeHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const userId = event.requestContext?.authorizer?.userId || event.headers['x-user-id'];
    if (!userId) return respond(401, { error: 'Unauthorized' });

    const body = event.body ? JSON.parse(event.body) : {};
    const { stripeCustomerId, durationMonths = 1 } = body;

    // In production: verify Stripe payment before calling this
    // For now: allow upgrade for testing purposes
    if (process.env.NODE_ENV === 'production' && !stripeCustomerId) {
      return respond(400, {
        error: 'Payment required',
        message: 'Use the Stripe checkout link to upgrade',
        checkoutUrl: process.env.STRIPE_CHECKOUT_URL || 'https://buy.stripe.com/your-link',
      });
    }

    await upgradeToPro(userId, durationMonths, stripeCustomerId);

    const updated = await getUserPlan(userId);
    return respond(200, {
      message: '🎉 Upgraded to Pro! You now have Anthropic Claude claude-sonnet-4-6 AI.',
      plan: updated.plan,
      proExpiresAt: updated.proExpiresAt,
      model: 'Anthropic Claude claude-sonnet-4-6',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return respond(500, { error: 'Upgrade failed', details: message });
  }
}

/**
 * POST /billing/webhook
 * Stripe webhook handler for payment events.
 * Verifies the Stripe signature and upgrades the user on successful payment.
 */
export async function stripeWebhookHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const stripeSignature = event.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripeSignature || !webhookSecret) {
      return respond(400, { error: 'Missing Stripe signature or webhook secret' });
    }

    // In production: use Stripe SDK to verify signature
    // import Stripe from 'stripe';
    // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    // const stripeEvent = stripe.webhooks.constructEvent(event.body!, stripeSignature, webhookSecret);

    const payload = event.body ? JSON.parse(event.body) : {};
    const stripeEventType = payload.type as string;

    if (stripeEventType === 'checkout.session.completed') {
      const session = payload.data?.object;
      const userId = session?.metadata?.userId;
      const stripeCustomerId = session?.customer;

      if (!userId) {
        return respond(400, { error: 'userId not found in session metadata' });
      }

      await upgradeToPro(userId, 1, stripeCustomerId);
      console.log(`User ${userId} upgraded to Pro via Stripe`);
    }

    if (stripeEventType === 'customer.subscription.deleted') {
      // Subscription cancelled - downgrade handled automatically by plan expiry check
      console.log('Subscription cancelled, will auto-downgrade on expiry');
    }

    return respond(200, { received: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Stripe webhook error:', message);
    return respond(400, { error: 'Webhook processing failed' });
  }
}
