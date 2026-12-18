import { env } from "@/shared/constants/env";

/**
 * Off unless VITE_POSTHOG_KEY is set, so local work and previews never send
 * anything by accident.
 */
export const analyticsEnabled = () => Boolean(env.POSTHOG_KEY);

const NEW_BUSINESS_DAYS = 7;

/**
 * Whether to record this business inside the app: only its first days, when
 * people get stuck.
 */
export function recordsBusiness(createdAt: string | undefined) {
  if (!analyticsEnabled() || !createdAt) return false;
  const age = Date.now() - new Date(createdAt).getTime();
  return age < NEW_BUSINESS_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Sent with every event as `app`. The PostHog project may be shared with other
 * products later: filter on this to see this app's events and recordings only.
 */
export const ANALYTICS_APP = "rabbar-web-app";

/**
 * Sent with every event, so production charts can leave out staging and local
 * work. Read from the address, not an env var someone can forget to set.
 */
export function analyticsEnvironment() {
  const host = window.location.hostname;
  if (import.meta.env.DEV || host === "localhost") return "local";
  if (host === "app.rabbar.africa") return "production";
  return host.includes("staging") ? "staging" : "preview";
}
