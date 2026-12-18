import { track as trackEvent } from "@/lib/analytics";
import { track } from "@/lib/meta-pixel";
import type { CheckoutStatusResult } from "../api/types";

/** References already reported, so a re-render or re-poll can't count one twice. */
const reported = new Set<string>();

/**
 * Meta Purchase (and PostHog plan_paid) for a confirmed plan payment. The event ID is
 * pay_<reference>, the same ID the backend uses when it sends the payment
 * through the Conversions API, so Meta counts it once. The ₦50 card check
 * (CARD_SETUP) is refunded, so it isn't a purchase.
 */
export function trackPurchase(result: CheckoutStatusResult) {
  if (result.status !== "SUCCESS" || result.purpose !== "SUBSCRIPTION") return;
  if (reported.has(result.reference)) return;
  reported.add(result.reference);
  trackEvent("plan_paid", { plan: result.plan?.tier });
  track(
    "Purchase",
    {
      value: result.amount,
      currency: result.currency || "NGN",
      content_name: result.plan?.name,
      content_ids: result.plan ? [result.plan.tier] : undefined,
    },
    `pay_${result.reference}`,
  );
}
