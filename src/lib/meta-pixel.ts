import { env } from "@/shared/constants/env";

/**
 * Meta Pixel for the web app (app.rabbar.africa).
 *
 * Same Pixel ID as rabbar.africa, so Meta's _fbp/_fbc cookies carry over and
 * an ad click on the landing site is matched to the signup here. The Pixel is
 * loaded only after the visitor accepts cookies (CookieConsentBanner); before
 * that, events wait in a short queue that is sent once it loads, or never.
 *
 * Event IDs are built from values the backend also knows (`reg_<userId>`,
 * `pay_<reference>`), so when the backend sends the same events through the
 * Conversions API, Meta deduplicates the browser and server copies.
 */

const PIXEL_ID = env.META_PIXEL_ID;
const MAX_QUEUED = 20;

declare global {
  interface Window {
    fbq?: ((...args: any[]) => void) & { callMethod?: unknown };
    _fbq?: unknown;
  }
}

let queue: unknown[][] = [];
let loaded = false;

export const pixelEnabled = () => Boolean(PIXEL_ID);
/** True once the Pixel has been loaded (cookies accepted). */
export const pixelActive = () => loaded;

function send(args: unknown[]) {
  if (!PIXEL_ID) return;
  if (loaded && window.fbq) {
    window.fbq(...args);
  } else if (queue.length < MAX_QUEUED) {
    queue.push(args);
  }
}

/** Meta's standard loader: defines fbq and fetches fbevents.js. Idempotent. */
export function loadMetaPixel() {
  if (!PIXEL_ID || loaded) return;
  /* eslint-disable */
  // prettier-ignore
  (function (f: any, b: any, e: string, v: string) {
    if (f.fbq) return;
    const n: any = (f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    });
    if (!f._fbq) f._fbq = n;
    n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    const t = b.createElement(e); t.async = true; t.src = v;
    const s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */
  loaded = true;
  window.fbq!("consent", "grant");
  window.fbq!("init", PIXEL_ID);
  window.fbq!("track", "PageView");
  const pending = queue;
  queue = [];
  pending.forEach((args) => window.fbq!(...args));
}

/** Withdraw consent: Meta stops sending events from this page. */
export function revokeMetaPixel() {
  window.fbq?.("consent", "revoke");
}

export function track(
  event: string,
  params?: Record<string, any>,
  eventId?: string,
) {
  send(
    eventId
      ? ["track", event, params ?? {}, { eventID: eventId }]
      : ["track", event, params],
  );
}

export function trackCustom(event: string, params?: Record<string, any>) {
  send(["trackCustom", event, params]);
}

/** Nigerian phone as Meta wants it: digits with country code, no "+". */
export function normalizeNgPhone(phone?: string) {
  if (!phone) return undefined;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("0")) digits = "234" + digits.slice(1);
  if (!digits.startsWith("234")) digits = "234" + digits;
  return digits;
}

/**
 * After signup: tell the Pixel who this is (advanced matching; the Pixel
 * hashes email and phone in the browser), then send CompleteRegistration.
 */
export function trackRegistration(user: {
  id: string;
  email?: string;
  phone?: string;
}) {
  send([
    "init",
    PIXEL_ID,
    {
      em: user.email?.trim().toLowerCase(),
      ph: normalizeNgPhone(user.phone),
      external_id: user.id,
    },
  ]);
  track(
    "CompleteRegistration",
    { status: "free", content_name: "starter" },
    `reg_${user.id}`,
  );
}

/**
 * Meta FirstJobOrInvoice (an activation signal) when the business creates
 * its first job card or invoice. Only asks the API for the count when the
 * Pixel is active, so declining cookies costs nothing.
 */
export async function trackFirstOf(
  type: "jobcard" | "invoice",
  countTotal: () => Promise<number | undefined>,
) {
  if (!loaded) return;
  try {
    if ((await countTotal()) === 1) trackCustom("FirstJobOrInvoice", { type });
  } catch {
    // Analytics must never get in the way of the work itself.
  }
}

const ATTRIBUTION_PARAMS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_content: "utmContent",
  utm_term: "utmTerm",
  fbclid: "fbclid",
} as const;

function cookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** Meta's browser cookies, when the Pixel has set them. */
export const metaCookies = () => ({
  fbp: cookie("_fbp"),
  fbc: cookie("_fbc"),
});

/**
 * Sent with signup (`marketing` on POST /organizations/register): the cookie
 * choice, Meta's browser cookies and the campaign in the signup link (the
 * landing site forwards utm_* and fbclid). The backend stores identifiers,
 * and sends events to Meta, only when `consent` is true.
 */
export function signupMarketing(consent: boolean) {
  const params = new URLSearchParams(window.location.search);
  const campaign: Record<string, string> = {};
  for (const [param, field] of Object.entries(ATTRIBUTION_PARAMS)) {
    const value = params.get(param);
    // fbclid identifies the ad click, so it goes only with consent.
    if (value && (consent || param !== "fbclid")) {
      campaign[field] = value.slice(0, 255);
    }
  }
  return {
    consent,
    ...(consent
      ? {
          ...metaCookies(),
          eventSourceUrl: window.location.href.slice(0, 2000),
        }
      : {}),
    ...campaign,
  };
}
