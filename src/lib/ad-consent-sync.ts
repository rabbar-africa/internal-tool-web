import { axios } from "@/lib/axios";
import { getToken } from "@/utils/persistToken";
import { readConsent, type ConsentChoice } from "@/lib/consent";
import { metaCookies, pixelEnabled } from "@/lib/meta-pixel";

/**
 * Tells the API the signed-in person's cookie choice (PUT
 * /users/me/ad-consent), so Meta's server-side events follow the same choice
 * as the browser Pixel: withdrawing here stops them, and clears what the API
 * kept for Meta. Best-effort and quiet: it never interrupts the person.
 */

let lastSent = "";

export function syncAdConsent(choice: ConsentChoice | null = readConsent()) {
  if (!pixelEnabled() || !choice) return;
  const token = getToken()?.accessToken;
  if (!token) return;
  const consent = choice === "accepted";
  const cookies: { fbp?: string; fbc?: string } = consent ? metaCookies() : {};
  // Skip repeats: same person, same choice, same Meta cookies.
  const key = `${token}|${choice}|${cookies.fbp ?? ""}|${cookies.fbc ?? ""}`;
  if (key === lastSent) return;
  lastSent = key;
  axios.put("/users/me/ad-consent", { consent, ...cookies }).catch(() => {
    // An API without this endpoint yet, or offline: try again next time.
    lastSent = "";
  });
}
