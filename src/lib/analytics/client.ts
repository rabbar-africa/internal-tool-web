import type { PostHog } from "posthog-js";
import { env } from "@/shared/constants/env";
import { getToken } from "@/utils/persistToken";
import {
  ANALYTICS_APP,
  analyticsEnabled,
  analyticsEnvironment,
} from "./config";
import type { AnalyticsEventMap, AnalyticsEventName } from "./events";
import { isRecordedAppPath, isSignupPath } from "./paths";
import { REPLAY_BLOCK, scrubReplayAttribute, scrubReplayText } from "./privacy";
import { scrubEvent } from "./url-scrub";

/**
 * PostHog: what people do in the app, and recordings of signup and
 * of a new business's first days. The only place that touches posthog-js; the
 * rest of the app calls `track`.
 *
 * It runs for everyone, whatever they chose in the cookie banner (product
 * decision, Dec 2026, meant to be temporary: too many new owners get stuck).
 * So it must never use cookies or browser storage: everything is kept in
 * memory and gone on reload. The privacy policy says both ("How the app is
 * used"); keep it true. Cookies here would need the banner to ask first.
 *
 * Recordings cover the signup page and, for a business in its first days, the
 * few pages in paths.ts. What they show is decided in privacy.ts.
 */
let recording = false;
/** The page inside the app being recorded, "" for none. */
let recordedAppPath = "";
let client: PostHog | null = null;
let loading = false;
let lastViewed = "";

const MAX_WAITING = 50;
/** Calls made before PostHog is ready, sent once it is. */
let waiting: ((posthog: PostHog) => void)[] = [];

function warn(message: string, error: unknown) {
  // eslint-disable-next-line no-console
  if (import.meta.env.DEV) console.warn(message, error);
}

/** Analytics must never get in the way of the work itself. */
function safely(call: () => void) {
  try {
    call();
  } catch (error) {
    warn("[analytics] ignored:", error);
  }
}

/** Runs a PostHog call now, or once it has loaded. */
function withClient(call: (posthog: PostHog) => void) {
  if (!analyticsEnabled()) return;
  const posthog = client;
  if (posthog) safely(() => call(posthog));
  else if (waiting.length < MAX_WAITING) waiting.push(call);
}

/**
 * `userId`: who is signed in. With nothing stored, PostHog would otherwise
 * make up a new visitor on every reload and merge each one into the person.
 */
async function load(userId?: string) {
  if (client || loading) return;
  loading = true;
  try {
    const { default: posthog } = await import("posthog-js");
    posthog.init(env.POSTHOG_KEY as string, {
      api_host: env.POSTHOG_HOST,
      persistence: "memory", // never cookies or storage: see above
      ...(userId && {
        bootstrap: { distinctID: userId, isIdentifiedID: true },
      }),
      person_profiles: "identified_only",
      // Only the events in events.ts: these would collect what's on screen.
      autocapture: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      capture_exceptions: false,
      capture_pageview: false, // sent by onPlaceChange
      capture_pageleave: true,
      disable_surveys: true,
      advanced_disable_feature_flags: true,
      // Started by applyRecording. No typed text, request contents or console
      // logs in recordings, whatever the PostHog project's settings say.
      disable_session_recording: true,
      enable_recording_console_log: false,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "*",
        maskTextFn: scrubReplayText,
        maskAttributeFn: scrubReplayAttribute,
        blockClass: REPLAY_BLOCK,
        // maskAllInputs misses these: they'd give away the file's name.
        blockSelector: 'input[type="file"]',
        recordBody: false,
        recordHeaders: false,
      },
      before_send: (event) => {
        if (!event) return null;
        const scrubbed = scrubEvent(event);
        scrubbed.properties.app = ANALYTICS_APP;
        scrubbed.properties.environment = analyticsEnvironment();
        return scrubbed;
      },
    });
    client = posthog;
    const calls = waiting;
    waiting = [];
    calls.forEach((call) => safely(() => call(posthog)));
    applyRecording();
  } catch (error) {
    // Blocked or offline: the app carries on without it.
    warn("[analytics] not loaded:", error);
  } finally {
    loading = false;
  }
}

function applyRecording() {
  const posthog = client;
  if (!posthog) return;
  const { pathname } = window.location;
  const wanted = isSignupPath(pathname) || pathname === recordedAppPath;
  if (wanted === recording) return;
  recording = wanted;
  safely(() =>
    wanted ? posthog.startSessionRecording() : posthog.stopSessionRecording(),
  );
}

/**
 * Records the page now on screen, until they leave it. Called once that page
 * is drawn, not when the address changes: the page before it (a customer
 * list) would otherwise be in the first picture.
 */
export function recordAppPage() {
  const { pathname } = window.location;
  if (!isRecordedAppPath(pathname)) return;
  recordedAppPath = pathname;
  applyRecording();
}

function onPlaceChange() {
  const { pathname, href } = window.location;
  if (pathname !== recordedAppPath) recordedAppPath = "";
  // Signed in, identifyUser loads it, once it's known who they are.
  if (!getToken().accessToken) void load();
  applyRecording();

  if (pathname === lastViewed) return;
  lastViewed = pathname;
  // The address as it is now: this may run after they've moved on.
  withClient((posthog) =>
    posthog.capture("$pageview", { $current_url: href, $pathname: pathname }),
  );
}

/** Call once, with the router, before the app renders. */
export function startAnalytics(router: {
  subscribe: (onChange: () => void) => unknown;
}) {
  if (!analyticsEnabled()) return;
  onPlaceChange();
  router.subscribe(onPlaceChange);
}

export function track<K extends AnalyticsEventName>(
  event: K,
  ...[props]: AnalyticsEventMap[K] extends Record<string, never>
    ? []
    : [AnalyticsEventMap[K]]
) {
  withClient((posthog) => posthog.capture(event, props));
}

/**
 * Who is signed in: our customer (an owner or their staff), never one of
 * their customers. The name and email let support find someone's recording.
 */
export function identifyUser(user: {
  id: string;
  name?: string;
  email?: string;
}) {
  if (!analyticsEnabled()) return;
  const { id, name, email } = user;
  withClient((posthog) => posthog.identify(id, { name, email }));
  void load(id);
}

/** The business and its plan, on every event from here on. */
export function identifyBusiness(business: {
  id: string;
  name: string;
  plan?: string;
}) {
  const { id, name, plan } = business;
  withClient((posthog) => {
    posthog.register({ org_id: id, org_name: name, plan });
    posthog.group("organization", id, { name, plan });
  });
}

/** On sign-out, so the next person on this device isn't taken for this one. */
export function forgetUser() {
  waiting = [];
  recordedAppPath = "";
  applyRecording();
  const posthog = client;
  if (posthog) safely(() => posthog.reset());
}
