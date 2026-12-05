/**
 * The visitor's cookie choice, shared with rabbar.africa.
 *
 * The Meta Pixel sets advertising cookies, which the NDPC's General
 * Application and Implementation Directive (GAID, 2025) expects people to
 * accept or decline first. Until the choice is "accepted", the Pixel isn't
 * loaded at all (see CookieConsentBanner).
 *
 * The choice lives in a cookie on the parent domain (.rabbar.africa), so a
 * choice made on the landing site carries over here and the other way round.
 * rabbar-landing-page/src/lib/consent.ts reads and writes the same cookie:
 * keep the name, format ("v2.accepted") and version in step.
 */

export type ConsentChoice = "accepted" | "declined";

export const CONSENT_COOKIE = "rabbar_consent";
/** Version 2 added the Meta Pixel. Bump (in both apps) to ask everyone again. */
export const CONSENT_VERSION = 2;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Fired on window to reopen the banner ("Cookie settings"). */
export const OPEN_SETTINGS_EVENT = "rabbar:open-cookie-settings";
const CHANGED_EVENT = "rabbar:cookie-consent-changed";

/** For useSyncExternalStore: this tab's changes, and a refocus after the other site changed it. */
export function subscribeConsent(onChange: () => void) {
  window.addEventListener(CHANGED_EVENT, onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CHANGED_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

/** Holds the choice for this page when cookies are blocked. */
let memoryChoice: ConsentChoice | null = null;

function cookieDomain() {
  const host = window.location.hostname;
  return host === "rabbar.africa" || host.endsWith(".rabbar.africa")
    ? "; domain=.rabbar.africa"
    : "";
}

/** The saved choice, or null if none has been made. */
export function readConsent(): ConsentChoice | null {
  const value = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  const match = value?.match(/^v(\d+)\.(accepted|declined)$/);
  if (match && Number(match[1]) === CONSENT_VERSION) {
    return match[2] as ConsentChoice;
  }
  return memoryChoice;
}

export function saveConsent(choice: ConsentChoice) {
  memoryChoice = choice;
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CONSENT_COOKIE}=v${CONSENT_VERSION}.${choice}; max-age=${ONE_YEAR_SECONDS}; path=/${cookieDomain()}; samesite=lax${secure}`;
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

export const openCookieSettings = () =>
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));

/**
 * Delete Meta's (_fbp, _fbc) and Google's (_ga*, _gid, _gat, _gcl_*)
 * cookies on this host and its parent domains, after someone withdraws
 * consent.
 */
export function clearTrackingCookies() {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((name) => /^(_ga|_gid|_gat|_gcl_|_fbp|_fbc)/.test(name));
  const parts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) {
    domains.push(`; domain=.${parts.slice(i).join(".")}`);
  }
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}
