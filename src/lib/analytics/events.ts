import type { BillingInterval, PlanTier } from "@/features/billing/api/types";
import type { SignupErrorField } from "@/features/auth/utils/signup-errors";

/**
 * Every event the app sends to PostHog, and the only ones `track` accepts.
 *
 * - Names are object_action, past tense: invoice_created.
 * - Properties are ids, counts, yes/no and fixed choices. Never a name, phone,
 *   email, plate number, note or anything else someone typed.
 */
export interface AnalyticsEventMap {
  // Signing up
  signup_step_viewed: { step: SignupStep };
  signup_step_completed: { step: SignupStep; skipped: boolean };
  /** The API refused the signup. `field` is the one it was about. */
  signup_failed: { field: SignupErrorField | "other" };
  /** The account exists (step 1 done); the later steps are optional. */
  signup_completed: Record<string, never>;
  email_verified: Record<string, never>;
  login_succeeded: Record<string, never>;

  // Getting started, on the dashboard
  getting_started_step_clicked: { step: string };
  getting_started_closed: { done: number; total: number };

  // Work recorded. Set as `meta.event` on the mutation.
  customer_created: Record<string, never>;
  invoice_created: Record<string, never>;
  job_card_created: Record<string, never>;
  quotation_created: Record<string, never>;
  inspection_created: Record<string, never>;
  payment_recorded: Record<string, never>;

  // Plans
  /** An action the plan refused: a used-up allowance, or a locked feature. */
  plan_limit_reached: { code: string; can_upgrade: boolean };
  checkout_started: {
    plan: PlanTier;
    interval: BillingInterval;
    source: "signup" | "billing";
  };
  plan_paid: { plan?: PlanTier };

  // Getting around: a section of the app was opened
  feature_opened: { feature: string };
}

export type SignupStep = "company" | "verify_email" | "bank" | "address";
export type AnalyticsEventName = keyof AnalyticsEventMap;

/** Events with nothing to add, which a mutation can name in its `meta`. */
export type PlainEventName = {
  [K in AnalyticsEventName]: AnalyticsEventMap[K] extends Record<string, never>
    ? K
    : never;
}[AnalyticsEventName];
