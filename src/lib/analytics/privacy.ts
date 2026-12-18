import { isRecordedAppPath, isSignupPath } from "./paths";

/**
 * What a recording may show. Everything typed into a field is always hidden
 * (maskAllInputs in client.ts). The rest depends on the page:
 *
 * - Signup: text shows, unless inside REPLAY_MASK or REPLAY_BLOCK.
 * - Inside the app: the other way round. These pages show our customers'
 *   customers, so all text and every attribute is hidden unless it's wording
 *   we wrote: inside REPLAY_SAFE, or one of FIXED_WORDING. Something new on
 *   the page stays hidden until someone marks it.
 *
 * Only put REPLAY_SAFE around fixed wording, never around a name, phone,
 * plate, address, amount, or a message from the API.
 */
export const REPLAY_SAFE = "ph-replay-safe";
/** Text inside shows as ***. */
export const REPLAY_MASK = "ph-mask";
/** Not recorded at all: an empty box. For images and documents. */
export const REPLAY_BLOCK = "ph-no-capture";

const HIDDEN = `.${REPLAY_MASK}, .${REPLAY_BLOCK}`;
/**
 * Lists of records and the fields that show a chosen one. Hidden even inside
 * REPLAY_SAFE; a REPLAY_SAFE inside them shows again.
 */
const CHOICES =
  '[data-scope="combobox"], [data-scope="select"], option, input, textarea';
/**
 * Elements whose own text is ours: labels, buttons, field errors. Only text
 * directly inside: a button holding a whole record (an invoice to pick) has it
 * in elements of its own, which stay hidden.
 */
const FIXED_WORDING = [
  ".chakra-field__label",
  ".chakra-field__errorText",
  ".chakra-field__helperText",
  ".chakra-button",
  ".chakra-dialog__title",
].join(", ");

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
/** 10 digits or more, so dates and amounts stay readable. */
const PHONE = /\+?\d(?:[\d\s().-]*\d){9,}/g;
/** "1,200" or "45.00", which an error message may repeat. */
const AMOUNT = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d{2}\b/g;

const hide = (text: string) => text.replace(/\S/g, "*");
const scrub = (text: string) => text.replace(EMAIL, hide).replace(PHONE, hide);

/** Whether the closest marker around an element says it may be shown. */
function isMarkedSafe(element: Element) {
  const marker = element.closest(`.${REPLAY_SAFE}, ${HIDDEN}, ${CHOICES}`);
  return (
    marker !== null &&
    marker.classList.contains(REPLAY_SAFE) &&
    !marker.matches(HIDDEN)
  );
}

/** Decides every piece of text in a recording. */
export function scrubReplayText(text: string, element?: HTMLElement | null) {
  if (!element) return hide(text);
  const { pathname } = window.location;

  if (isSignupPath(pathname)) {
    return element.closest(HIDDEN) ? hide(text) : scrub(text);
  }
  if (!isRecordedAppPath(pathname)) return hide(text);

  const show =
    isMarkedSafe(element) ||
    (element.matches(FIXED_WORDING) && !element.closest(HIDDEN));
  return show ? scrub(text).replace(AMOUNT, hide) : hide(text);
}

/** Needed to draw the page, and never holding what it says. */
const LAYOUT_ATTRIBUTE =
  /^(class|type|role|rel|media|dir|lang|name|tabindex|rows|cols|colspan|rowspan|width|height|_csstext|rr_(?!src|dataurl).*|data-(state|scope|part|side|align|placement|orientation|size|variant|theme|type)|aria-(current|expanded|hidden|invalid|required|disabled|selected|checked|busy|live))$/;
/** Wording, shown or hidden like text. */
const WORDING_ATTRIBUTE = /^(title|aria-label|alt)$/;
/** Where a picture, a tel: link or a record's id could be. */
const CSS_URL = /url\((?!["']?#)[^)]*\)/gi;

/**
 * Decides every attribute in a recording, inside the app. Names turn up here
 * too: a list puts the option's value in its id, and a WhatsApp link holds the
 * phone number.
 */
export function scrubReplayAttribute(
  name: string,
  value: string,
  element?: Element,
) {
  const { pathname } = window.location;
  if (isSignupPath(pathname)) return value;
  if (!element || !isRecordedAppPath(pathname)) return hide(value);

  const attribute = name.toLowerCase();
  if (LAYOUT_ATTRIBUTE.test(attribute)) return value;
  if (value === "true" || value === "false") return value;
  if (attribute === "style") return value.replace(CSS_URL, "none");
  // An empty field's hint, which is ours ("e.g. Emeka").
  if (attribute === "placeholder") return scrub(value);
  // The page's own stylesheets; without them the recording has no design.
  if (attribute === "href" && element.matches('link[rel="stylesheet"]')) {
    return value;
  }
  if (WORDING_ATTRIBUTE.test(attribute)) {
    return isMarkedSafe(element) ? scrub(value) : hide(value);
  }
  // Icons and charts are drawn from attributes; none of them is wording.
  if (element.namespaceURI === "http://www.w3.org/2000/svg") {
    return attribute.startsWith("data") || attribute.endsWith("href")
      ? hide(value)
      : value;
  }
  return hide(value);
}
