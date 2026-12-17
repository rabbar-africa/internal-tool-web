import { env } from "@/shared/constants/env";

/**
 * Off unless VITE_POSTHOG_KEY is set, so local work and previews never send
 * anything by accident.
 */
export const analyticsEnabled = () => Boolean(env.POSTHOG_KEY);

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
