/**
 * New owners use the app before verifying their email. The API asks for a
 * verified email only before a few actions (emailing a quote or statement,
 * inviting the team, exporting), and refuses those with a 403
 * `EMAIL_NOT_VERIFIED`. Anything can open the verify dialog by calling
 * `requestEmailVerification`; `VerifyEmailBanner` listens and shows it.
 */

const VERIFY_EMAIL_EVENT = "rabbar:verify-email";

/** The API refused because this person's email isn't verified yet. */
export function isEmailNotVerified(error: any): boolean {
  const { status, data } = error?.response ?? {};
  return status === 403 && data?.code === "EMAIL_NOT_VERIFIED";
}

/** What to tell someone whose action needs a verified email. */
export const EMAIL_NOT_VERIFIED_MESSAGE =
  "Verify your email first: enter the code we sent you, then try again.";

/** Opens the verify-email dialog wherever the banner is on screen. */
export function requestEmailVerification() {
  window.dispatchEvent(new Event(VERIFY_EMAIL_EVENT));
}

/** Calls `open` whenever something asks for the verify-email dialog. */
export function onEmailVerificationRequest(open: () => void) {
  window.addEventListener(VERIFY_EMAIL_EVENT, open);
  return () => window.removeEventListener(VERIFY_EMAIL_EVENT, open);
}
