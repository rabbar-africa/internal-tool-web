import type { CaptureResult, Properties } from "posthog-js";

/**
 * Page addresses here can carry secrets (an invite's token, a pay link's
 * token, a payment reference) and customers' names (`?search=`). Before
 * anything is sent, every address loses its query string, except the campaign
 * tags, and a pay link's token.
 */

/** Campaign tags and ad click ids, which say what brought someone. */
const KEPT_PARAM = /^(utm_[a-z]+|fbclid|gclid|gbraid|wbraid)$/;
const ADDRESS_KEY = /(^\$?|_)(url|pathname|referrer|href)$/;
const PAY_LINK = /(\/billing\/pay\/)[^/]+.*/;

export function scrubUrl(value: string): string {
  const absolute = /^https?:\/\//i.test(value);
  if (!absolute && !value.startsWith("/")) return value;
  let url: URL;
  try {
    url = new URL(value, "http://placeholder.invalid");
  } catch {
    return "";
  }
  const kept = new URLSearchParams();
  url.searchParams.forEach((v, key) => {
    if (KEPT_PARAM.test(key)) kept.append(key, v);
  });
  const query = kept.toString();
  const path =
    url.pathname.replace(PAY_LINK, "$1:token") + (query ? `?${query}` : "");
  return absolute ? url.origin + path : path;
}

const isObject = (value: unknown): value is Properties =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Every address in here, however deep (recordings nest them in lists). */
function scrub(value: unknown, key = ""): unknown {
  if (typeof value === "string") {
    return ADDRESS_KEY.test(key) ? scrubUrl(value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => scrub(item, key));
  if (!isObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, scrub(v, k)]),
  );
}

export function scrubEvent(event: CaptureResult): CaptureResult {
  const properties = scrub(event.properties) as Properties;
  // A page's title can be a customer's name or an invoice number.
  delete properties.title;
  return {
    ...event,
    properties,
    ...(event.$set && { $set: scrub(event.$set) as Properties }),
    ...(event.$set_once && { $set_once: scrub(event.$set_once) as Properties }),
  };
}
