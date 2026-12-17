import { isSignupPath } from "./paths";

/**
 * What a recording may show. Everything typed into a field is always hidden
 * (maskAllInputs in client.ts). These two classes hide the rest:
 *
 * - REPLAY_MASK: text inside shows as ***.
 * - REPLAY_BLOCK: not recorded at all, an empty box instead. For images and
 *   documents, which masking can't hide.
 */
export const REPLAY_MASK = "ph-mask";
export const REPLAY_BLOCK = "ph-no-capture";

const HIDDEN = `.${REPLAY_MASK}, .${REPLAY_BLOCK}`;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
/** 10 digits or more, so dates and amounts stay readable. */
const PHONE = /\+?\d(?:[\d\s().-]*\d){9,}/g;

const hide = (text: string) => text.replace(/\S/g, "*");

/**
 * Decides every piece of text in a recording. Only the signup page shows its
 * text (labels, buttons, errors), with emails and phone numbers hidden. On any
 * other page all text is hidden: those show customers' details.
 */
export function scrubReplayText(text: string, element?: HTMLElement | null) {
  if (!isSignupPath(window.location.pathname)) return hide(text);
  if (!element || element.closest(HIDDEN)) return hide(text);
  return text.replace(EMAIL, hide).replace(PHONE, hide);
}
